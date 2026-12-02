import { percentOff, savingsCents } from "@/lib/commerce/money";

/** Campos de oferta de curso usados para preço efetivo (COM-PROMO-1). */
export type CourseOfferPriceInput = {
  bundlePriceCents: number | null;
  promotionalPriceCents?: number | null;
  promotionEnabled?: boolean | null;
};

export type CourseOfferPresentation = {
  normalCents: number | null;
  promotionalCents: number | null;
  promotionEnabled: boolean;
  /** Promoção ativa e válida no servidor. */
  promotionActive: boolean;
  /** Preço cobrado em novas cotações (promo se ativa; senão normal). */
  effectiveCents: number | null;
  percentOff: number | null;
  savingsCents: number;
};

function isPositiveCents(value: number | null | undefined): value is number {
  return value != null && Number.isSafeInteger(value) && value > 0;
}

/** Promo cadastrada é válida em relação ao preço normal (sem exigir ativação). */
export function isValidCoursePromotion(
  normalCents: number | null | undefined,
  promotionalCents: number | null | undefined,
): boolean {
  return isPositiveCents(normalCents) && isPositiveCents(promotionalCents) && promotionalCents < normalCents;
}

/**
 * Fonte única do preço efetivo do curso completo.
 * Só aplica promoção quando habilitada e o par normal/promo é válido.
 */
export function effectiveCoursePriceCents(input: CourseOfferPriceInput): number | null {
  const normal = input.bundlePriceCents;
  if (!isPositiveCents(normal)) return normal ?? null;
  if (
    input.promotionEnabled === true &&
    isValidCoursePromotion(normal, input.promotionalPriceCents ?? null)
  ) {
    return input.promotionalPriceCents as number;
  }
  return normal;
}

export function courseOfferPresentation(input: CourseOfferPriceInput): CourseOfferPresentation {
  const normalCents = isPositiveCents(input.bundlePriceCents) ? input.bundlePriceCents : input.bundlePriceCents ?? null;
  const promotionalCents = input.promotionalPriceCents ?? null;
  const promotionEnabled = input.promotionEnabled === true;
  const promotionActive =
    promotionEnabled && isValidCoursePromotion(input.bundlePriceCents, promotionalCents);
  const effectiveCents = effectiveCoursePriceCents(input);
  return {
    normalCents,
    promotionalCents,
    promotionEnabled,
    promotionActive,
    effectiveCents,
    percentOff:
      promotionActive && isPositiveCents(normalCents) && isPositiveCents(effectiveCents)
        ? percentOff(normalCents, effectiveCents)
        : null,
    savingsCents:
      promotionActive && isPositiveCents(normalCents) && isPositiveCents(effectiveCents)
        ? savingsCents(normalCents, effectiveCents)
        : 0,
  };
}

export type CourseOfferValidation =
  | { ok: true }
  | { ok: false; message: string };

/** Valida oferta de curso antes de gravar (admin). */
export function validateCourseOfferWrite(input: {
  normalCents: number;
  promotionalCents: number | null;
  promotionEnabled: boolean;
}): CourseOfferValidation {
  if (!Number.isSafeInteger(input.normalCents) || input.normalCents <= 0) {
    return { ok: false, message: "O preço normal do curso precisa ser maior que zero." };
  }
  if (input.promotionalCents != null) {
    if (!Number.isSafeInteger(input.promotionalCents) || input.promotionalCents <= 0) {
      return { ok: false, message: "O preço promocional precisa ser maior que zero." };
    }
    if (input.promotionalCents >= input.normalCents) {
      return { ok: false, message: "O preço promocional precisa ser menor que o preço normal." };
    }
  }
  if (input.promotionEnabled) {
    if (input.promotionalCents == null) {
      return { ok: false, message: "Informe um preço promocional antes de ativar a promoção." };
    }
    if (!isValidCoursePromotion(input.normalCents, input.promotionalCents)) {
      return { ok: false, message: "Não é possível ativar uma promoção inválida." };
    }
  }
  return { ok: true };
}
