import {
  coursePriceOfferAuditSummary,
  type CoursePriceOfferAuditSnapshot,
} from "@/lib/admin/commerce-audit";
import { CONFLICT_MESSAGE, parseExpectedUpdatedAt, type PricingResult } from "@/lib/admin/pricing-core";
import type { PricingActor } from "@/lib/admin/pricing-write";
import { isAdminRole } from "@/lib/auth/policy";
import {
  courseOfferPresentation,
  effectiveCoursePriceCents,
  validateCourseOfferWrite,
} from "@/lib/commerce/course-price";
import { formatCentsToBrl, parseBrlToCents } from "@/lib/commerce/money";
import { getPrisma } from "@/lib/db/prisma";

export const UNCHANGED_OFFER_MESSAGE = "Oferta do curso já está atualizada.";

export type UpdateCourseOfferInput = {
  courseId: string;
  normalAmountBrl: string;
  promotionalAmountBrl: string;
  promotionEnabled: boolean;
  expectedUpdatedAt: string;
  confirmAvailable: boolean;
};

export type CourseOfferWriteRecord = {
  id: string;
  commerceStatus: "NOT_FOR_SALE" | "AVAILABLE";
  bundlePriceCents: number | null;
  promotionalPriceCents: number | null;
  promotionEnabled: boolean;
  updatedAt: Date;
};

function timestampsMatch(actual: Date, expected: Date): boolean {
  return actual.getTime() === expected.getTime();
}

function snapshotOf(row: {
  bundlePriceCents: number | null;
  promotionalPriceCents: number | null;
  promotionEnabled: boolean;
}): CoursePriceOfferAuditSnapshot {
  return {
    normalCents: row.bundlePriceCents,
    promotionalCents: row.promotionalPriceCents,
    promotionEnabled: row.promotionEnabled,
    effectiveCents: effectiveCoursePriceCents(row),
  };
}

function parseOptionalPromoBrl(raw: string): { ok: true; cents: number | null } | { ok: false; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, cents: null };
  const parsed = parseBrlToCents(trimmed);
  if (!parsed.ok) return parsed;
  return { ok: true, cents: parsed.cents };
}

export async function updateCourseOffer(actor: PricingActor, input: UpdateCourseOfferInput): Promise<PricingResult> {
  if (!actor.userId || !isAdminRole(actor.role)) {
    return { ok: false, message: "Sem acesso." };
  }

  const expected = parseExpectedUpdatedAt(input.expectedUpdatedAt);
  if (!expected.ok) return expected;

  const normal = parseBrlToCents(input.normalAmountBrl);
  if (!normal.ok) return normal;
  const promo = parseOptionalPromoBrl(input.promotionalAmountBrl);
  if (!promo.ok) return promo;

  const gate = validateCourseOfferWrite({
    normalCents: normal.cents,
    promotionalCents: promo.cents,
    promotionEnabled: input.promotionEnabled,
  });
  if (!gate.ok) return gate;

  const prisma = getPrisma();
  const current = await prisma.course.findUnique({
    where: { id: input.courseId },
    select: {
      id: true,
      commerceStatus: true,
      bundlePriceCents: true,
      promotionalPriceCents: true,
      promotionEnabled: true,
      updatedAt: true,
    },
  });
  if (!current) return { ok: false, message: "Curso não encontrado." };
  if (!timestampsMatch(current.updatedAt, expected.date)) {
    return { ok: false, message: CONFLICT_MESSAGE };
  }

  const before = snapshotOf(current);
  const after = snapshotOf({
    bundlePriceCents: normal.cents,
    promotionalPriceCents: promo.cents,
    promotionEnabled: input.promotionEnabled,
  });

  const unchanged =
    before.normalCents === after.normalCents &&
    before.promotionalCents === after.promotionalCents &&
    before.promotionEnabled === after.promotionEnabled;
  if (unchanged) {
    return { ok: true, message: UNCHANGED_OFFER_MESSAGE };
  }

  const effectiveChanged = before.effectiveCents !== after.effectiveCents;
  if (current.commerceStatus === "AVAILABLE" && effectiveChanged && !input.confirmAvailable) {
    return {
      ok: false,
      message:
        "Confirme a alteração: o curso está AVAILABLE. Novas cotações usarão o preço efetivo atualizado; pedidos já criados permanecem com o snapshot anterior.",
    };
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.course.updateMany({
      where: {
        id: current.id,
        updatedAt: expected.date,
        commerceStatus: current.commerceStatus,
      },
      data: {
        bundlePriceCents: normal.cents,
        promotionalPriceCents: promo.cents,
        promotionEnabled: input.promotionEnabled,
        updatedById: actor.userId,
      },
    });
    if (updated.count !== 1) {
      return { ok: false as const, message: CONFLICT_MESSAGE };
    }

    // Harness de teste: força falha de auditoria e rollback da alteração de oferta.
    if (process.env.COM_PROMO_FORCE_AUDIT_FAIL === "1") {
      throw new Error("audit_write_failed");
    }
    await tx.adminAuditLog.create({
      data: {
        actorUserId: actor.userId,
        action: "course_price_offer_set",
        targetType: "course",
        targetId: current.id,
        summary: coursePriceOfferAuditSummary({ before, after }),
      },
    });

    const presentation = courseOfferPresentation({
      bundlePriceCents: normal.cents,
      promotionalPriceCents: promo.cents,
      promotionEnabled: input.promotionEnabled,
    });
    return {
      ok: true as const,
      message: presentation.promotionActive
        ? `Oferta atualizada. Preço efetivo: ${formatCentsToBrl(presentation.effectiveCents)} (promoção ativa).`
        : `Oferta atualizada. Preço efetivo: ${formatCentsToBrl(presentation.effectiveCents)}.`,
    };
  });

  return result;
}

export async function listCoursePriceOfferAudit(courseId: string, limit = 30) {
  const rows = await getPrisma().adminAuditLog.findMany({
    where: { action: "course_price_offer_set", targetType: "course", targetId: courseId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  const actorIds = [...new Set(rows.map((row) => row.actorUserId))];
  const actors = actorIds.length
    ? await getPrisma().user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const byId = new Map(actors.map((actor) => [actor.id, actor]));
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    summary: row.summary,
    actorName: byId.get(row.actorUserId)?.name ?? null,
    actorEmailMasked: maskEmail(byId.get(row.actorUserId)?.email ?? null),
  }));
}

function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, Math.min(2, local.length))}***@${domain}`;
}
