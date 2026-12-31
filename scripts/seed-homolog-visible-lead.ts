import { config as loadEnv } from "dotenv";
import { submitLead } from "../src/app/actions/submit-lead";

loadEnv({ path: ".env.commerce-isolated.local", override: true });
delete process.env.RESEND_API_KEY;
delete process.env.CONTACT_TO_EMAIL;
delete process.env.CONTACT_FROM_EMAIL;
delete process.env.CONTACT_REPLY_TO_EMAIL;

async function main() {
  const submissionId = crypto.randomUUID();
  const result = await submitLead({
    name: "Homolog Admin View",
    company: "Loja Homolog",
    whatsapp: "(91) 98888-7010",
    email: "homolog.admin.view@example.com",
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId,
    sourcePath: "/trafego-pago?modalidade=delegar-implantacao&utm_source=x&email=leak@x.com",
  });
  console.log(JSON.stringify({ result, submissionId }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
