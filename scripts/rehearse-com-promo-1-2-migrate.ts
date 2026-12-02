/**
 * Ensaio isolado COM-PROMO-1.2: 22 → 24 migrations com guard de lista exata.
 * Usa Postgres temporário em 127.0.0.1:55436. NÃO toca Production nem commerce_qa (:55434).
 *
 *   npx tsx scripts/rehearse-com-promo-1-2-migrate.ts
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config as loadEnv } from "dotenv";
import pg from "pg";
import {
  COM_PROMO_1_AUTHORIZED_MIGRATIONS,
  pendingMatchesAuthorized,
} from "../src/lib/db/urls";

loadEnv({ path: ".env.commerce-isolated.local" });

const CONTAINER = "lp-com-promo-migrate-rehearsal-pg17";
const HOST = "127.0.0.1";
const PORT = "55436";
const USER = "com_promo_rehearsal";
const DATABASE = "com_promo_rehearsal";
const IMAGE = "postgres:17";
const HOLD_DIR = join(process.cwd(), ".tmp-com-promo-migrate-hold");

const BASELINE_COUNT = 22;
const TARGET_COUNT = 24;

function fingerprint(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}

function run(command: string, args: string[], env: NodeJS.ProcessEnv = process.env): Promise<{
  code: number;
  stdout: string;
  stderr: string;
}> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: true, env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("exit", (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

function runInherit(command: string, args: string[], env: NodeJS.ProcessEnv = process.env): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: true, env, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

async function waitForReady(url: string) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 2000 });
      await client.connect();
      await client.query("SELECT 1");
      await client.end();
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error("Postgres de ensaio não ficou pronto a tempo.");
}

function migrationsRoot() {
  return join(process.cwd(), "prisma", "migrations");
}

function holdPromoMigrations() {
  mkdirSync(HOLD_DIR, { recursive: true });
  for (const name of COM_PROMO_1_AUTHORIZED_MIGRATIONS) {
    const from = join(migrationsRoot(), name);
    const to = join(HOLD_DIR, name);
    if (!existsSync(from)) throw new Error(`Migration ausente: ${name}`);
    if (existsSync(to)) rmSync(to, { recursive: true, force: true });
    renameSync(from, to);
  }
}

function restorePromoMigrations() {
  for (const name of COM_PROMO_1_AUTHORIZED_MIGRATIONS) {
    const from = join(HOLD_DIR, name);
    const to = join(migrationsRoot(), name);
    if (!existsSync(from)) continue;
    if (existsSync(to)) rmSync(to, { recursive: true, force: true });
    renameSync(from, to);
  }
  if (existsSync(HOLD_DIR)) rmSync(HOLD_DIR, { recursive: true, force: true });
}

async function appliedCount(url: string): Promise<number> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const rows = await client.query<{ c: number }>(`
      SELECT COUNT(*)::int AS c FROM "_prisma_migrations"
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
    `);
    return rows.rows[0]?.c ?? 0;
  } finally {
    await client.end();
  }
}

async function pendingNames(url: string): Promise<string[]> {
  const { readdirSync } = await import("node:fs");
  const local = readdirSync(migrationsRoot(), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const applied = await client.query<{ migration_name: string }>(`
      SELECT migration_name FROM "_prisma_migrations"
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
    `);
    const appliedSet = new Set(applied.rows.map((row) => row.migration_name));
    return local.filter((name) => !appliedSet.has(name));
  } finally {
    await client.end();
  }
}

async function seedSynthetic(url: string) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const stamp = Date.now();
    await client.query(
      `
      INSERT INTO "user" (id, name, email, "emailVerified", role, "createdAt", "updatedAt")
      VALUES ($1, 'Ensaio Admin', $2, true, 'ADMIN', NOW(), NOW())
      ON CONFLICT (id) DO NOTHING
    `,
      [`rehearsal-admin-${stamp}`, `rehearsal-admin-${stamp}@example.com`],
    );
    await client.query(
      `
      INSERT INTO course (
        id, slug, title, description, status, "commerceStatus",
        "bundlePriceCents", "publishedAt", "createdAt", "updatedAt"
      )
      VALUES (
        $1, $2, 'Curso ensaio 22', 'Sintético pré-COM-PROMO', 'PUBLISHED', 'AVAILABLE',
        9990, NOW(), NOW(), NOW()
      )
    `,
      [`rehearsal-course-${stamp}`, `rehearsal-course-${stamp}`],
    );
    return { courseId: `rehearsal-course-${stamp}`, bundlePriceCents: 9990 };
  } finally {
    await client.end();
  }
}

async function verifyPostMigrate(url: string, courseId: string) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const course = await client.query<{
      bundlePriceCents: number;
      promotionalPriceCents: number | null;
      promotionEnabled: boolean;
    }>(
      `SELECT "bundlePriceCents", "promotionalPriceCents", "promotionEnabled" FROM course WHERE id = $1`,
      [courseId],
    );
    const row = course.rows[0];
    if (!row) throw new Error("Curso sintético ausente após migrate.");
    if (row.bundlePriceCents !== 9990) {
      throw new Error(`Preço efetivo/normal alterado: ${row.bundlePriceCents}`);
    }
    if (row.promotionalPriceCents != null) {
      throw new Error(`promotionalPriceCents deveria ser null; veio ${row.promotionalPriceCents}`);
    }
    if (row.promotionEnabled !== false) {
      throw new Error("promotionEnabled deveria iniciar false.");
    }

    const snap = await client.query<{ c: number }>(`
      SELECT COUNT(*)::int AS c FROM order_item WHERE "promotionActive" IS NOT NULL
    `);
    if ((snap.rows[0]?.c ?? 0) !== 0) {
      throw new Error("Snapshots históricos deveriam permanecer null (sem pedidos com flag).");
    }

    // Compat app antiga: só lê bundlePriceCents.
    const legacy = await client.query<{ price: number }>(
      `SELECT "bundlePriceCents" AS price FROM course WHERE id = $1`,
      [courseId],
    );
    if (legacy.rows[0]?.price !== 9990) {
      throw new Error("Compatibilidade com app anterior falhou (bundlePriceCents).");
    }

    const cols = await client.query<{ column_name: string }>(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'course'
        AND column_name IN ('promotionalPriceCents', 'promotionEnabled')
    `);
    if (cols.rows.length !== 2) throw new Error("Colunas promocionais ausentes.");
  } finally {
    await client.end();
  }
}

async function invokeMigrateScript(input: {
  url: string;
  host: string;
  migrationNames: string[];
  checkOnly?: boolean;
}): Promise<{ code: number; stdout: string; stderr: string }> {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_ENV: "production",
    PRODUCTION_MIGRATE_LOCAL_OPERATOR: "1",
    PRODUCTION_MIGRATE_CONFIRM: "production",
    PRODUCTION_MIGRATE_HOST: input.host,
    PRODUCTION_MIGRATE_NAMES: input.migrationNames.join(","),
    POSTGRES_URL: input.url,
    RUNTIME_DATABASE_URL: input.url,
  };
  delete env.VERCEL_REGION;
  delete env.VERCEL_DEPLOYMENT_ID;
  delete env.AWS_LAMBDA_FUNCTION_NAME;
  delete env.VERCEL_ENV;

  const args = [
    "tsx",
    "scripts/run-production-migrate.ts",
    "--migrations",
    input.migrationNames.join(","),
  ];
  if (input.checkOnly) args.push("--check");
  return run("npx", args, env);
}

async function main() {
  const scenarios: Array<{ name: string; ok: boolean; detail?: string }> = [];
  const password = randomBytes(18).toString("base64url");

  console.log(JSON.stringify({ phase: "start", container: CONTAINER, port: PORT }, null, 2));

  await runInherit("docker", ["rm", "-f", CONTAINER]).catch(() => undefined);
  const createCode = await runInherit("docker", [
    "run",
    "-d",
    "--name",
    CONTAINER,
    "-e",
    `POSTGRES_USER=${USER}`,
    "-e",
    `POSTGRES_PASSWORD=${password}`,
    "-e",
    `POSTGRES_DB=${DATABASE}`,
    "-p",
    `${HOST}:${PORT}:5432`,
    IMAGE,
  ]);
  if (createCode !== 0) throw new Error("Falha ao criar Postgres de ensaio.");

  const url = `postgresql://${USER}:${encodeURIComponent(password)}@${HOST}:${PORT}/${DATABASE}`;
  await waitForReady(url);

  try {
    holdPromoMigrations();
    const migrateEnv: NodeJS.ProcessEnv = {
      ...process.env,
      DATABASE_ENV: "test",
      POSTGRES_URL: url,
      RUNTIME_DATABASE_URL: url,
    };
    delete migrateEnv.VERCEL_ENV;
    const baselineCode = await runInherit("npx", ["prisma", "migrate", "deploy"], migrateEnv);
    if (baselineCode !== 0) throw new Error("Baseline migrate (22) falhou.");
    const baseline = await appliedCount(url);
    if (baseline !== BASELINE_COUNT) {
      throw new Error(`Esperado ${BASELINE_COUNT} migrations baseline; veio ${baseline}.`);
    }
    const seed = await seedSynthetic(url);
    restorePromoMigrations();

    const pending = await pendingNames(url);
    if (pending.length !== 2) {
      throw new Error(`Esperado 2 pendentes COM-PROMO; veio ${pending.join(", ")}`);
    }
    scenarios.push({ name: "baseline_22_ready", ok: true, detail: `pending=${pending.join(",")}` });

    // 1) Somente a primeira autorizada enquanto ambas pendentes → recusa
    {
      const onlyFirst = [COM_PROMO_1_AUTHORIZED_MIGRATIONS[0]];
      const gate = pendingMatchesAuthorized(pending, onlyFirst);
      const result = await invokeMigrateScript({
        url,
        host: HOST,
        migrationNames: onlyFirst,
        checkOnly: true,
      });
      const refused = !gate.ok && result.code !== 0;
      scenarios.push({
        name: "refuse_only_first_when_both_pending",
        ok: refused,
        detail: result.stderr || result.stdout.slice(0, 300),
      });
      if (!refused) throw new Error("Deveria recusar autorização só da primeira.");
    }

    // 2) Lista incorreta
    {
      const wrong = [COM_PROMO_1_AUTHORIZED_MIGRATIONS[0], "20269999000000_wrong"];
      const result = await invokeMigrateScript({
        url,
        host: HOST,
        migrationNames: wrong,
        checkOnly: true,
      });
      scenarios.push({
        name: "refuse_incorrect_list",
        ok: result.code !== 0,
        detail: result.stderr || result.stdout.slice(0, 300),
      });
      if (result.code === 0) throw new Error("Deveria recusar lista incorreta.");
    }

    // 3) Migration inesperada (autoriza extras)
    {
      const unexpected = [...COM_PROMO_1_AUTHORIZED_MIGRATIONS, "20269999000000_extra"];
      const result = await invokeMigrateScript({
        url,
        host: HOST,
        migrationNames: unexpected,
        checkOnly: true,
      });
      scenarios.push({
        name: "refuse_unexpected_extra",
        ok: result.code !== 0,
        detail: result.stderr || result.stdout.slice(0, 300),
      });
      if (result.code === 0) throw new Error("Deveria recusar migration inesperada.");
    }

    // 4) Ordem incorreta
    {
      const reversed = [...COM_PROMO_1_AUTHORIZED_MIGRATIONS].reverse();
      const result = await invokeMigrateScript({
        url,
        host: HOST,
        migrationNames: reversed,
        checkOnly: true,
      });
      scenarios.push({
        name: "refuse_wrong_order",
        ok: result.code !== 0,
        detail: result.stderr || result.stdout.slice(0, 300),
      });
      if (result.code === 0) throw new Error("Deveria recusar ordem incorreta.");
    }

    // 5) Lista exata em --check: sem escrita
    {
      const before = await appliedCount(url);
      const result = await invokeMigrateScript({
        url,
        host: HOST,
        migrationNames: [...COM_PROMO_1_AUTHORIZED_MIGRATIONS],
        checkOnly: true,
      });
      const after = await appliedCount(url);
      const ok = result.code === 0 && before === after && after === BASELINE_COUNT;
      scenarios.push({
        name: "check_exact_list_no_write",
        ok,
        detail: `code=${result.code} before=${before} after=${after}`,
      });
      if (!ok) throw new Error("--check com lista exata falhou ou escreveu.");
    }

    // 6) Execução autorizada das duas
    {
      const result = await invokeMigrateScript({
        url,
        host: HOST,
        migrationNames: [...COM_PROMO_1_AUTHORIZED_MIGRATIONS],
      });
      const count = await appliedCount(url);
      const pendingAfter = await pendingNames(url);
      const ok = result.code === 0 && count === TARGET_COUNT && pendingAfter.length === 0;
      scenarios.push({
        name: "authorized_deploy_22_to_24",
        ok,
        detail: `code=${result.code} applied=${count} pending=${pendingAfter.join(",") || "none"}`,
      });
      if (!ok) throw new Error("Deploy autorizado 22→24 falhou.");
      await verifyPostMigrate(url, seed.courseId);
      scenarios.push({ name: "post_migrate_invariants", ok: true });
    }

    const report = {
      phase: "done",
      ok: scenarios.every((row) => row.ok),
      container: CONTAINER,
      host: HOST,
      port: PORT,
      database: DATABASE,
      userFingerprint: fingerprint(USER),
      baselineMigrations: BASELINE_COUNT,
      targetMigrations: TARGET_COUNT,
      productionTouched: false,
      commerceQaTouched: false,
      scenarios,
    };
    writeFileSync(
      join(process.cwd(), "docs", "evidence", "com-promo-1", "rehearsal-22-to-24.json"),
      JSON.stringify(report, null, 2),
      "utf8",
    );
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exit(1);
  } finally {
    restorePromoMigrations();
    await runInherit("docker", ["rm", "-f", CONTAINER]).catch(() => undefined);
  }
}

main().catch((error) => {
  restorePromoMigrations();
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
