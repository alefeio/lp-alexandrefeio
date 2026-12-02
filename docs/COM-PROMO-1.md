# COM-PROMO-1 — Preços normais e promocionais de curso

## Modelagem

- `course.bundlePriceCents` — preço normal (lista).
- `course.promotionalPriceCents` — preço promocional opcional.
- `course.promotionEnabled` — ativa a promoção (`false` por padrão).

Migration aditiva: `20261202010000_com_promo_1_course_promotional_pricing`.

## Preço efetivo

Fonte única: `effectiveCoursePriceCents` / `courseOfferPresentation` em `src/lib/commerce/course-price.ts`.

Promoção só vale se habilitada, com promo positivo e **estritamente menor** que o normal.

## Admin

`/admin/precos/[courseId]` — oferta do curso (normal + promo + ativação) salva atomicamente com CAS (`updatedAt`) e `admin_audit_log` (`course_price_offer_set`).

## Público

Landing, painel de compra, serviços e JSON-LD usam o preço efetivo; promoção ativa mostra normal riscado + destaque.

## Escopo

Somente cursos. Aulas/módulos sem promoção nesta sprint. Oferta única de Tráfego Pago preservada.
