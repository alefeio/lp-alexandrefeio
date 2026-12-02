/**
 * Migrate deploy autorizado em Production (operador local).
 * Não altera DATABASE_ENV/VERCEL_ENV. Nunca roda no runtime Vercel.
 *
 * A lista autorizada deve coincidir exatamente com as pendências do banco
 * (mesmos nomes, mesma ordem). `prisma migrate deploy` aplica todas as
 * pendentes — por isso a autorização é da lista completa, não FIFO unitário.
 *
 * Uso (PowerShell) — release com duas migrations (COM-PROMO-1):
 *   $env:PRODUCTION_MIGRATE_LOCAL_OPERATOR="1"
 *   $env:PRODUCTION_MIGRATE_CONFIRM="production"
 *   $env:PRODUCTION_MIGRATE_NAMES="20261202010000_com_promo_1_course_promotional_pricing,20261202020000_com_promo_1_1_order_item_promotion_snapshot"
 *   $env:PRODUCTION_MIGRATE_HOST="db.prisma.io"
 *   npx tsx scripts/run-production-migrate.ts --migrations 20261202010000_com_promo_1_course_promotional_pricing,20261202020000_com_promo_1_1_order_item_promotion_snapshot
 *
 * Release unitária (compat):
 *   $env:PRODUCTION_MIGRATE_NAME="20261111010000_add_personal_note"
 *   npx tsx scripts/run-production-migrate.ts --migration 20261111010000_add_personal_note
 *
 * Pré-checagem sem escrita: acrescente --check
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { config as loadEnv } from "dotenv";
import pg from "pg";
import {
  assertAuthorizedProductionMigrate,
  getMigrationDatabaseUrl,
  parseMigrationNameList,
  pendingMatchesAuthorized,
} from "../src/lib/db/urls";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

function parseArgs(argv: string[]) {
  let migrationNames: string[] = [];
  let checkOnly = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check") {
      checkOnly = true;
      continue;
    }
    if (arg === "--migrations" || arg === "--migration") {
      const raw = argv[i + 1]?.trim() ?? "";
      migrationNames = parseMigrationNameList(raw);
      i += 1;
      continue;
    }
    if (arg.startsWith("--migrations=")) {
      migrationNames = parseMigrationNameList(arg.slice("--migrations=".length));
      continue;
    }
    if (arg.startsWith("--migration=")) {
      migrationNames = parseMigrationNameList(arg.slice("--migration=".length));
    }
  }
  return { migrationNames, checkOnly };
}

function fingerprint(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}

function localMigrationNames(): string[] {
  return readdirSync(join(process.cwd(), "prisma", "migrations"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

type Preflight = {
  host: string;
  database: string;
  userFingerprint: string;
  dbUser: string;
  serverAddr: string | null;
  lessonNoteCount: number;
  personalNoteExists: boolean;
  pending: string[];
  inProgressOrFailed: string[];
  appliedCount: number;
  appliedNames: string[];
};

async function readPreflight(connectionString: string): Promise<Preflight> {
  const parsed = new URL(connectionString.replace(/^postgres:\/\//i, "postgresql://"));
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 15000,
    statement_timeout: 20000,
    query_timeout: 20000,
  });
  await client.connect();
  try {
    const identity = await client.query<{
      db: string;
      db_user: string;
      server_addr: string | null;
    }>(`
      SELECT
        current_database() AS db,
        current_user AS db_user,
        inet_server_addr()::text AS server_addr
    `);

    const applied = await client.query<{
      migration_name: string;
      finished_at: Date | null;
      rolled_back_at: Date | null;
    }>(`
      SELECT migration_name, finished_at, rolled_back_at
      FROM "_prisma_migrations"
      ORDER BY started_at ASC
    `);

    const tables = await client.query<{ personal_note_exists: boolean }>(`
      SELECT to_regclass('public.personal_note') IS NOT NULL AS personal_note_exists
    `);

    const notes = await client.query<{ c: number }>(`SELECT COUNT(*)::int AS c FROM "lesson_note"`);

    const appliedNames = applied.rows
      .filter((row) => row.finished_at && !row.rolled_back_at)
      .map((row) => row.migration_name);
    const local = localMigrationNames();
    const pending = local.filter((name) => !appliedNames.includes(name));
    const inProgressOrFailed = applied.rows
      .filter((row) => !row.finished_at && !row.rolled_back_at)
      .map((row) => row.migration_name);

    return {
      host: parsed.hostname,
      database: identity.rows[0].db,
      userFingerprint: fingerprint(parsed.username),
      dbUser: identity.rows[0].db_user,
      serverAddr: identity.rows[0].server_addr,
      lessonNoteCount: notes.rows[0].c,
      personalNoteExists: tables.rows[0].personal_note_exists,
      pending,
      inProgressOrFailed,
      appliedCount: appliedNames.length,
      appliedNames,
    };
  } finally {
    await client.end();
  }
}

async function readMigrationCompletion(connectionString: string, migrationNames: string[]) {
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 15000,
    statement_timeout: 20000,
    query_timeout: 20000,
  });
  await client.connect();
  try {
    const rows = await client.query<{
      migration_name: string;
      finished_at: Date | null;
      rolled_back_at: Date | null;
    }>(
      `
      SELECT migration_name, finished_at, rolled_back_at
      FROM "_prisma_migrations"
      WHERE migration_name = ANY($1::text[])
      ORDER BY started_at ASC
    `,
      [migrationNames],
    );

    const byName = new Map(rows.rows.map((row) => [row.migration_name, row]));
    const completions = migrationNames.map((name) => {
      const row = byName.get(name) ?? null;
      return {
        name,
        finished: Boolean(row?.finished_at),
        rolledBack: Boolean(row?.rolled_back_at),
        present: Boolean(row),
      };
    });

    const notes = await client.query<{ c: number }>(`SELECT COUNT(*)::int AS c FROM "lesson_note"`);

    const applied = await client.query<{
      migration_name: string;
      finished_at: Date | null;
      rolled_back_at: Date | null;
    }>(`
      SELECT migration_name, finished_at, rolled_back_at
      FROM "_prisma_migrations"
      ORDER BY started_at ASC
    `);
    const appliedNames = applied.rows
      .filter((row) => row.finished_at && !row.rolled_back_at)
      .map((row) => row.migration_name);
    const local = localMigrationNames();
    const pending = local.filter((name) => !appliedNames.includes(name));

    const courseCols = await client.query<{ column_name: string }>(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'course'
        AND column_name IN ('promotionalPriceCents', 'promotionEnabled')
      ORDER BY column_name
    `);
    const orderItemCols = await client.query<{ column_name: string }>(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'order_item'
        AND column_name = 'promotionActive'
    `);
    const promoEnabled = await client.query<{ c: number }>(`
      SELECT COUNT(*)::int AS c FROM "course" WHERE "promotionEnabled" = true
    `).catch(() => ({ rows: [{ c: -1 }] }));

    const personalNoteExists = await client.query<{ ok: boolean }>(`
      SELECT to_regclass('public.personal_note') IS NOT NULL AS ok
    `);

    return {
      completions,
      lessonNoteCount: notes.rows[0].c,
      pending,
      appliedCount: appliedNames.length,
      coursePromoColumns: courseCols.rows.map((row) => row.column_name),
      orderItemPromotionActive: orderItemCols.rows.length > 0,
      coursesWithPromotionEnabled: promoEnabled.rows[0]?.c ?? -1,
      personalNoteExists: personalNoteExists.rows[0]?.ok === true,
    };
  } finally {
    await client.end();
  }
}

function runPrismaMigrateDeploy(): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn("npx", ["prisma", "migrate", "deploy"], {
      stdio: "inherit",
      shell: true,
      env: process.env,
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

async function main() {
  const { migrationNames, checkOnly } = parseArgs(process.argv.slice(2));
  if (migrationNames.length === 0) {
    console.error(
      "Uso: npx tsx scripts/run-production-migrate.ts --migrations <a,b> [--check]\n" +
        "  ou: npx tsx scripts/run-production-migrate.ts --migration <name> [--check]",
    );
    process.exit(1);
  }

  const auth = assertAuthorizedProductionMigrate({ migrationNames });
  const connectionString = getMigrationDatabaseUrl();

  console.log(
    JSON.stringify(
      {
        phase: "authorize",
        databaseEnv: auth.databaseEnv,
        migrationNames: auth.migrationNames,
        host: auth.actualHost,
        checkOnly,
        localOperator: process.env.PRODUCTION_MIGRATE_LOCAL_OPERATOR === "1",
        platformRuntime: Boolean(
          process.env.VERCEL_REGION ||
            process.env.VERCEL_DEPLOYMENT_ID ||
            process.env.AWS_LAMBDA_FUNCTION_NAME,
        ),
      },
      null,
      2,
    ),
  );

  const before = await readPreflight(connectionString);
  console.log(
    JSON.stringify(
      {
        phase: "preflight",
        host: before.host,
        database: before.database,
        userFingerprint: before.userFingerprint,
        dbUser: before.dbUser,
        serverAddr: before.serverAddr,
        appliedCount: before.appliedCount,
        pending: before.pending,
        inProgressOrFailed: before.inProgressOrFailed,
        lessonNoteCount: before.lessonNoteCount,
        personalNoteExists: before.personalNoteExists,
      },
      null,
      2,
    ),
  );

  if (before.host.toLowerCase() !== auth.expectedHost) {
    throw new Error("Abortado: host observado na URL não confere com o autorizado.");
  }

  if (before.inProgressOrFailed.length > 0) {
    throw new Error(
      `Abortado: migration em andamento ou falhada: ${before.inProgressOrFailed.join(", ")}`,
    );
  }

  const pendingGate = pendingMatchesAuthorized(before.pending, auth.migrationNames);
  if (!pendingGate.ok) {
    throw new Error(pendingGate.message);
  }

  if (checkOnly) {
    console.log(
      JSON.stringify(
        { phase: "check", ok: true, wrote: false, migrationNames: auth.migrationNames },
        null,
        2,
      ),
    );
    return;
  }

  const exitCode = await runPrismaMigrateDeploy();
  if (exitCode !== 0) {
    console.error(
      JSON.stringify(
        {
          phase: "migrate",
          ok: false,
          exitCode,
          note: "Interrompido. Não executar migrate resolve nem DROP sem nova autorização.",
        },
        null,
        2,
      ),
    );
    process.exit(exitCode);
  }

  const after = await readMigrationCompletion(connectionString, auth.migrationNames);
  console.log(
    JSON.stringify(
      {
        phase: "postflight",
        completions: after.completions,
        pending: after.pending,
        appliedCount: after.appliedCount,
        coursePromoColumns: after.coursePromoColumns,
        orderItemPromotionActive: after.orderItemPromotionActive,
        coursesWithPromotionEnabled: after.coursesWithPromotionEnabled,
        counts: {
          lesson_note_before: before.lessonNoteCount,
          lesson_note_after: after.lessonNoteCount,
        },
      },
      null,
      2,
    ),
  );

  for (const row of after.completions) {
    if (!row.present || !row.finished || row.rolledBack) {
      throw new Error(
        `Postflight: migration ${row.name} não registrada como concluída em _prisma_migrations.`,
      );
    }
  }

  if (after.pending.length > 0) {
    throw new Error(
      `Postflight: ainda há pendências inesperadas após o deploy: ${after.pending.join(", ")}.`,
    );
  }

  if (after.lessonNoteCount !== before.lessonNoteCount) {
    throw new Error(
      `Postflight: lesson_note mudou de ${before.lessonNoteCount} para ${after.lessonNoteCount}.`,
    );
  }

  const includesComPromo = auth.migrationNames.some((name) => name.includes("com_promo_1"));
  if (includesComPromo) {
    if (
      !after.coursePromoColumns.includes("promotionalPriceCents") ||
      !after.coursePromoColumns.includes("promotionEnabled")
    ) {
      throw new Error("Postflight: colunas promocionais de course ausentes.");
    }
    if (!after.orderItemPromotionActive) {
      throw new Error("Postflight: coluna order_item.promotionActive ausente.");
    }
    if (after.coursesWithPromotionEnabled !== 0) {
      throw new Error(
        `Postflight: esperado promotionEnabled=false em todos os cursos; encontrados ${after.coursesWithPromotionEnabled} ativos.`,
      );
    }
  }

  const onlyPersonalNote =
    auth.migrationNames.length === 1 && auth.migrationNames[0] === "20261111010000_add_personal_note";
  if (onlyPersonalNote && !after.personalNoteExists) {
    throw new Error("Postflight: tabela personal_note ausente.");
  }

  console.log(JSON.stringify({ phase: "done", ok: true, migrationNames: auth.migrationNames }, null, 2));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "falha";
  console.error(message);
  process.exit(1);
});
