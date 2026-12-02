# COM-PROMO-1 — Preços normais e promocionais de curso

## Modelagem

- `course.bundlePriceCents` — preço normal (lista).
- `course.promotionalPriceCents` — preço promocional opcional.
- `course.promotionEnabled` — ativa a promoção (`false` por padrão).
- `order_item.promotionActive` — snapshot imutável no pedido (null = legado/desconhecido).

Migrations aditivas:

- `20261202010000_com_promo_1_course_promotional_pricing`
- `20261202020000_com_promo_1_1_order_item_promotion_snapshot`

## Preço efetivo

Fonte única: `effectiveCoursePriceCents` / `courseOfferPresentation` em `src/lib/commerce/course-price.ts`.

Promoção só vale se habilitada, com promo positivo e **estritamente menor** que o normal.

Alteração de oferta de curso: somente `updateCourseOffer` (CAS + auditoria). `updateProductPriceWithDb` **recusa** `target=course`.

## Admin

`/admin/precos/[courseId]` — oferta do curso (normal + promo + ativação) salva atomicamente com CAS (`updatedAt`) e `admin_audit_log` (`course_price_offer_set`).

## Público

Home, catálogo `/cursos`, landing, painel de compra, serviços, carrinho e JSON-LD usam o preço efetivo; promoção ativa mostra normal riscado + destaque.

## Escopo

Somente cursos. Aulas/módulos sem promoção nesta sprint. Oferta única de Tráfego Pago preservada.

## Homologação (commerce_qa do proprietário)

- Runtime: `http://localhost:3010` · Postgres `commerce_qa` @ `127.0.0.1:55434`
- Seed ilustrativo: `npx tsx scripts/seed-com-promo-1-homolog.ts` (99,90 / 29,90 / ativa)
- Evidências: `docs/evidence/com-promo-1/`
- Branch: `feature/com-promo-1-promotional-pricing`

## Plano de publicação (corrigido)

A migration aditiva deve existir no schema **antes** do código que depende das novas colunas.

Ordem autorizada (futura — **não** executar nesta entrega):

1. Aceite do draft PR #36.
2. **Deploy da migration** em Production (`promotionalPriceCents`, `promotionEnabled`, `order_item.promotionActive`) e validação (colunas presentes; todos os cursos com `promotionEnabled=false`; preços efetivos inalterados).
3. Merge / deploy do código que lê e escreve os campos promocionais.
4. Smoke: Pricing Desk, cotação, checkout sem promoção ativa.
5. Admin configura 99,90 / 29,90 / ativa — **não** via seed automatizado.

Compatibilidade: versão atual em Production ignora colunas novas se a migration já estiver aplicada (campos opcionais / default false). Código antigo após migration **não** ativa promoção sozinho.

## Plano de rollback

Se for preciso reverter o **código** após promoção ativa em Production:

1. **Antes** do rollback de app: Admin desativa a promoção (ou iguala efetivo ao desejado) para que a vitrine antiga (só `bundlePriceCents`) não cobrasse valor indevido.
2. Confirmar que novos checkouts usam o preço desejado.
3. Rollback do deploy da app.
4. **Não** reverter a migration aditiva se já houver linhas/auditoria dependentes — colunas null/false são inofensivas.
5. Pedidos já criados preservam snapshots (`listPriceCents`, `promotionActive`).

## Database-live

Suíte completa deve rodar em Postgres 17 **temporário exclusivo** (não o volume `commerce_qa` de homologação do proprietário). Filtro CI `commerce-isolated` inclui `com-promo-1.database.test.ts`.
