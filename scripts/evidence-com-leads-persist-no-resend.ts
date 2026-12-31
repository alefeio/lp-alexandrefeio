/**
 * Evidência: contato persiste com Resend indisponível.
 * Não envia e-mail real.
 */
import { config as loadEnv } from "dotenv";
import { persistContactLead } from "../src/lib/contact-leads/persist";
import { processContactLeadNotifications } from "../src/lib/contact-leads/notify";
import { getPrisma } from "../src/lib/db/prisma";
import { prepareLead } from "../src/lib/lead";

loadEnv({ path: ".env.commerce-isolated.local", override: true });
delete process.env.RESEND_API_KEY;

async function main() {
  const submissionId = crypto.randomUUID();
  const prepared = prepareLead({
    name: "Evidencia Persistencia",
    company: "Loja QA COM-LEADS",
    whatsapp: "(91) 98888-7001",
    email: "evidencia.persistencia@example.com",
    objective: "delegar-implantacao",
    extra: "",
    startedAt: Date.now() - 5_000,
    submissionId,
  });
  if (!prepared.ok) throw new Error("prepare failed");

  const persisted = await persistContactLead({
    submissionId,
    lead: prepared.lead,
    objective: "delegar-implantacao",
    serviceName: "delegar_implantacao",
    sourcePath: "/trafego-pago?modalidade=delegar-implantacao",
  });
  if (!persisted.ok) throw new Error("persist failed");

  const notify = await processContactLeadNotifications(persisted.leadId, prepared.lead);
  const row = await getPrisma().contactLead.findUnique({
    where: { id: persisted.leadId },
    include: { notifications: true },
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        leadId: persisted.leadId,
        replay: persisted.replay,
        notify,
        notificationStatuses: row?.notifications.map((item) => ({ kind: item.kind, status: item.status })) ?? [],
        status: row?.status,
        isTest: row?.isTest,
        modality: row?.modality,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Error" }));
  process.exit(1);
});
