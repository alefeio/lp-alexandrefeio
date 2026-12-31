/**
 * Diagnóstico Resend sem imprimir credenciais nem PII de destinatários.
 * Não envia e-mails.
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

async function main() {
  const key = process.env.RESEND_API_KEY ?? "";
  const from = process.env.CONTACT_FROM_EMAIL ?? "";
  const toConfigured = Boolean(process.env.CONTACT_TO_EMAIL);
  const replyConfigured = Boolean(process.env.CONTACT_REPLY_TO_EMAIL);
  const keyMeta = key ? { present: true, prefix: key.slice(0, 3), length: key.length } : { present: false };

  if (!key) {
    console.log(JSON.stringify({ keyMeta, toConfigured, replyConfigured, fromDomain: from.split("@")[1] ?? null, error: "missing_key" }, null, 2));
    process.exit(0);
  }

  const headers = { Authorization: `Bearer ${key}` };
  const domainsRes = await fetch("https://api.resend.com/domains", { headers });
  const domainsBody = (await domainsRes.json().catch(() => ({}))) as {
    data?: Array<{ name?: string; status?: string; region?: string }>;
    name?: string;
    message?: string;
  };
  const domains = (domainsBody.data ?? []).map((item) => ({
    name: item.name ?? null,
    status: item.status ?? null,
    region: item.region ?? null,
  }));

  const apiKeysRes = await fetch("https://api.resend.com/api-keys", { headers });
  const apiKeysStatus = apiKeysRes.status;

  console.log(
    JSON.stringify(
      {
        keyMeta,
        toConfigured,
        replyConfigured,
        fromDomain: from.includes("@") ? from.split("@")[1] : null,
        domainsHttp: domainsRes.status,
        domains,
        domainsError: domainsBody.name ?? domainsBody.message ?? null,
        apiKeysHttp: apiKeysStatus,
        note: "Aceite Resend ≠ entrega na caixa. Histórico de mensagens requer painel/API com permissão de leitura.",
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(JSON.stringify({ error: error instanceof Error ? error.name : "Error" }));
  process.exit(1);
});
