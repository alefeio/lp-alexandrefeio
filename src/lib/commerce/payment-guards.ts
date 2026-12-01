import type { InternalPaymentStatus, ProviderPaymentView } from "@/lib/commerce/reconcile";
import { PROVIDER_STATUS_DISPATCHED, PROVIDER_STATUS_UNKNOWN } from "@/lib/commerce/provider";

export const OPEN_PAYMENT_STATUSES: InternalPaymentStatus[] = ["PENDING", "IN_PROCESS"];

export const METHOD_MISMATCH_PREFIX = "method_mismatch:";

/** Método financeiro a partir do tipo do provedor (Orders API). */
export function providerMethodFromTypeId(paymentTypeId: string): "PIX" | "CREDIT_CARD" | null {
  if (paymentTypeId === "bank_transfer" || paymentTypeId === "pix") return "PIX";
  if (paymentTypeId === "credit_card") return "CREDIT_CARD";
  return null;
}

/** Divergência financeira de método já registrada — não é NEEDS_REVIEW genérico. */
export function hasRecordedMethodMismatch(providerStatusDetail: string | null | undefined): boolean {
  const detail = (providerStatusDetail ?? "").toLowerCase();
  return detail.includes("method_mismatch") || detail.includes("método divergente");
}

export function methodMismatchDetail(remoteMethod: string | null): string {
  return `${METHOD_MISMATCH_PREFIX}${remoteMethod ?? "unknown"}`.slice(0, 80);
}

export type ProviderBindingResult = {
  ok: boolean;
  /** Identidade financeira (ID remoto, external_reference, moeda, valores) válida. Sempre obrigatória — inclusive em reembolso/chargeback. */
  identityOk: boolean;
  blockGrant: boolean;
  recordMethodMismatch: boolean;
  reason: string;
  preservedMethod: "PIX" | "CREDIT_CARD" | null;
};

/**
 * Decisão compartilhada (webhook + admin) sobre vínculo remoto e método.
 * Não concede entitlement enquanto houver divergência financeira impeditiva.
 * Falhas de identidade nunca são “ok”; divergência de método é separada.
 */
export function evaluateProviderBinding(input: {
  localProviderPaymentId: string | null;
  localMethod: "PIX" | "CREDIT_CARD" | null;
  localStatusDetail: string | null;
  orderId: string;
  orderStatus: string;
  orderTotalCents: number;
  paymentAmountCents: number;
  paymentStatus: InternalPaymentStatus;
  view: ProviderPaymentView;
}): ProviderBindingResult {
  const remoteMethod = providerMethodFromTypeId(input.view.paymentTypeId);
  const preservedMethod = input.localMethod ?? remoteMethod;

  if (input.localProviderPaymentId && input.localProviderPaymentId !== input.view.id) {
    return {
      ok: false,
      identityOk: false,
      blockGrant: true,
      recordMethodMismatch: false,
      reason: "Identificador remoto diverge do vínculo existente.",
      preservedMethod: input.localMethod,
    };
  }

  if (
    !input.view.externalReference ||
    input.view.externalReference !== input.orderId ||
    input.view.currency !== "BRL"
  ) {
    return {
      ok: false,
      identityOk: false,
      blockGrant: true,
      recordMethodMismatch: false,
      reason: "Referência ou moeda remota inválida.",
      preservedMethod,
    };
  }

  if (
    input.view.amountCents !== input.paymentAmountCents ||
    input.view.amountCents !== input.orderTotalCents
  ) {
    return {
      ok: false,
      identityOk: false,
      blockGrant: true,
      recordMethodMismatch: false,
      reason: "Valor remoto diverge da tentativa ou do pedido.",
      preservedMethod,
    };
  }

  if (hasRecordedMethodMismatch(input.localStatusDetail)) {
    return {
      ok: false,
      identityOk: true,
      blockGrant: true,
      recordMethodMismatch: true,
      reason: "Divergência de método previamente registrada.",
      preservedMethod: input.localMethod,
    };
  }

  if (input.localMethod && remoteMethod && input.localMethod !== remoteMethod) {
    return {
      ok: false,
      identityOk: true,
      blockGrant: true,
      recordMethodMismatch: true,
      reason: `Método divergente (local ${input.localMethod} ≠ remoto ${remoteMethod}).`,
      preservedMethod: input.localMethod,
    };
  }

  if (input.localMethod && !remoteMethod) {
    return {
      ok: false,
      identityOk: true,
      blockGrant: true,
      recordMethodMismatch: true,
      reason: "Método remoto não reconhecido.",
      preservedMethod: input.localMethod,
    };
  }

  return {
    ok: true,
    identityOk: true,
    blockGrant: false,
    recordMethodMismatch: false,
    reason: "ok",
    preservedMethod,
  };
}

