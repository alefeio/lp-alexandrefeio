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
  legacyFreshChargeBlocked:
    "A oferta avulsa deste curso foi encerrada. Não iniciamos uma nova cobrança neste pedido. Se já existir uma cobrança no provedor, ela continua podendo ser reconciliada; para adquirir o conteúdo, use a formação completa.",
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
  legacyPendingNoRecoverableCharge:
    "Pedido avulso PENDING sem cobrança recuperável: não cria cobrança nova; não bloqueia checkout do COURSE completo por sobreposição; pedido histórico permanece até abandono explícito ou reconciliação.",
} as const;

export type OrderItemCourseRef = {
  productType: string;
  lessonId?: string | null;
  moduleId?: string | null;
  courseId?: string | null;
};

/** Pedido contém LESSON/MODULE (não COURSE) de um curso do piloto de oferta única. */
export function isCourseOnlyIndividualProductType(productType: string): boolean {
  return productType === "LESSON" || productType === "MODULE";
}

/**
 * True quando o pedido tem item avulso (LESSON/MODULE) de um curso do piloto.
 * `courseSlugForItem` deve resolver o slug do curso de cada item individual.
 */
export function isRetiredCourseOnlyIndividualOrder(
  items: ReadonlyArray<OrderItemCourseRef & { courseSlug?: string | null }>,
): boolean {
  return items.some((item) => {
    if (!isCourseOnlyIndividualProductType(item.productType)) return false;
    const slug = item.courseSlug;
    return Boolean(slug && isCourseOnlyEducationalOffer(slug));
  });
}

export function courseHrefForSlug(courseSlug: string): string {
  return `/cursos/${courseSlug}`;
}

export function pilotCourseHref(): string {
  return courseHrefForSlug(TRAFFIC_COURSE_SLUG);
}
