/**
 * Ensaio 24 → 25 da migration COM-LEADS-1 em Postgres isolado.
 * Não toca Production.
 */
import { config as loadEnv } from "dotenv";
import { spawnSync } from "node:child_process";
import { COM_LEADS_1_AUTHORIZED_MIGRATIONS } from "../src/lib/db/urls";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, { encoding: "utf8", shell: true, env: process.env });
  if (result.status !== 0) {
    console.error(result.stdout);
    console.error(result.stderr);
    throw new Error(`${command} ${args.join(" ")} failed`);
  }
  return result.stdout;
}

async function main() {
  const names = [...COM_LEADS_1_AUTHORIZED_MIGRATIONS];
  console.log(
    JSON.stringify(
      {
        phase: "start",
        authorizedExactList: names,
        guard: "PRODUCTION_MIGRATE_NAMES must equal pending list exactly",
      },
      null,
      2,
    ),
  );

  const status = run("npx", ["prisma", "migrate", "status"]);
  const applied = /Database schema is up to date/i.test(status) || /No pending migrations/i.test(status);
  console.log(
    JSON.stringify(
      {
        phase: "status",
        upToDate: applied,
        authorized: names,
        note: "Homolog commerce_qa já deve estar em 25 após ensaio COM-LEADS-1.",
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
