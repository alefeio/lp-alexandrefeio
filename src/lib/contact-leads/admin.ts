import { getPrisma } from "@/lib/db/prisma";
import { processContactLeadNotifications } from "@/lib/contact-leads/notify";
import {
  CONTACT_LEAD_STATUSES,
  type ContactLeadStatusValue,
} from "@/lib/contact-leads/types";
import type { PreparedLead } from "@/lib/lead";

const PAGE_SIZE = 20;

export function parseContactLeadStatus(value: string | undefined): ContactLeadStatusValue | null {
  if (!value) return null;
  return CONTACT_LEAD_STATUSES.includes(value as ContactLeadStatusValue)
    ? (value as ContactLeadStatusValue)
    : null;
}

export async function loadContactLeadDashboard(input: {
  q?: string;
  status?: string;
  scope?: "commercial" | "test" | "all";
  page?: number;
}) {
  const prisma = getPrisma();
  const scope = input.scope ?? "commercial";
  const status = parseContactLeadStatus(input.status);
  const page = Math.max(1, input.page ?? 1);
  const q = input.q?.trim() ?? "";

  const where = {
    ...(scope === "commercial" ? { isTest: false } : scope === "test" ? { isTest: true } : {}),
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { company: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { whatsapp: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, rows, counts, notifyFail] = await Promise.all([
    prisma.contactLead.count({ where }),
    prisma.contactLead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        notifications: { select: { kind: true, status: true } },
      },
    }),
    prisma.contactLead.groupBy({
      by: ["status"],
      where: { isTest: false },
      _count: { _all: true },
    }),
    prisma.contactLeadNotification.count({
      where: {
        status: "FAILED",
        lead: { isTest: false },
      },
    }),
  ]);

  const byStatus = Object.fromEntries(counts.map((row) => [row.status, row._count._all])) as Partial<
    Record<ContactLeadStatusValue, number>
  >;

  return {
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
    scope,
    status,
    q,
    metrics: {
      newCount: byStatus.NEW ?? 0,
      inProgress: byStatus.IN_PROGRESS ?? 0,
      proposalSent: byStatus.PROPOSAL_SENT ?? 0,
      converted: byStatus.CONVERTED ?? 0,
      notifyFail,
    },
    leads: rows,
  };
}

export async function getContactLeadDetail(id: string) {
  return getPrisma().contactLead.findUnique({
    where: { id },
    include: {
      notifications: { orderBy: { kind: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
}

export async function updateContactLeadStatus(input: {
  leadId: string;
  status: ContactLeadStatusValue;
  actorUserId: string;
  lostReason?: string | null;
}) {
  const prisma = getPrisma();
  const current = await prisma.contactLead.findUnique({ where: { id: input.leadId } });
  if (!current) return { ok: false as const, reason: "missing" as const };
  if (current.status === input.status) return { ok: true as const, unchanged: true as const };

  await prisma.$transaction([
    prisma.contactLead.update({
      where: { id: input.leadId },
      data: {
        status: input.status,
        lostReason: input.status === "LOST" ? input.lostReason?.slice(0, 500) ?? null : null,
      },
    }),
    prisma.contactLeadActivity.create({
      data: {
        leadId: input.leadId,
        actorUserId: input.actorUserId,
        kind: "STATUS_CHANGE",
        body: `Status atualizado para ${input.status}.`,
        fromStatus: current.status,
        toStatus: input.status,
      },
    }),
  ]);

  return { ok: true as const, unchanged: false as const };
}

export async function addContactLeadNote(input: {
  leadId: string;
  actorUserId: string;
  body: string;
  nextContactAt?: Date | null;
  proposalCents?: number | null;
}) {
  const body = input.body.trim().slice(0, 4000);
  if (body.length < 2) return { ok: false as const, reason: "invalid" as const };
  const prisma = getPrisma();
  const current = await prisma.contactLead.findUnique({ where: { id: input.leadId }, select: { id: true } });
  if (!current) return { ok: false as const, reason: "missing" as const };

  await prisma.$transaction([
    prisma.contactLead.update({
      where: { id: input.leadId },
      data: {
        ...(input.nextContactAt !== undefined ? { nextContactAt: input.nextContactAt } : {}),
        ...(input.proposalCents !== undefined ? { proposalCents: input.proposalCents } : {}),
      },
    }),
    prisma.contactLeadActivity.create({
      data: {
        leadId: input.leadId,
        actorUserId: input.actorUserId,
        kind: "NOTE",
        body,
      },
    }),
  ]);

  return { ok: true as const };
}

export async function retryContactLeadNotification(input: {
  leadId: string;
  kind: "ADMIN" | "CONFIRMATION";
  actorUserId: string;
}) {
  const prisma = getPrisma();
  const lead = await prisma.contactLead.findUnique({ where: { id: input.leadId } });
  if (!lead) return { ok: false as const, reason: "missing" as const };

  const row = await prisma.contactLeadNotification.findUnique({
    where: { leadId_kind: { leadId: input.leadId, kind: input.kind } },
  });
  if (!row) return { ok: false as const, reason: "missing" as const };
  if (row.status === "ACCEPTED") return { ok: false as const, reason: "already_accepted" as const };
  if (row.status === "UNKNOWN") return { ok: false as const, reason: "unknown_blocked" as const };
  if (row.status !== "FAILED") return { ok: false as const, reason: "not_retryable" as const };

  const prepared: PreparedLead = {
    name: lead.name,
    company: lead.company,
    whatsapp: lead.whatsapp,
    digits: lead.whatsappDigits,
    email: lead.email,
    interest: lead.objectiveLabel,
    attribution: (lead.attribution as PreparedLead["attribution"]) ?? {},
  };

  const result = await processContactLeadNotifications(input.leadId, prepared, {
    adminRetry: true,
    onlyKind: input.kind,
  });

  await prisma.contactLeadActivity.create({
    data: {
      leadId: input.leadId,
      actorUserId: input.actorUserId,
      kind: "NOTIFY_RETRY",
      body: `Retentativa administrativa de ${input.kind} (somente FAILED).`,
    },
  });

  return { ok: true as const, result };
}

export async function setContactLeadTestFlag(input: {
  leadId: string;
  isTest: boolean;
  actorUserId: string;
}) {
  const prisma = getPrisma();
  const current = await prisma.contactLead.findUnique({ where: { id: input.leadId } });
  if (!current) return { ok: false as const, reason: "missing" as const };
  if (current.isTest === input.isTest) return { ok: true as const, unchanged: true as const };

  await prisma.$transaction([
    prisma.contactLead.update({
      where: { id: input.leadId },
      data: { isTest: input.isTest },
    }),
    prisma.contactLeadActivity.create({
      data: {
        leadId: input.leadId,
        actorUserId: input.actorUserId,
        kind: "TEST_FLAG",
        body: input.isTest ? "Marcado como contato de teste." : "Removido da classificação de teste.",
      },
    }),
  ]);

  return { ok: true as const, unchanged: false as const };
}

export async function countNewContactLeads(): Promise<number> {
  return getPrisma().contactLead.count({ where: { status: "NEW", isTest: false } });
}