const LOCKED_SUCCESS: ReadonlySet<InternalPaymentStatus> = new Set([
  "APPROVED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
  "CHARGED_BACK",
]);

/** Statuses que nunca podem regredir para PENDING/REJECTED via timeout ou HTTP tardio. */
export function isLockedPaymentStatus(status: InternalPaymentStatus): boolean {
  return LOCKED_SUCCESS.has(status);
}

/**
 * Impede regressão financeira: APPROVED só evolui para estorno/chargeback.
 * REJECTED/CANCELLED podem ser sobrescritos apenas por APPROVED (webhook tardio de sucesso
 * após falso negativo) — mas não por PENDING.
 */
export function mayOverwritePaymentStatus(current: InternalPaymentStatus, next: InternalPaymentStatus): boolean {
  if (current === next) return true;
  if (current === "APPROVED") {
    return next === "REFUNDED" || next === "PARTIALLY_REFUNDED" || next === "CHARGED_BACK";
  }
  if (current === "REFUNDED" || current === "PARTIALLY_REFUNDED" || current === "CHARGED_BACK") {
    return false;
  }
  return true;
}

export function shouldIgnoreStaleProviderStatus(
  currentPayment: InternalPaymentStatus,
  providerStatus: string,
): boolean {
  if (!isLockedPaymentStatus(currentPayment)) return false;
  if (currentPayment !== "APPROVED") return true;
  return (
    providerStatus === "pending" ||
    providerStatus === "in_process" ||
    providerStatus === "authorized" ||
    providerStatus === "rejected" ||
    providerStatus === "cancelled"
  );
}

export type PaymentRowLike = {
  id: string;
  status: InternalPaymentStatus;
  providerStatus: string | null;
  providerStatusDetail: string | null;
};

/** Aplica marcador de incerteza só se o pagamento ainda estiver aberto. */
export function planUnknownOutcomeUpdate(row: PaymentRowLike, fingerprintDetail: string): {
  apply: boolean;
  data: { providerStatus: string; providerStatusDetail: string };
} {
  if (!OPEN_PAYMENT_STATUSES.includes(row.status)) {
    return { apply: false, data: { providerStatus: PROVIDER_STATUS_UNKNOWN, providerStatusDetail: fingerprintDetail } };
  }
  return {
    apply: true,
    data: {
      providerStatus: PROVIDER_STATUS_UNKNOWN,
      providerStatusDetail: fingerprintDetail,
    },
  };
}

export function planRejectedIfOpen(row: PaymentRowLike, fingerprintDetail: string): {
  apply: boolean;
  data: { status: "REJECTED"; providerStatus: string; providerStatusDetail: string };
} {
  if (!OPEN_PAYMENT_STATUSES.includes(row.status)) {
    return {
      apply: false,
      data: { status: "REJECTED", providerStatus: "request_failed", providerStatusDetail: fingerprintDetail },
    };
  }
  return {
    apply: true,
    data: {
      status: "REJECTED",
      providerStatus: "request_failed",
      providerStatusDetail: fingerprintDetail,
    },
  };
}

export function planDispatchMarker(row: PaymentRowLike, fingerprintDetail: string): {
  apply: boolean;
  data: { providerStatus: string; providerStatusDetail: string };
} {
  if (!OPEN_PAYMENT_STATUSES.includes(row.status)) {
    return { apply: false, data: { providerStatus: PROVIDER_STATUS_DISPATCHED, providerStatusDetail: fingerprintDetail } };
  }
  return {
    apply: true,
    data: {
      providerStatus: PROVIDER_STATUS_DISPATCHED,
      providerStatusDetail: fingerprintDetail,
    },
  };
}

export type DispatchClaimDecision =
  | { kind: "dispatch" }
  | { kind: "resume" }
  | { kind: "deny"; reason: "approved" | "uncertain" | "fingerprint_mismatch" | "card_uncertain" | "not_found" | "not_open" };

