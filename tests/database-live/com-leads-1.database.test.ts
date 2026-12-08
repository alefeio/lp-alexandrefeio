import assert from "node:assert/strict";
import test from "node:test";
import { config as loadEnv } from "dotenv";
import { persistContactLead } from "../../src/lib/contact-leads/persist";
import { processContactLeadNotifications } from "../../src/lib/contact-leads/notify";
import { getPrisma } from "../../src/lib/db/prisma";
import { prepareLead } from "../../src/lib/lead";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

function prepared(seed: string) {
  const result = prepareLead({
    name: "Maria Silva",
    company: "Loja Demo",
    whatsapp: "(91) 98888-7777",
    email: `maria.${seed}@example.com`,
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId: seed,
  });
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("prepare failed");
  return result.lead;
}

test("COM-LEADS-1: persiste contato mesmo sem Resend e é idempotente", async () => {
  const previousKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  const submissionId = crypto.randomUUID();
  const lead = prepared(submissionId);

  const first = await persistContactLead({
    submissionId,
    lead,
    objective: "delegar-implantacao",
    serviceName: "delegar_implantacao",
    sourcePath: "/trafego-pago?modalidade=delegar-implantacao",
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const notify = await processContactLeadNotifications(first.leadId, lead);
  assert.equal(notify.admin, "failed");
  assert.equal(notify.confirmation, "failed");

  const row = await getPrisma().contactLead.findUnique({
    where: { id: first.leadId },
    include: { notifications: true },
  });
  assert.ok(row);
  assert.equal(row?.objective, "delegar-implantacao");
  assert.equal(row?.isTest, true);
  assert.ok(row?.notifications.every((item) => item.status === "FAILED"));

  const replay = await persistContactLead({
    submissionId,
    lead,
    objective: "delegar-implantacao",
  });
  assert.equal(replay.ok, true);
  if (replay.ok) {
    assert.equal(replay.replay, true);
    assert.equal(replay.leadId, first.leadId);
  }

  const conflictLead = { ...lead, email: "outra@example.com" };
  const conflict = await persistContactLead({
    submissionId,
    lead: conflictLead,
    objective: "delegar-implantacao",
  });
  assert.deepEqual(conflict, { ok: false, reason: "conflict" });

  const count = await getPrisma().contactLead.count({ where: { submissionId } });
  assert.equal(count, 1);

  if (previousKey) process.env.RESEND_API_KEY = previousKey;
});

test("COM-LEADS-1: concorrência com a mesma chave cria um único registro", async () => {
  const submissionId = crypto.randomUUID();
  const lead = prepared(submissionId);
  const results = await Promise.all(
    Array.from({ length: 8 }, () =>
      persistContactLead({
        submissionId,
        lead,
        objective: "aplicar-orientacao",
        sourcePath: "/trafego-pago?modalidade=aplicar-orientacao",
      }),
    ),
  );
  assert.ok(results.every((item) => item.ok));
  const ids = new Set(results.map((item) => (item.ok ? item.leadId : "")));
  assert.equal(ids.size, 1);
  const count = await getPrisma().contactLead.count({ where: { submissionId } });
  assert.equal(count, 1);
});
