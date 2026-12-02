import { getPrisma } from "@/lib/db/prisma";

export type AdminAuditAction =
  | "test_account_set"
  | "test_account_clear"
  | "payment_inspect"
  | "payment_reconcile"
  | "course_price_offer_set"
  | "course_sale_withdraw_contingency";

export type AdminAuditTargetType = "user" | "payment" | "order" | "course";

export async function writeAdminAuditLog(input: {
  actorUserId: string;
  action: AdminAuditAction;
  targetType: AdminAuditTargetType;
  targetId: string;
  summary: string;
}) {
  await getPrisma().adminAuditLog.create({
    data: {
      actorUserId: input.actorUserId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      summary: input.summary.slice(0, 500),
    },
  });
}

export type CoursePriceOfferAuditSnapshot = {
  normalCents: number | null;
  promotionalCents: number | null;
  promotionEnabled: boolean;
  effectiveCents: number | null;
};

/** Resumo compacto para admin_audit_log (máx. 500). */
export function coursePriceOfferAuditSummary(input: {
  before: CoursePriceOfferAuditSnapshot;
  after: CoursePriceOfferAuditSnapshot;
}): string {
  const payload = {
    kind: "course_offer",
    normal: [input.before.normalCents, input.after.normalCents],
    promo: [input.before.promotionalCents, input.after.promotionalCents],
    enabled: [input.before.promotionEnabled, input.after.promotionEnabled],
    effective: [input.before.effectiveCents, input.after.effectiveCents],
  };
  const json = JSON.stringify(payload);
  const prefix = "Oferta do curso atualizada. ";
  return `${prefix}${json}`.slice(0, 500);
}