/**
 * Decide se esta tentativa pode chamar o provedor.
 * Virgem → claim de despacho. Já marcado → só Pix com o mesmo fingerprint (retomada).
 * Nunca sobrescreve fingerprint de outro despacho em voo.
 */
export function decideChargeDispatchClaim(input: {
  status: InternalPaymentStatus | string | null;
  providerStatus: string | null;
  providerStatusDetail: string | null;
  providerPaymentId: string | null;
  fingerprintDetail: string;
  method: "PIX" | "CREDIT_CARD";
}): DispatchClaimDecision {
  if (!input.status) return { kind: "deny", reason: "not_found" };
  if (input.status === "APPROVED") return { kind: "deny", reason: "approved" };
  if (input.status !== "PENDING" && input.status !== "IN_PROCESS") {
    return { kind: "deny", reason: "not_open" };
  }
  if (input.providerPaymentId) return { kind: "deny", reason: "uncertain" };

  const marked =
    input.providerStatus === PROVIDER_STATUS_DISPATCHED || input.providerStatus === PROVIDER_STATUS_UNKNOWN;
  if (marked) {
    if (input.method !== "PIX") return { kind: "deny", reason: "card_uncertain" };
    if (input.providerStatusDetail !== input.fingerprintDetail) {
      return { kind: "deny", reason: "fingerprint_mismatch" };
    }
    return { kind: "resume" };
  }

  return { kind: "dispatch" };
}

export function productKey(type: string, id: string): string {
  return `${type}:${id}`;
}

/** Detecta sobreposição de produtos entre um pedido incerto e um novo carrinho. */
export function cartOverlapsUncertainOrder(input: {
  cartKeys: string[];
  uncertainOrderKeys: string[];
}): boolean {
  const set = new Set(input.uncertainOrderKeys);
  return input.cartKeys.some((key) => set.has(key));
}

/** Sobreposição real por aulas incluídas (aula ↔ módulo ↔ curso). */
export function lessonSetsOverlap(left: readonly string[], right: readonly string[]): boolean {
  if (left.length === 0 || right.length === 0) return false;
  const set = new Set(left);
  return right.some((id) => set.has(id));
}

export function collectLessonIdsFromOrderItems(
  items: ReadonlyArray<{ lessonId?: string | null; lessons?: ReadonlyArray<{ lessonId: string }> }>,
): string[] {
  const ids = new Set<string>();
  for (const item of items) {
    if (item.lessons && item.lessons.length > 0) {
      for (const row of item.lessons) ids.add(row.lessonId);
      continue;
    }
    if (item.lessonId) ids.add(item.lessonId);
  }
  return [...ids];
}

export function isUncertainProviderStatus(providerStatus: string | null | undefined): boolean {
  return providerStatus === PROVIDER_STATUS_UNKNOWN || providerStatus === PROVIDER_STATUS_DISPATCHED;
}

export type AbandonedPaymentLike = {
  status: string;
  providerStatus: string | null;
  providerPaymentId: string | null;
};

/**
 * Cobrança recuperável / reconciliável: já tem id remoto ou status incerto
 * (despachado / outcome_unknown). Permite resume_idempotent / reuse_provider /
 * reconciliação — não é tentativa "fresh".
 */
export function hasRecoverableOpenCharge(
  payments: ReadonlyArray<AbandonedPaymentLike>,
): boolean {
  return payments.some(
    (payment) =>
      Boolean(payment.providerPaymentId) || isUncertainProviderStatus(payment.providerStatus),
  );
}

/**
 * Checkout abandonado = pedido ainda PENDING_PAYMENT sem despacho/incerteza
 * e sem pagamento do provedor. Nunca cancela charge_dispatched / outcome_unknown / provider id.
 */
export function canCancelAbandonedCheckout(input: {
  orderStatus: string;
  payments: ReadonlyArray<AbandonedPaymentLike>;
}): boolean {
  if (input.orderStatus !== "PENDING_PAYMENT") return false;
  for (const payment of input.payments) {
    if (payment.providerPaymentId) return false;
    if (isUncertainProviderStatus(payment.providerStatus)) return false;
    if (payment.status === "APPROVED" || payment.status === "REFUNDED" || payment.status === "PARTIALLY_REFUNDED" || payment.status === "CHARGED_BACK") {
      return false;
    }
    if (payment.status !== "PENDING" && payment.status !== "IN_PROCESS" && payment.status !== "CANCELLED" && payment.status !== "REJECTED") {
      return false;
    }
  }
  return true;
}
