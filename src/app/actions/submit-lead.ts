"use server";

import { persistContactLead } from "@/lib/contact-leads/persist";
import { processContactLeadNotifications } from "@/lib/contact-leads/notify";
import { consumeContactLeadRateLimit } from "@/lib/contact-leads/rate-limit";
import { prepareLead, type LeadErrors, type LeadInput } from "@/lib/lead";

export type SubmitLeadResult =
  | { ok: true; confirmation: "sent" | "failed"; leadId: string; replay: boolean }
  | { ok: false; reason: "invalid"; errors: LeadErrors }
  | { ok: false; reason: "rejected" }
  | { ok: false; reason: "conflict" }
  | { ok: false; reason: "unavailable" };

function isValidSubmissionId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.trim());
}

export async function submitLead(input: LeadInput): Promise<SubmitLeadResult> {
  if (!input.submissionId || !isValidSubmissionId(input.submissionId)) {
    return { ok: false, reason: "rejected" };
  }

  const prepared = prepareLead(input);
  if (!prepared.ok) return prepared;

  const rate = await consumeContactLeadRateLimit({
    email: prepared.lead.email,
    digits: prepared.lead.digits,
  }).catch(() => ({ allowed: true }));
  if (!rate.allowed) return { ok: false, reason: "rejected" };

  let persisted: Awaited<ReturnType<typeof persistContactLead>>;
  try {
    persisted = await persistContactLead({
      submissionId: input.submissionId.trim(),
      lead: prepared.lead,
      objective: input.objective,
      serviceName: input.serviceName ?? null,
      sourcePath: input.sourcePath ?? null,
    });
  } catch (error) {
    console.error("contact form: persistence failed", {
      name: error instanceof Error ? error.name : "Error",
    });
    return { ok: false, reason: "unavailable" };
  }

  if (!persisted.ok) return { ok: false, reason: "conflict" };

  // Notificação é complementar: falha de e-mail não desfaz o contato.
  let confirmation: "sent" | "failed" = "failed";
  try {
    const notify = await processContactLeadNotifications(persisted.leadId, prepared.lead);
    confirmation = notify.confirmation === "accepted" ? "sent" : "failed";
  } catch (error) {
    console.error("contact form: notification processing failed", {
      name: error instanceof Error ? error.name : "Error",
    });
  }

  return {
    ok: true,
    confirmation,
    leadId: persisted.leadId,
    replay: persisted.replay,
  };
}
