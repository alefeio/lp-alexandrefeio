import { Resend } from "resend";
import { getPrisma } from "@/lib/db/prisma";
import {
  buildConfirmationEmail,
  buildLeadEmail,
  type OutboundEmail,
  type PreparedLead,
  type SendFailure,
} from "@/lib/lead";
import {
  buildMockProviderMessageId,
  getContactLeadResendFactoryForTests,
  resolveContactEmailMockOutcome,
  resolveContactEmailTransport,
  type ContactLeadResendClient,
} from "@/lib/contact-leads/email-transport";
import { sanitizeNotificationError } from "@/lib/contact-leads/fingerprint";
import type { ContactNotificationKindValue } from "@/lib/contact-leads/types";

export type NotificationAttemptResult = {
  admin: "accepted" | "failed" | "skipped" | "unknown";
  confirmation: "accepted" | "failed" | "skipped" | "unknown";
};

const MAX_ATTEMPTS = 5;
const STALE_PROCESSING_MS = 5 * 60 * 1000;
const SEND_TIMEOUT_MS = 12_000;

type ClaimOutcome = { action: "send"; attemptCount: number } | { action: "skip" };

async function reclaimStaleProcessing(leadId: string, kind: ContactNotificationKindValue): Promise<void> {
  const prisma = getPrisma();
  const staleBefore = new Date(Date.now() - STALE_PROCESSING_MS);
  // Conservador: PROCESSING abandonado vira UNKNOWN (possível aceite sem resposta).
  await prisma.contactLeadNotification.updateMany({
    where: {
      leadId,
      kind,
      status: "PROCESSING",
      lastAttemptAt: { lt: staleBefore },
    },
    data: {
      status: "UNKNOWN",
      lastError: "stale_processing_marked_unknown",
    },
  });
}

/** Adquire o direito exclusivo de enviar uma tentativa. Incrementa attemptCount uma vez. */
export async function claimContactNotificationSend(
  leadId: string,
  kind: ContactNotificationKindValue,
  options: { adminRetry?: boolean } = {},
): Promise<ClaimOutcome> {
  const prisma = getPrisma();
  await reclaimStaleProcessing(leadId, kind);

  const current = await prisma.contactLeadNotification.findUnique({
    where: { leadId_kind: { leadId, kind } },
  });
  if (!current) return { action: "skip" };
  if (current.status === "ACCEPTED") return { action: "skip" };
  if (current.status === "UNKNOWN") return { action: "skip" };
  if (current.status === "PROCESSING") return { action: "skip" };
  if (current.attemptCount >= MAX_ATTEMPTS) return { action: "skip" };

  // Retentativa administrativa: só FAILED (nunca ACCEPTED/UNKNOWN/PROCESSING).
  // Fluxo automático: PENDING ou FAILED.
  const retryable =
    current.status === "FAILED" || (!options.adminRetry && current.status === "PENDING");
  if (!retryable) return { action: "skip" };

  const claimed = await prisma.contactLeadNotification.updateMany({
    where: {
      leadId,
      kind,
      status: current.status,
      attemptCount: current.attemptCount,
    },
    data: {
      status: "PROCESSING",
      attemptCount: { increment: 1 },
      lastAttemptAt: new Date(),
      lastError: null,
    },
  });

  if (claimed.count !== 1) return { action: "skip" };
  return { action: "send", attemptCount: current.attemptCount + 1 };
}

async function finalizeNotification(
  leadId: string,
  kind: ContactNotificationKindValue,
  update: {
    status: "ACCEPTED" | "FAILED" | "UNKNOWN";
    providerMessageId?: string | null;
    lastError?: string | null;
  },
) {
  const prisma = getPrisma();
  await prisma.contactLeadNotification.updateMany({
    where: { leadId, kind, status: "PROCESSING" },
    data: {
      status: update.status,
      providerMessageId: update.providerMessageId === undefined ? undefined : update.providerMessageId,
      lastError: update.lastError === undefined ? undefined : update.lastError,
    },
  });
}

function providerIdempotencyKey(leadId: string, kind: ContactNotificationKindValue, attemptCount: number): string {
  // Chave estável por tentativa; válida 24h no Resend.
  return `contact-lead/${leadId}/${kind}/${attemptCount}`.slice(0, 256);
}

