import assert from "node:assert/strict";
import test from "node:test";
import {
  buildLeadEmail,
  dispatchLeadEmails,
  prepareLead,
  type OutboundEmail,
  type PreparedLead,
  type SendFailure,
} from "../src/lib/lead";

const baseInput = {
  name: "Maria Silva",
  company: "Loja Demo",
  whatsapp: "(91) 98888-7777",
  email: "lead.teste@example.com",
  objective: "aplicar-orientacao",
  extra: "",
  startedAt: Date.now() - 5_000,
};

function mockSend(failures: Partial<Record<string, SendFailure | null>> = {}) {
  const sent: OutboundEmail[] = [];
  const send = async (message: OutboundEmail): Promise<SendFailure | null> => {
    sent.push(message);
    return failures[message.to] ?? null;
  };
  return { sent, send };
}

test("prepareLead aceita modalidades profissionais e rejeita honeypot/fill rápido", () => {
  const orientacao = prepareLead({ ...baseInput, objective: "aplicar-orientacao" });
  assert.equal(orientacao.ok, true);
  if (orientacao.ok) {
    assert.match(orientacao.lead.interest, /orientação/i);
  }

  const implantacao = prepareLead({ ...baseInput, objective: "delegar-implantacao" });
  assert.equal(implantacao.ok, true);
  if (implantacao.ok) {
    assert.match(implantacao.lead.interest, /implantação/i);
  }

  const honeypot = prepareLead({ ...baseInput, extra: "bot" });
  assert.deepEqual(honeypot, { ok: false, reason: "rejected" });

  const tooFast = prepareLead({ ...baseInput, startedAt: Date.now() });
  assert.deepEqual(tooFast, { ok: false, reason: "rejected" });
});

test("e-mail administrativo inclui interesse da modalidade e reply-to do lead", async () => {
  const prepared = prepareLead({ ...baseInput, objective: "delegar-implantacao" });
  assert.equal(prepared.ok, true);
  if (!prepared.ok) return;

  const email = buildLeadEmail(prepared.lead);
  assert.match(email.text, /Delegar implantação/);
  assert.match(email.html, /Delegar implantação/);

  const { sent, send } = mockSend();
  const outcome = await dispatchLeadEmails(prepared.lead, { adminTo: "ops@example.com", replyTo: "noreply@example.com" }, send);
  assert.deepEqual(outcome, { ok: true, confirmation: "sent" });
  assert.equal(sent.length, 2);
  assert.equal(sent[0]?.to, "ops@example.com");
  assert.equal(sent[0]?.replyTo, prepared.lead.email);
  assert.equal(sent[1]?.to, prepared.lead.email);
  assert.equal(sent[1]?.replyTo, "noreply@example.com");
});

test("falha no admin rejeita; falha na confirmação não perde o lead", async () => {
  const prepared = prepareLead(baseInput);
  assert.equal(prepared.ok, true);
  if (!prepared.ok) return;
  const lead: PreparedLead = prepared.lead;

  const adminFail = mockSend({ "ops@example.com": { name: "transport_error", statusCode: 500 } });
  const rejected = await dispatchLeadEmails(lead, { adminTo: "ops@example.com", replyTo: "noreply@example.com" }, adminFail.send);
  assert.deepEqual(rejected, { ok: false, stage: "admin" });
  assert.equal(adminFail.sent.length, 1);

  const confirmFail = mockSend({ [lead.email]: { name: "bounce", statusCode: 422 } });
  const soft = await dispatchLeadEmails(lead, { adminTo: "ops@example.com", replyTo: "noreply@example.com" }, confirmFail.send);
  assert.deepEqual(soft, { ok: true, confirmation: "failed" });
  assert.equal(confirmFail.sent.length, 2);
});
