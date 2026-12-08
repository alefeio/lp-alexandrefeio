/**
 * Inicialização isolada COM-LEADS na porta 3011.
 * - Banco: somente commerce_qa (via .env.commerce-isolated.local)
 * - E-mail: CONTACT_EMAIL_TRANSPORT=disabled (bloqueia Resend mesmo com chave em .env.local)
 * - Não toca portas 3010/3012/3013
 * - Não envia e-mail real
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  assertIsolatedCommerceLiveConnection,
  evaluateIsolatedCommerceDatabaseLive,
  fingerprintDatabaseUrl,
} from "../src/lib/db/urls";

const PORT = "3011";
const HOST = "127.0.0.1";
const ISOLATED_ENV_FILE = ".env.commerce-isolated.local";

async function main() {
  if (!existsSync(ISOLATED_ENV_FILE)) {
    console.error(JSON.stringify({ ok: false, error: `missing_${ISOLATED_ENV_FILE}` }));
    process.exit(2);
  }

  // Carrega isolamento com override; em seguida força transporte e rótulos seguros.
  loadEnv({ path: ISOLATED_ENV_FILE, override: true });

  process.env.DATABASE_ENV = "test";
  process.env.MERCADO_PAGO_ENV = "test";
  process.env.CONTACT_EMAIL_TRANSPORT = "disabled";
  delete process.env.VERCEL_ENV;
  delete process.env.CONTACT_EMAIL_MOCK_RESULT;

  // Prefixa DATABASE_URL ao mesmo alvo isolado para o runtime Next/Prisma.
  const isolatedUrl = process.env.ISOLATED_COMMERCE_DATABASE_URL?.trim();
  if (!isolatedUrl) {
    console.error(JSON.stringify({ ok: false, error: "missing_ISOLATED_COMMERCE_DATABASE_URL" }));
    process.exit(2);
  }
  process.env.DATABASE_URL = isolatedUrl;
  process.env.RUNTIME_DATABASE_URL = isolatedUrl;
  process.env.POSTGRES_URL = isolatedUrl;

  // BETTER_AUTH_URL alinhada à porta de homolog (não Production).
  process.env.BETTER_AUTH_URL = `http://${HOST}:${PORT}`;

  const evaluated = evaluateIsolatedCommerceDatabaseLive(process.env);
  if (!evaluated.ok) {
    console.error(JSON.stringify({ ok: false, stage: "isolation_eval", message: evaluated.message }));
    process.exit(2);
  }

  const probed = await assertIsolatedCommerceLiveConnection(process.env);
  if (probed.live.database !== "commerce_qa") {
    console.error(JSON.stringify({ ok: false, stage: "wrong_database", live: probed.live }));
    process.exit(2);
  }

  const fp = fingerprintDatabaseUrl(isolatedUrl);
  if (fp?.hostClass !== "localhost" || fp.port !== "55434") {
    console.error(
      JSON.stringify({
        ok: false,
        stage: "unexpected_target",
        hostClass: fp?.hostClass ?? null,
        port: fp?.port ?? null,
      }),
    );
    process.exit(2);
  }

  // Vars já definidas no processo-pai não são sobrescritas pelo .env.local do Next.
  // CONTACT_EMAIL_TRANSPORT=disabled permanece efetivo mesmo se RESEND_* existir em .env.local.
  console.log(
    JSON.stringify(
      {
        ok: true,
        starting: true,
        host: HOST,
        port: Number(PORT),
        database: probed.live.database,
        valueHash12: probed.declared.valueHash12,
        contactEmailTransport: process.env.CONTACT_EMAIL_TRANSPORT,
        productionHostMatch: false,
        note: "Next may still load .env.local for auth secrets; commercial email transport remains disabled.",
      },
      null,
      2,
    ),
  );

  const nextBin = join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(nextBin)) {
    console.error(JSON.stringify({ ok: false, error: "missing_next_bin", nextBin }));
    process.exit(2);
  }

  const child = spawn(process.execPath, [nextBin, "start", "-p", PORT, "-H", HOST], {
    stdio: "inherit",
    shell: false,
    env: { ...process.env },
    cwd: process.cwd(),
  });

  child.on("exit", (code, signal) => {
    if (signal) process.exit(1);
    process.exit(code ?? 1);
  });
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Error" }));
  process.exit(1);
});
