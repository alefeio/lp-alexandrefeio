import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  buildMockProviderMessageId,
  isProductionLikeEmailEnv,
  resolveContactEmailMockOutcome,
  resolveContactEmailTransport,
} from "../src/lib/contact-leads/email-transport";

test("Production ausente → resend; QA ausente → disabled; inválido → disabled", () => {
  assert.equal(
    resolveContactEmailTransport({ DATABASE_ENV: "production" }).mode,
    "resend",
  );
  assert.equal(
    resolveContactEmailTransport({ VERCEL_ENV: "production" }).mode,
    "resend",
  );
  assert.equal(resolveContactEmailTransport({ DATABASE_ENV: "test" }).mode, "disabled");
  assert.equal(resolveContactEmailTransport({}).mode, "disabled");
  assert.equal(
    resolveContactEmailTransport({
      DATABASE_ENV: "test",
      CONTACT_EMAIL_TRANSPORT: "weird",
    }).mode,
    "disabled",
  );
  assert.equal(
    resolveContactEmailTransport({
      DATABASE_ENV: "production",
      CONTACT_EMAIL_TRANSPORT: "weird",
    }).mode,
    "disabled",
  );
});

test("Valores explícitos resend/disabled/mock prevalecem sobre o ambiente", () => {
  assert.equal(
    resolveContactEmailTransport({
      DATABASE_ENV: "test",
      CONTACT_EMAIL_TRANSPORT: "resend",
    }).mode,
    "resend",
  );
  assert.equal(
    resolveContactEmailTransport({
      DATABASE_ENV: "production",
      CONTACT_EMAIL_TRANSPORT: "disabled",
    }).mode,
    "disabled",
  );
  assert.equal(
    resolveContactEmailTransport({
      DATABASE_ENV: "test",
      CONTACT_EMAIL_TRANSPORT: "mock",
    }).mode,
    "mock",
  );
});

test("Mock outcome e IDs não imitam provedor real", () => {
  assert.equal(resolveContactEmailMockOutcome({}), "accepted");
  assert.equal(resolveContactEmailMockOutcome({ CONTACT_EMAIL_MOCK_RESULT: "failed" }), "failed");
  assert.equal(resolveContactEmailMockOutcome({ CONTACT_EMAIL_MOCK_RESULT: "unknown" }), "unknown");
  const id = buildMockProviderMessageId("lead1", "ADMIN", 2);
  assert.match(id, /^mock:contact-lead\//);
  assert.equal(id.includes("re_"), false);
});

test("isProductionLikeEmailEnv só com rótulos de produção", () => {
  assert.equal(isProductionLikeEmailEnv({ DATABASE_ENV: "production" }), true);
  assert.equal(isProductionLikeEmailEnv({ VERCEL_ENV: "production" }), true);
  assert.equal(isProductionLikeEmailEnv({ DATABASE_ENV: "test" }), false);
  assert.equal(isProductionLikeEmailEnv({ DATABASE_ENV: "development" }), false);
});

test("notify consulta transporte antes de Resend; start UAT força disabled", () => {
  const notify = readFileSync("src/lib/contact-leads/notify.ts", "utf8");
  const start = readFileSync("scripts/start-com-leads-local-uat.ts", "utf8");
  const page = readFileSync("src/app/(admin)/admin/leads/page.tsx", "utf8");
  assert.match(notify, /resolveContactEmailTransport/);
  assert.match(notify, /email_transport_disabled/);
  assert.match(notify, /mock_transport_/);
  assert.match(start, /CONTACT_EMAIL_TRANSPORT\s*=\s*"disabled"/);
  assert.match(page, /Notificações comerciais com falha/);
  assert.match(page, /AdminLeadsRefresh/);
  assert.match(page, /Escopo ativo/);
});
