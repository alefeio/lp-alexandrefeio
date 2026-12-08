/**
 * Somente leitura — actorUserId de NOTIFY_RETRY.
 */
import { config as loadEnv } from "dotenv";
import {
  assertIsolatedCommerceLiveConnection,
  evaluateIsolatedCommerceDatabaseLive,
} from "../src/lib/db/urls";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

async function main() {
  process.env.DATABASE_ENV = "test";
  delete process.env.VERCEL_ENV;

  const evaluated = evaluateIsolatedCommerceDatabaseLive(process.env);
  if (!evaluated.ok) {
    console.log(JSON.stringify({ ok: false, message: evaluated.message }));
    process.exit(2);
  }
  await assertIsolatedCommerceLiveConnection(process.env);

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;
  const { getPrisma } = await import("../src/lib/db/prisma");
  const prisma = getPrisma();

  const retries = await prisma.contactLeadActivity.findMany({
    where: { kind: "NOTIFY_RETRY" },
    orderBy: { createdAt: "asc" },
    select: { id: true, leadId: true, actorUserId: true, body: true, createdAt: true },
  });

  const actorIds = [...new Set(retries.map((r) => r.actorUserId).filter(Boolean))] as string[];
  const users = actorIds.length
    ? await prisma.user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, email: true, role: true, name: true },
      })
    : [];

  console.log(
    JSON.stringify(
      {
        ok: true,
        retryCount: retries.length,
        retries: retries.map((r) => ({
          createdAt: r.createdAt.toISOString(),
          actorUserId: r.actorUserId,
          body: r.body.slice(0, 80),
          leadIdPrefix: r.leadId.slice(0, 8),
        })),
        actors: users.map((u) => ({
          id: u.id,
          emailDomain: (u.email || "").split("@")[1] ?? null,
          role: u.role,
          name: u.name,
          isHomologAdmin: u.email === "com-audit-admin@example.com",
        })),
      },
      null,
      2,
    ),
  );

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Error" }));
  process.exit(1);
});
