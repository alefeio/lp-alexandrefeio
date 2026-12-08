/**
 * Lista metadados recentes do Resend sem imprimir destinatários/assuntos com PII.
 * Não reenvia mensagens.
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

async function main() {
  const key = process.env.RESEND_API_KEY ?? "";
  if (!key) {
    console.log(JSON.stringify({ ok: false, reason: "missing_key" }));
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    headers: { Authorization: `Bearer ${key}` },
  });
  const body = (await res.json().catch(() => ({}))) as {
    data?: Array<{ id?: string; created_at?: string; last_event?: string }>;
    name?: string;
    message?: string;
  };
  const rows = body.data ?? [];
  const byEvent: Record<string, number> = {};
  for (const row of rows) {
    const event = row.last_event ?? "unknown";
    byEvent[event] = (byEvent[event] ?? 0) + 1;
  }
  console.log(
    JSON.stringify(
      {
        http: res.status,
        count: rows.length,
        byEvent,
        oldest: rows.at(-1)?.created_at ?? null,
        newest: rows[0]?.created_at ?? null,
        error: body.name ?? body.message ?? null,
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
