import assert from "node:assert/strict";
import test from "node:test";
import { config as loadEnv } from "dotenv";
import { claimContactNotificationSend, processContactLeadNotifications } from "../../src/lib/contact-leads/notify";
import { persistContactLead } from "../../src/lib/contact-leads/persist";
import { getPrisma } from "../../src/lib/db/prisma";
import { prepareLead } from "../../src/lib/lead";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

function prepared(seed: string) {
  const result = prepareLead({
    name: "Notify QA",
    company: "Loja Notify",
    whatsapp: "(91) 98888-7002",
    email: `notify.${seed.slice(0, 8)}@example.com`,
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId: seed,
  });
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("prepare failed");
  return result.lead;
}

test("COM-LEADS-1.1: claim atômico de notificação evita envio duplicado", async () => {
  delete process.env.RESEND_API_KEY;
  const submissionId = crypto.randomUUID();
  const lead = prepared(submissionId);
  const persisted = await persistContactLead({
    submissionId,
    lead,
    objective: "delegar-implantacao",
  });
  assert.equal(persisted.ok, true);
  if (!persisted.ok) return;

  const claims = await Promise.all(
    Array.from({ length: 8 }, () => claimContactNotificationSend(persisted.leadId, "ADMIN")),
  );
  const sends = claims.filter((item) => item.action === "send");
  assert.equal(sends.length, 1);

  const row = await getPrisma().contactLeadNotification.findUnique({
    where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
  });
  assert.equal(row?.status, "PROCESSING");
  assert.equal(row?.attemptCount, 1);
});

test("COM-LEADS-1.1: ACCEPTED e UNKNOWN não são reenviados; admin só retenta FAILED", async () => {
  delete process.env.RESEND_API_KEY;
  const submissionId = crypto.randomUUID();
  const lead = prepared(submissionId);
  const persisted = await persistContactLead({
    submissionId,
    lead,
    objective: "delegar-implantacao",
  });
  assert.equal(persisted.ok, true);
  if (!persisted.ok) return;

  await processContactLeadNotifications(persisted.leadId, lead);
  const failed = await getPrisma().contactLeadNotification.findUnique({
    where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
  });
  assert.equal(failed?.status, "FAILED");

  await getPrisma().contactLeadNotification.update({
    where: { leadId_kind: { leadId: persisted.leadId, kind: "CONFIRMATION" } },
    data: { status: "ACCEPTED", attemptCount: 1, providerMessageId: "msg_test" },
  });

  const acceptedClaim = await claimContactNotificationSend(persisted.leadId, "CONFIRMATION", {
    adminRetry: true,
  });
  assert.equal(acceptedClaim.action, "skip");

  await getPrisma().contactLeadNotification.update({
    where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
    data: { status: "UNKNOWN", lastError: "stale_processing_marked_unknown" },
  });
  const unknownClaim = await claimContactNotificationSend(persisted.leadId, "ADMIN", {
    adminRetry: true,
  });
  assert.equal(unknownClaim.action, "skip");

  await getPrisma().contactLeadNotification.update({
    where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
    data: { status: "FAILED", lastError: "missing_email_configuration" },
  });
  const failedClaim = await claimContactNotificationSend(persisted.leadId, "ADMIN", {
    adminRetry: true,
  });
  assert.equal(failedClaim.action, "send");
});