async function sendWithTimeout(
  resend: ContactLeadResendClient,
  message: OutboundEmail & { from: string },
  idempotencyKey: string,
): Promise<{ failure: SendFailure | null; id: string | null; unknown: boolean }> {
  try {
    const result = await Promise.race([
      resend.emails.send(
        {
          from: message.from,
          to: [message.to],
          replyTo: message.replyTo,
          subject: message.subject,
          html: message.html,
          text: message.text,
        },
        { idempotencyKey },
      ),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(Object.assign(new Error("send_timeout"), { name: "TimeoutError" })), SEND_TIMEOUT_MS);
      }),
    ]);

    if (result.error) {
      return {
        failure: { name: result.error.name, statusCode: result.error.statusCode },
        id: null,
        unknown: false,
      };
    }
    return { failure: null, id: result.data?.id ?? null, unknown: false };
  } catch (error) {
    const name = error instanceof Error ? error.name : "Error";
    // Timeout/perda de resposta: não marcar FAILED (pode ter sido aceito).
    if (name === "TimeoutError" || name === "AbortError") {
      return { failure: { name, statusCode: null }, id: null, unknown: true };
    }
    return { failure: { name, statusCode: null }, id: null, unknown: false };
  }
}

async function processOneKind(
  leadId: string,
  kind: ContactNotificationKindValue,
  prepared: PreparedLead,
  options: { adminRetry?: boolean; onlyKind?: ContactNotificationKindValue },
): Promise<NotificationAttemptResult["admin"]> {
  if (options.onlyKind && options.onlyKind !== kind) return "skipped";

  const claim = await claimContactNotificationSend(leadId, kind, { adminRetry: options.adminRetry });
  if (claim.action === "skip") return "skipped";

  const transport = resolveContactEmailTransport();

  if (transport.mode === "disabled") {
    console.info("contact form: email transport disabled", {
      leadId,
      kind,
      source: transport.source,
      reason: transport.reason,
    });
    await finalizeNotification(leadId, kind, {
      status: "FAILED",
      lastError: "email_transport_disabled",
      providerMessageId: null,
    });
    return "failed";
  }

  if (transport.mode === "mock") {
    const outcome = resolveContactEmailMockOutcome();
    console.info("contact form: email transport mock", {
      leadId,
      kind,
      outcome,
      attempt: claim.attemptCount,
    });
    if (outcome === "unknown") {
      await finalizeNotification(leadId, kind, {
        status: "UNKNOWN",
        lastError: "mock_transport_unknown",
        providerMessageId: null,
      });
      return "unknown";
    }
    if (outcome === "failed") {
      await finalizeNotification(leadId, kind, {
        status: "FAILED",
        lastError: "mock_transport_failed",
        providerMessageId: null,
      });
      return "failed";
    }
    await finalizeNotification(leadId, kind, {
      status: "ACCEPTED",
      providerMessageId: buildMockProviderMessageId(leadId, kind, claim.attemptCount),
      lastError: "mock_transport_accepted",
    });
    return "accepted";
  }

  // mode === "resend" — única via que instancia/chama o provedor real.
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  const replyTo = process.env.CONTACT_REPLY_TO_EMAIL;

  if (!apiKey || !to || !from || !replyTo) {
    console.error("contact form: missing email configuration", {
      missing: [
        !apiKey ? "RESEND_API_KEY" : null,
        !to ? "CONTACT_TO_EMAIL" : null,
        !from ? "CONTACT_FROM_EMAIL" : null,
        !replyTo ? "CONTACT_REPLY_TO_EMAIL" : null,
      ].filter(Boolean),
    });
    await finalizeNotification(leadId, kind, {
      status: "FAILED",
      lastError: "missing_email_configuration",
    });
    return "failed";
  }

  const factory = getContactLeadResendFactoryForTests();
  const resend: ContactLeadResendClient = factory
    ? factory(apiKey)
    : (new Resend(apiKey) as unknown as ContactLeadResendClient);
  const built = kind === "ADMIN" ? buildLeadEmail(prepared) : buildConfirmationEmail(prepared);
  const message: OutboundEmail & { from: string } = {
    ...built,
    from,
    to: kind === "ADMIN" ? to : prepared.email,
    replyTo: kind === "ADMIN" ? prepared.email : replyTo,
  };

  const sent = await sendWithTimeout(
    resend,
    message,
    providerIdempotencyKey(leadId, kind, claim.attemptCount),
  );

  if (sent.unknown) {
    await finalizeNotification(leadId, kind, {
      status: "UNKNOWN",
      lastError: sanitizeNotificationError(sent.failure),
    });
    return "unknown";
  }

  if (sent.failure) {
    await finalizeNotification(leadId, kind, {
      status: "FAILED",
      lastError: sanitizeNotificationError(sent.failure),
    });
    return "failed";
  }

  await finalizeNotification(leadId, kind, {
    status: "ACCEPTED",
    providerMessageId: sent.id,
    lastError: null,
  });
  return "accepted";
}

export async function processContactLeadNotifications(
  leadId: string,
  prepared: PreparedLead,
  options: { adminRetry?: boolean; onlyKind?: ContactNotificationKindValue } = {},
): Promise<NotificationAttemptResult> {
  const admin = await processOneKind(leadId, "ADMIN", prepared, options);
  const confirmation = await processOneKind(leadId, "CONFIRMATION", prepared, options);
  return { admin, confirmation };
}
