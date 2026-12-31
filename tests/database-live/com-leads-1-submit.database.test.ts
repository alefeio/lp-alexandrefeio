import assert from "node:assert/strict";
import test from "node:test";
import { config as loadEnv } from "dotenv";
import { submitLead } from "../../src/app/actions/submit-lead";
import { getPrisma } from "../../src/lib/db/prisma";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

test("COM-LEADS-1.1: submitLead persiste sem Resend e replay não duplica", async () => {
  delete process.env.RESEND_API_KEY;
  delete process.env.CONTACT_TO_EMAIL;
  delete process.env.CONTACT_FROM_EMAIL;
  delete process.env.CONTACT_REPLY_TO_EMAIL;

  const submissionId = crypto.randomUUID();
  const payload = {
    name: "Fluxo Completo",
    company: "Loja Fluxo",
    whatsapp: "(91) 98888-7003",
    email: `fluxo.${submissionId.slice(0, 8)}@example.com`,
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId,
    sourcePath: "/trafego-pago?modalidade=delegar-implantacao&email=leak@x.com&gclid=abc",
  };

  const first = await submitLead(payload);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.replay, false);
  assert.equal(first.confirmation, "failed");

  const row = await getPrisma().contactLead.findUnique({ where: { id: first.leadId } });
  assert.equal(row?.sourcePath, "/trafego-pago?modalidade=delegar-implantacao");
  assert.equal(row?.status, "NEW");

  const replay = await submitLead(payload);
  assert.equal(replay.ok, true);
  if (!replay.ok) return;
  assert.equal(replay.replay, true);
  assert.equal(replay.leadId, first.leadId);

  const conflict = await submitLead({ ...payload, email: "outro@example.com" });
  assert.equal(conflict.ok, false);
  if (!conflict.ok) assert.equal(conflict.reason, "conflict");

  const count = await getPrisma().contactLead.count({ where: { submissionId } });
  assert.equal(count, 1);
});
