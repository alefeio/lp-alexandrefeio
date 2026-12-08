import assert from "node:assert/strict";
import test from "node:test";
import { contactLeadContentHash, isLikelyTestContact, sanitizeNotificationError } from "../src/lib/contact-leads/fingerprint";
import { CONTACT_LEAD_STATUSES } from "../src/lib/contact-leads/types";
import { prepareLead } from "../src/lib/lead";
import { readFileSync } from "node:fs";

test("hash de conteúdo muda quando o e-mail muda", () => {
  const base = {
    name: "Maria",
    company: "Loja",
    whatsapp: "(91) 98888-7777",
    digits: "91988887777",
    email: "a@example.com",
    interest: "Delegar",
    attribution: {},
  };
  const a = contactLeadContentHash(base);
  const b = contactLeadContentHash({ ...base, email: "b@example.com" });
  assert.notEqual(a, b);
});

test("classifica contatos de teste sem falso positivo trivial", () => {
  assert.equal(isLikelyTestContact({ email: "qa@example.com", name: "Ana", company: "Loja" }), true);
  assert.equal(isLikelyTestContact({ email: "ana@loja.com.br", name: "Ana Silva", company: "Loja Norte" }), false);
});

test("erros de notificação são sanitizados", () => {
  assert.equal(sanitizeNotificationError({ name: "validation_error", statusCode: 422 }), "validation_error:422");
  assert.ok((sanitizeNotificationError("x".repeat(500)) ?? "").length <= 180);
});

test("submitLead persiste antes de notificar e LeadForm envia submissionId", () => {
  const action = readFileSync("src/app/actions/submit-lead.ts", "utf8");
  const form = readFileSync("src/components/sections/LeadForm.tsx", "utf8");
  assert.ok(action.indexOf("persistContactLead") < action.indexOf("processContactLeadNotifications"));
  assert.match(form, /submissionId: submissionId\.current/);
  assert.match(form, /if \(!result\.replay\)/);
  assert.match(form, /trackGenerateLeadOnce/);
  assert.match(form, /crypto\.randomUUID\(\)/);
});

test("admin de oportunidades exige requireAdmin e não mistura LandingPageLead", () => {
  const list = readFileSync("src/app/(admin)/admin/leads/page.tsx", "utf8");
  const detail = readFileSync("src/app/(admin)/admin/leads/[id]/page.tsx", "utf8");
  const layout = readFileSync("src/app/(admin)/admin/layout.tsx", "utf8");
  assert.match(list, /requireAdmin/);
  assert.match(detail, /requireAdmin/);
  assert.match(layout, /Oportunidades/);
  assert.equal(list.includes("LandingPageLead"), false);
  assert.equal(detail.includes("LandingPageLead"), false);
  assert.equal(CONTACT_LEAD_STATUSES.includes("NEW"), true);
});

test("prepareLead continua rejeitando honeypot com submissionId", () => {
  const prepared = prepareLead({
    name: "Maria Silva",
    company: "Loja Demo",
    whatsapp: "(91) 98888-7777",
    email: "lead.teste@example.com",
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId: "11111111-1111-4111-8111-111111111111",
  });
  assert.equal(prepared.ok, true);
  const honeypot = prepareLead({
    name: "Maria Silva",
    company: "Loja Demo",
    whatsapp: "(91) 98888-7777",
    email: "lead.teste@example.com",
    objective: "delegar-implantacao",
    extra: "bot",
    startedAt: Date.now() - 5_000,
    submissionId: "11111111-1111-4111-8111-111111111111",
  });
  assert.deepEqual(honeypot, { ok: false, reason: "rejected" });
});
