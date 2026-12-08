"use server";

import { revalidatePath } from "next/cache";
import {
  addContactLeadNote,
  parseContactLeadStatus,
  retryContactLeadNotifications,
  updateContactLeadStatus,
} from "@/lib/contact-leads/admin";
import { requireAdmin } from "@/lib/auth/session";

export async function updateContactLeadStatusAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;
  const leadId = String(formData.get("leadId") ?? "");
  const status = parseContactLeadStatus(String(formData.get("status") ?? ""));
  const lostReason = String(formData.get("lostReason") ?? "").trim() || null;
  if (!leadId || !status) return;
  await updateContactLeadStatus({
    leadId,
    status,
    actorUserId: session.user.id,
    lostReason,
  });
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function addContactLeadNoteAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;
  const leadId = String(formData.get("leadId") ?? "");
  const body = String(formData.get("body") ?? "");
  const nextRaw = String(formData.get("nextContactAt") ?? "").trim();
  const proposalRaw = String(formData.get("proposalCents") ?? "").trim();
  const nextContactAt = nextRaw ? new Date(nextRaw) : null;
  const proposalCents = proposalRaw ? Number.parseInt(proposalRaw, 10) : null;
  await addContactLeadNote({
    leadId,
    actorUserId: session.user.id,
    body,
    nextContactAt: nextContactAt && !Number.isNaN(nextContactAt.getTime()) ? nextContactAt : null,
    proposalCents: Number.isFinite(proposalCents) ? proposalCents : null,
  });
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function retryContactLeadNotificationsAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;
  const leadId = String(formData.get("leadId") ?? "");
  if (!leadId) return;
  await retryContactLeadNotifications(leadId);
  revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath("/admin/leads");
}
