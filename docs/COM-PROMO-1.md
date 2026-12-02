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

## Homologação (commerce_qa)

- Runtime: `http://localhost:3010` · Postgres `commerce_qa` @ `127.0.0.1:55434`
- Seed ilustrativo: `npx tsx scripts/seed-com-promo-1-homolog.ts` (99,90 / 29,90 / ativa)
- Evidências: `docs/evidence/com-promo-1/`
- Branch: `feature/com-promo-1-promotional-pricing` · BASE `0583b7b` · HEAD do commit de entrega

## Publicação

1. Aceite do draft PR.
2. Merge autorizado.
3. Migration deploy em Production (aditiva).
4. Admin configura 99,90 / 29,90 / ativa — **não** via seed automatizado.
