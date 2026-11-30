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
