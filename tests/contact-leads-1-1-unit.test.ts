import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { sanitizeContactSourcePath } from "../src/lib/contact-leads/source-path";

test("sourcePath sanitiza query e remove parâmetros arbitrários", () => {
  assert.equal(
    sanitizeContactSourcePath("/trafego-pago?modalidade=delegar-implantacao&email=a@b.com&gclid=xyz"),
    "/trafego-pago?modalidade=delegar-implantacao",
  );
  assert.equal(sanitizeContactSourcePath("https://evil.example/path"), null);
  assert.equal(sanitizeContactSourcePath("/contato"), "/contato");
});

test("notify usa claim atômico e não force ACCEPTED", () => {
  const notify = readFileSync("src/lib/contact-leads/notify.ts", "utf8");
  const admin = readFileSync("src/lib/contact-leads/admin.ts", "utf8");
  assert.match(notify, /claimContactNotificationSend/);
  assert.match(notify, /idempotencyKey/);
  assert.match(notify, /stale_processing_marked_unknown/);
  assert.match(notify, /resolveContactEmailTransport/);
  assert.equal(notify.includes("force: true"), false);
  assert.equal(admin.includes("force: true"), false);
  assert.match(admin, /adminRetry: true/);
  assert.match(admin, /onlyKind/);
  assert.match(admin, /actorUserId/);
});

test("submitLead consulta replay antes do rate limit", () => {
  const action = readFileSync("src/app/actions/submit-lead.ts", "utf8");
  const lookup = action.indexOf("contactLead.findUnique");
  const rate = action.lastIndexOf("consumeContactLeadRateLimit(");
  assert.ok(lookup > 0 && rate > lookup);
  assert.match(action, /replay: true/);
});
