"use server";

import { saveCourseOffer, updateProductPrice } from "@/lib/admin/pricing";
import type { PricingTarget } from "@/lib/admin/pricing-core";
import { requireAdmin } from "@/lib/auth/session";

export async function updateProductPriceAction(form: FormData) {
  const session = await requireAdmin();
  if (!session) return { ok: false as const, message: "Sem acesso." };

  const target = String(form.get("target") ?? "") as PricingTarget;
  if (target !== "lesson" && target !== "module" && target !== "course") {
    return { ok: false as const, message: "Alvo de preço inválido." };
  }
  if (target === "course") {
    return {
      ok: false as const,
      message: "Use o formulário de oferta do curso (preço normal, promocional e ativação).",
    };
  }

  return updateProductPrice(
    { userId: session.user.id, role: session.user.role ?? "" },
    {
      target,
      id: String(form.get("id") ?? ""),
      amountBrl: String(form.get("amountBrl") ?? ""),
      expectedUpdatedAt: String(form.get("updatedAt") ?? ""),
      confirmAvailable: String(form.get("confirmAvailable") ?? "") === "1",
    },
  );
}

export async function updateCourseOfferAction(form: FormData) {
  const session = await requireAdmin();
  if (!session) return { ok: false as const, message: "Sem acesso." };

  return saveCourseOffer(
    { userId: session.user.id, role: session.user.role ?? "" },
    {
      courseId: String(form.get("courseId") ?? ""),
      normalAmountBrl: String(form.get("normalAmountBrl") ?? ""),
      promotionalAmountBrl: String(form.get("promotionalAmountBrl") ?? ""),
      promotionEnabled: String(form.get("promotionEnabled") ?? "") === "1",
      expectedUpdatedAt: String(form.get("updatedAt") ?? ""),
      confirmAvailable: String(form.get("confirmAvailable") ?? "") === "1",
    },
  );
}
