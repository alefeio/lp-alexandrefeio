import { Resend } from "resend";
import { getPrisma } from "@/lib/db/prisma";
import {
  buildConfirmationEmail,
  buildLeadEmail,
  type OutboundEmail,
  type PreparedLead,
  type SendFailure,
} from "@/lib/lead";
import { sanitizeNotificationError } from "@/lib/contact-leads/fingerprint";
import type { ContactNotificationKindValue } from "@/lib/contact-leads/types";

export type NotificationAttemptResult = {
  admin: "accepted" | "failed" | "skipped";
  confirmation: "accepted" | "failed" | "skipped";
};

async function markNotification(
  leadId: string,
  kind: ContactNotificationKindValue,
  update: {
    status: "PROCESSING" | "ACCEPTED" | "FAILED" | "UNKNOWN";
    providerMessageId?: string | null;
    lastError?: string | null;
  },
) {
  const prisma = getPrisma();
  await prisma.contactLeadNotification.update({
    where: { leadId_kind: { leadId, kind } },
    data: {
      status: update.status,
      providerMessageId: update.providerMessageId === undefined ? undefined : update.providerMessageId,
      lastError: update.lastError === undefined ? undefined : update.lastError,
      attemptCount: { increment: 1 },
      lastAttemptAt: new Date(),
    },
  });
}

export async function processContactLeadNotifications(
  leadId: string,
  prepared: PreparedLead,
  options: { force?: boolean } = {},
): Promise<NotificationAttemptResult> {
  const prisma = getPrisma();
  const rows = await prisma.contactLeadNotification.findMany({ where: { leadId } });
  const adminRow = rows.find((row) => row.kind === "ADMIN");
  const confirmRow = rows.find((row) => row.kind === "CONFIRMATION");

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
    if (adminRow && (options.force || adminRow.status === "PENDING" || adminRow.status === "FAILED")) {
      await markNotification(leadId, "ADMIN", {
        status: "FAILED",
        lastError: "missing_email_configuration",
      });
    }
    if (confirmRow && (options.force || confirmRow.status === "PENDING" || confirmRow.status === "FAILED")) {
      await markNotification(leadId, "CONFIRMATION", {
        status: "FAILED",
        lastError: "missing_email_configuration",
      });
    }
    return { admin: "failed", confirmation: "failed" };
  }

  const resend = new Resend(apiKey);
  const send = async (message: OutboundEmail): Promise<{ failure: SendFailure | null; id: string | null }> => {
    try {
      const { data, error } = await resend.emails.send({
        from,
        to: [message.to],
        replyTo: message.replyTo,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
      if (!error) return { failure: null, id: data?.id ?? null };
      return { failure: { name: error.name, statusCode: error.statusCode }, id: null };
    } catch (error) {
      const name = error instanceof Error ? error.name : "Error";
      return { failure: { name, statusCode: null }, id: null };
    }
  };

  let adminResult: NotificationAttemptResult["admin"] = "skipped";
  let confirmationResult: NotificationAttemptResult["confirmation"] = "skipped";

  if (adminRow && (options.force || adminRow.status === "PENDING" || adminRow.status === "FAILED")) {
    await markNotification(leadId, "ADMIN", { status: "PROCESSING" });
    const adminEmail = buildLeadEmail(prepared);
    const sent = await send({ ...adminEmail, to, replyTo: prepared.email });
    if (sent.failure) {
      await markNotification(leadId, "ADMIN", {
        status: "FAILED",
        lastError: sanitizeNotificationError(sent.failure),
      });
      adminResult = "failed";
    } else {
      await markNotification(leadId, "ADMIN", {
        status: "ACCEPTED",
        providerMessageId: sent.id,
        lastError: null,
      });
      adminResult = "accepted";
    }
  }

  if (confirmRow && (options.force || confirmRow.status === "PENDING" || confirmRow.status === "FAILED")) {
    await markNotification(leadId, "CONFIRMATION", { status: "PROCESSING" });
    const confirmation = buildConfirmationEmail(prepared);
    const sent = await send({ ...confirmation, to: prepared.email, replyTo });
    if (sent.failure) {
      await markNotification(leadId, "CONFIRMATION", {
        status: "FAILED",
        lastError: sanitizeNotificationError(sent.failure),
      });
      confirmationResult = "failed";
    } else {
      await markNotification(leadId, "CONFIRMATION", {
        status: "ACCEPTED",
        providerMessageId: sent.id,
        lastError: null,
      });
      confirmationResult = "accepted";
    }
  }

  return { admin: adminResult, confirmation: confirmationResult };
}
