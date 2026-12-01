import { TRAFFIC_COURSE_SLUG } from "@/lib/learning/course-experience";

/**
 * Oferta educacional única (piloto): cursos nesta lista só aceitam aquisição
 * de COURSE completo para novas compras. Aulas/módulos permanecem pedagógicos
 * e composable; entitlements históricos não são revogados.
 */
const COURSE_ONLY_OFFER_SLUGS = new Set<string>([TRAFFIC_COURSE_SLUG]);

export function isCourseOnlyEducationalOffer(courseSlug: string): boolean {
  return COURSE_ONLY_OFFER_SLUGS.has(courseSlug);
}

/** Novas aquisições LESSON/MODULE permitidas para este curso? */
export function individualAcquisitionAllowed(courseSlug: string): boolean {
  return !isCourseOnlyEducationalOffer(courseSlug);
}

export const courseOnlyOfferCopy = {
  blockedMessage: "Neste curso, a aquisição disponível é a formação completa.",
  lessonGateCta: "Conhecer o curso completo",
  lessonGateBody:
    "Aulas e módulos avulsos não estão à venda para novas compras. Você pode começar pelas aulas gratuitas ou adquirir a formação completa — compras anteriores continuam válidas.",
} as const;

/**
 * Tratamento de pedidos avulsos anteriores ao piloto (sem cancelamento automático).
 * A política nova não revoga direitos adquiridos nem apaga cobranças existentes.
 */
export const legacyIndividualOrderPolicy = {
  paid: "Compra já paga: entitlement preservado; crédito elegível em upgrade para COURSE.",
  pendingCharge: "Cobrança existente e pendente: permanece no provedor; não cancelar automaticamente.",
  unknownResult: "Resultado desconhecido: investigar no provedor/admin antes de qualquer ação manual.",
  refusedAttempt: "Tentativa recusada: sem entitlement; nova aquisição segue a oferta COURSE.",
  canceledOrder: "Pedido cancelado: sem entitlement; nova aquisição segue a oferta COURSE.",
  newAcquisition: "Nova aquisição: apenas COURSE completo do piloto; LESSON/MODULE bloqueados no quote.",
} as const;
