import assert from "node:assert/strict";
import test from "node:test";
import { config as loadEnv } from "dotenv";
import {
  setContactLeadResendFactoryForTests,
} from "../../src/lib/contact-leads/email-transport";
import { processContactLeadNotifications } from "../../src/lib/contact-leads/notify";
import { persistContactLead } from "../../src/lib/contact-leads/persist";
import { retryContactLeadNotification } from "../../src/lib/contact-leads/admin";
import { getPrisma } from "../../src/lib/db/prisma";
import { prepareLead } from "../../src/lib/lead";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

const SENTINEL_KEY = "re_sentinel_not_real_do_not_call";

function prepared(seed: string) {
  const result = prepareLead({
    name: "Transport QA",
    company: "Loja Transport Isolamento",
    whatsapp: "(91) 98888-7012",
    email: `transport.${seed.slice(0, 8)}@example.com`,
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId: seed,
  });
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error("prepare failed");
  return result.lead;
}

function withEnv(overrides: Record<string, string | undefined>, run: () => Promise<void>) {
  const keys = Object.keys(overrides);
  const previous: Record<string, string | undefined> = {};
  for (const key of keys) {
    previous[key] = process.env[key];
    const value = overrides[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return run().finally(() => {
    for (const key of keys) {
      const value = previous[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    setContactLeadResendFactoryForTests(null);
  });
}

test("COM-LEADS-1.2: QA com credencial sentinela + disabled não chama Resend e preserva lead", async () => {
  await withEnv(
    {
      DATABASE_ENV: "test",
      CONTACT_EMAIL_TRANSPORT: "disabled",
      RESEND_API_KEY: SENTINEL_KEY,
      CONTACT_TO_EMAIL: "sentinel@example.com",
      CONTACT_FROM_EMAIL: "Sentinel <sentinel@example.com>",
      CONTACT_REPLY_TO_EMAIL: "sentinel@example.com",
    },
    async () => {
      let factoryCalls = 0;
      setContactLeadResendFactoryForTests(() => {
        factoryCalls += 1;
        throw new Error("resend_must_not_be_called");
      });

      const submissionId = crypto.randomUUID();
      const lead = prepared(submissionId);
      const persisted = await persistContactLead({
        submissionId,
        lead,
        objective: "delegar-implantacao",
      });
      assert.equal(persisted.ok, true);
      if (!persisted.ok) return;

      const result = await processContactLeadNotifications(persisted.leadId, lead);
      assert.equal(result.admin, "failed");
      assert.equal(result.confirmation, "failed");
      assert.equal(factoryCalls, 0);

      const row = await getPrisma().contactLeadNotification.findUnique({
        where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
      });
      assert.equal(row?.status, "FAILED");
      assert.equal(row?.lastError, "email_transport_disabled");
      assert.equal(row?.providerMessageId, null);

      const stillThere = await getPrisma().contactLead.findUnique({ where: { id: persisted.leadId } });
      assert.ok(stillThere);
    },
  );
});

test("COM-LEADS-1.2: QA config ausente/inválida não chama Resend", async () => {
  for (const transport of [undefined, "bogus"] as const) {
    await withEnv(
      {
        DATABASE_ENV: "test",
        CONTACT_EMAIL_TRANSPORT: transport,
        RESEND_API_KEY: SENTINEL_KEY,
        CONTACT_TO_EMAIL: "sentinel@example.com",
        CONTACT_FROM_EMAIL: "Sentinel <sentinel@example.com>",
        CONTACT_REPLY_TO_EMAIL: "sentinel@example.com",
      },
      async () => {
        let factoryCalls = 0;
        setContactLeadResendFactoryForTests(() => {
          factoryCalls += 1;
          return {
            emails: {
              send: async () => {
                throw new Error("must_not_send");
              },
            },
          };
        });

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
        assert.equal(factoryCalls, 0);
        const row = await getPrisma().contactLeadNotification.findUnique({
          where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
        });
        assert.equal(row?.lastError, "email_transport_disabled");
      },
    );
  }
});

test("COM-LEADS-1.2: mock falha/ambíguo e retry admin respeitam isolamento", async () => {
  await withEnv(
    {
      DATABASE_ENV: "test",
      CONTACT_EMAIL_TRANSPORT: "mock",
      CONTACT_EMAIL_MOCK_RESULT: "failed",
      RESEND_API_KEY: SENTINEL_KEY,
      CONTACT_TO_EMAIL: "sentinel@example.com",
      CONTACT_FROM_EMAIL: "Sentinel <sentinel@example.com>",
      CONTACT_REPLY_TO_EMAIL: "sentinel@example.com",
    },
    async () => {
      let factoryCalls = 0;
      setContactLeadResendFactoryForTests(() => {
        factoryCalls += 1;
        throw new Error("resend_must_not_be_called");
      });

      const submissionId = crypto.randomUUID();
      const lead = prepared(submissionId);
      const persisted = await persistContactLead({
        submissionId,
        lead,
        objective: "delegar-implantacao",
      });
      assert.equal(persisted.ok, true);
      if (!persisted.ok) return;

      const first = await processContactLeadNotifications(persisted.leadId, lead);
      assert.equal(first.admin, "failed");
      assert.equal(factoryCalls, 0);

      process.env.CONTACT_EMAIL_MOCK_RESULT = "unknown";
      const retry = await retryContactLeadNotification({
        leadId: persisted.leadId,
        kind: "ADMIN",
        actorUserId: "com-audit-homolog-admin",
      });
      assert.equal(retry.ok, true);
      if (!retry.ok) return;
      assert.equal(retry.result.admin, "unknown");
      assert.equal(factoryCalls, 0);

      const adminRow = await getPrisma().contactLeadNotification.findUnique({
        where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
      });
      assert.equal(adminRow?.status, "UNKNOWN");
      assert.equal(adminRow?.lastError, "mock_transport_unknown");

      // UNKNOWN não é reenviado.
      const blocked = await retryContactLeadNotification({
        leadId: persisted.leadId,
        kind: "ADMIN",
        actorUserId: "com-audit-homolog-admin",
      });
      assert.equal(blocked.ok, false);
      if (!blocked.ok) assert.equal(blocked.reason, "unknown_blocked");
    },
  );
});

test("COM-LEADS-1.2: mock accepted marca ID mock e Production default continua resend", async () => {
  await withEnv(
    {
      DATABASE_ENV: "test",
      CONTACT_EMAIL_TRANSPORT: "mock",
      CONTACT_EMAIL_MOCK_RESULT: "accepted",
      RESEND_API_KEY: SENTINEL_KEY,
      CONTACT_TO_EMAIL: "sentinel@example.com",
      CONTACT_FROM_EMAIL: "Sentinel <sentinel@example.com>",
      CONTACT_REPLY_TO_EMAIL: "sentinel@example.com",
    },
    async () => {
      let factoryCalls = 0;
      setContactLeadResendFactoryForTests(() => {
        factoryCalls += 1;
        throw new Error("resend_must_not_be_called");
      });

      const submissionId = crypto.randomUUID();
      const lead = prepared(submissionId);
      const persisted = await persistContactLead({
        submissionId,
        lead,
        objective: "delegar-implantacao",
      });
      assert.equal(persisted.ok, true);
      if (!persisted.ok) return;

      const result = await processContactLeadNotifications(persisted.leadId, lead);
      assert.equal(result.admin, "accepted");
      assert.equal(factoryCalls, 0);

      const row = await getPrisma().contactLeadNotification.findUnique({
        where: { leadId_kind: { leadId: persisted.leadId, kind: "ADMIN" } },
      });
      assert.equal(row?.status, "ACCEPTED");
      assert.match(row?.providerMessageId ?? "", /^mock:contact-lead\//);
      assert.equal(row?.lastError, "mock_transport_accepted");

      // Compatibilidade: Production sem var → modo resend (sem chamar aqui).
      const { resolveContactEmailTransport } = await import("../../src/lib/contact-leads/email-transport");
      assert.equal(resolveContactEmailTransport({ DATABASE_ENV: "production" }).mode, "resend");
    },
  );
});
