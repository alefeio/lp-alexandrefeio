/**
 * OWNER-UAT-DIAG-01 — somente leitura. Não altera dados. Não envia e-mail.
 */
import { config as loadEnv } from "dotenv";
import {
  assertIsolatedCommerceLiveConnection,
  evaluateIsolatedCommerceDatabaseLive,
} from "../src/lib/db/urls";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

function maskId(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.length <= 8) return "***";
  return `${value.slice(0, 4)}…${value.slice(-4)} (len=${value.length})`;
}

async function main() {
  process.env.DATABASE_ENV = "test";
  delete process.env.VERCEL_ENV;

  const evaluated = evaluateIsolatedCommerceDatabaseLive(process.env);
  if (!evaluated.ok) {
    console.log(JSON.stringify({ ok: false, stage: "isolation", message: evaluated.message }, null, 2));
    process.exit(2);
  }
  const probed = await assertIsolatedCommerceLiveConnection(process.env);

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;
  const { getPrisma } = await import("../src/lib/db/prisma");
  const prisma = getPrisma();

  const carlos = await prisma.contactLead.findMany({
    where: {
      OR: [
        { email: { equals: "carlos.uat02@example.com", mode: "insensitive" } },
        { name: { contains: "Carlos Homolog UAT02", mode: "insensitive" } },
        { company: { contains: "Comercial Amazônia Teste", mode: "insensitive" } },
      ],
    },
    include: {
      notifications: { orderBy: { kind: "asc" } },
      activities: { orderBy: { createdAt: "asc" }, take: 20 },
    },
    orderBy: { createdAt: "asc" },
  });

  const failedNotifications = await prisma.contactLeadNotification.findMany({
    where: { status: "FAILED" },
    include: {
      lead: { select: { id: true, name: true, email: true, isTest: true, createdAt: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const failedCommercialCount = await prisma.contactLeadNotification.count({
    where: { status: "FAILED", lead: { isTest: false } },
  });
  const failedAllCount = await prisma.contactLeadNotification.count({
    where: { status: "FAILED" },
  });

  const carlosSafe = carlos.map((lead) => ({
    id: maskId(lead.id),
    emailDomain: lead.email.split("@")[1] ?? null,
    nameMatches: lead.name.includes("Carlos Homolog UAT02"),
    companyMatches: lead.company.includes("Comercial Amazônia"),
    status: lead.status,
    isTest: lead.isTest,
    sourcePath: lead.sourcePath,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
    notifications: lead.notifications.map((n) => ({
      kind: n.kind,
      status: n.status,
      attemptCount: n.attemptCount,
      lastAttemptAt: n.lastAttemptAt?.toISOString() ?? null,
      lastError: n.lastError,
      providerMessageIdPresent: Boolean(n.providerMessageId),
      providerMessageIdMasked: maskId(n.providerMessageId),
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
    })),
    activityKinds: lead.activities.map((a) => ({
      kind: a.kind,
      createdAt: a.createdAt.toISOString(),
      bodySafe: a.body.slice(0, 80),
    })),
  }));

  const failedSafe = failedNotifications.map((n) => ({
    kind: n.kind,
    status: n.status,
    attemptCount: n.attemptCount,
    lastError: n.lastError,
    lastAttemptAt: n.lastAttemptAt?.toISOString() ?? null,
    leadIsTest: n.lead.isTest,
    leadNameMatchCarlos: n.lead.name.includes("Carlos"),
    leadEmailDomain: n.lead.email.split("@")[1] ?? null,
    leadCreatedAt: n.lead.createdAt.toISOString(),
    providerMessageIdPresent: Boolean(n.providerMessageId),
  }));

  console.log(
    JSON.stringify(
      {
        ok: true,
        isolation: {
          host: probed.declared.host,
          port: probed.declared.port,
          database: probed.live.database,
          valueHash12: probed.declared.valueHash12,
          productionHostMatch: false,
        },
        carlosLeadCount: carlos.length,
        carlos: carlosSafe,
        failedCounter: {
          allFailedRows: failedAllCount,
          commercialFailedRows: failedCommercialCount,
          note: "Dashboard metrics.notifyFail conta FAILED com lead.isTest=false",
        },
        failedRows: failedSafe,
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
