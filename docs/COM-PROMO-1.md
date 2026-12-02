# COM-PROMO-1 — Preços normais e promocionais de curso

## Modelagem

- `course.bundlePriceCents` — preço normal (lista).
- `course.promotionalPriceCents` — preço promocional opcional.
- `course.promotionEnabled` — ativa a promoção (`false` por padrão).
- `order_item.promotionActive` — snapshot imutável no pedido (null = legado/desconhecido).

Migrations aditivas (lista exclusiva e ordenada):

1. `20261202010000_com_promo_1_course_promotional_pricing`
2. `20261202020000_com_promo_1_1_order_item_promotion_snapshot`

## Preço efetivo

Fonte única: `effectiveCoursePriceCents` / `courseOfferPresentation` em `src/lib/commerce/course-price.ts`.

Promoção só vale se habilitada, com promo positivo e **estritamente menor** que o normal.

Alteração de oferta de curso: somente `updateCourseOffer` (CAS + auditoria). `updateProductPriceWithDb` **recusa** `target=course`.

## Admin

`/admin/precos/[courseId]` — oferta do curso (normal + promo + ativação) salva atomicamente com CAS (`updatedAt`) e `admin_audit_log` (`course_price_offer_set`).

Recuperação atômica (sem UI dedicada nesta entrega): `recoverCourseOfferToApprovedEffective` / `recoverCourseOfferAction` — numa única gravação, normal ← efetivo aprovado, promo `null`, promoção desativada.

## Público

Home, catálogo `/cursos`, landing, painel de compra, serviços, carrinho e JSON-LD usam o preço efetivo; promoção ativa mostra normal riscado + destaque.

## Escopo

Somente cursos. Aulas/módulos sem promoção nesta sprint. Oferta única de Tráfego Pago preservada.

## Homologação (commerce_qa do proprietário)

- Runtime: `http://localhost:3010` · Postgres `commerce_qa` @ `127.0.0.1:55434`
- Seed ilustrativo: `npx tsx scripts/seed-com-promo-1-homolog.ts` (99,90 / 29,90 / ativa)
- Evidências: `docs/evidence/com-promo-1/`
- Branch: `feature/com-promo-1-promotional-pricing`
- PR #36 permanece **draft** até aceite explícito.

## Distinção de checkout (sem cobrança real)

Dois cenários distintos na homologação:

| Cenário | Oferta | Crédito elegível | Valor final | Evidência |
|---|---|---|---|---|
| Crédito sobre preço normal | Normal R$ 99,90 (promo off ou não aplicável ao cálculo do crédito neste fluxo) | R$ 29,90 | **R$ 70,00** | `desktop-checkout-credit.png` |
| Upgrade promocional + crédito elegível | Promo R$ 29,90 ativa | R$ 29,90 | **R$ 0,00** | checkout promocional + crédito (sem cobrança) |

Não confundir o comprovante de R$ 70,00 (normal 99,90 − crédito 29,90) com o upgrade promocional a R$ 29,90 com crédito elegível de R$ 29,90 (final zero).

## Plano de publicação (COM-PROMO-1.2)

A migration aditiva deve existir no schema **antes** do código que depende das novas colunas.

O guard `scripts/run-production-migrate.ts` exige **igualdade exata** entre a lista autorizada e as pendências do banco (mesmos nomes, mesma ordem, mesmo comprimento). `prisma migrate deploy` aplica todas as pendentes — por isso a autorização é da lista completa, não FIFO unitário com `pending[0]`.

Ordem autorizada (futura — **não** executar nesta entrega):

1. Aceite do draft PR #36.
2. **Deploy das duas migrations em Production numa única autorização de lista**:

```powershell
$env:PRODUCTION_MIGRATE_LOCAL_OPERATOR="1"
$env:PRODUCTION_MIGRATE_CONFIRM="production"
$env:PRODUCTION_MIGRATE_NAMES="20261202010000_com_promo_1_course_promotional_pricing,20261202020000_com_promo_1_1_order_item_promotion_snapshot"
$env:PRODUCTION_MIGRATE_HOST="<host-fisico-production>"
# POSTGRES_URL aponta para Production (operador local; nunca no runtime Vercel)

npx tsx scripts/run-production-migrate.ts --migrations 20261202010000_com_promo_1_course_promotional_pricing,20261202020000_com_promo_1_1_order_item_promotion_snapshot --check

npx tsx scripts/run-production-migrate.ts --migrations 20261202010000_com_promo_1_course_promotional_pricing,20261202020000_com_promo_1_1_order_item_promotion_snapshot
```

3. Validar postflight: ambas concluídas em `_prisma_migrations`; zero pendências; colunas presentes; todos os cursos com `promotionEnabled=false`; `bundlePriceCents` inalterados; preço efetivo = normal; `order_item.promotionActive` null nos legados.
4. Merge / deploy do código que lê e escreve os campos promocionais.
5. Smoke: Pricing Desk, cotação, checkout sem promoção ativa.
6. Admin configura 99,90 / 29,90 / ativa — **não** via seed automatizado.

Compatibilidade: versão atual em Production ignora colunas novas se a migration já estiver aplicada (campos opcionais / default false). Código antigo após migration **não** ativa promoção sozinho.

Proteções preservadas: identidade do banco, host autorizado, operador local, confirmação explícita, `DATABASE_ENV=production`, bloqueio em runtime Vercel, ausência de migrations falhadas/em andamento, `--check` sem escrita, compatibilidade com release unitária (`--migration` + `PRODUCTION_MIGRATE_NAME`).

### Ensaio obrigatório 22 → 24

```powershell
npx tsx scripts/rehearse-com-promo-1-2-migrate.ts
```

Postgres temporário `127.0.0.1:55436` (container `lp-com-promo-migrate-rehearsal-pg17`). Não usa Production nem `commerce_qa`. Evidência: `docs/evidence/com-promo-1/rehearsal-22-to-24.json`.

Cenários: recusa só-primeira / lista incorreta / inesperada / ordem errada; `--check` sem escrita; deploy autorizado 22→24; preços preservados; promo off; snapshots null; compat app antiga.

## Plano de rollback comercial

Se for preciso reverter o **código** após promoção ativa em Production:

1. **Antes** do rollback de app, preservar o preço efetivo aprovado numa **única** operação atômica:
   - `recoverCourseOfferToApprovedEffective` (ex.: normal 9990 / promo 2990 / ativa → normal **2990** / promo **null** / desativada).
   - Não fazer “desmarcar promoção” e “alterar normal” em duas gravações — isso exporia temporariamente o preço maior.
2. Confirmar que novas cotações/checkouts usam o preço desejado.
3. Rollback do deploy da app.
4. **Não** reverter as migrations aditivas se já houver linhas/auditoria dependentes — colunas null/false são inofensivas.
5. Pedidos já criados preservam snapshots (`listPriceCents`, `finalPriceCents`, `promotionActive`). Reuso/race de `checkoutKey` também lê o snapshot do pedido, não a cotação atual.

### Contingência se o Admin estiver indisponível

Objetivo: **impedir novas aquisições** com preço incorreto **antes** do rollback de oferta — sem presumir acesso ao painel.

```powershell
$env:CONTINGENCY_WITHDRAW_CONFIRM="withdraw-sale"
$env:CONTINGENCY_COURSE_ID="<cuid-do-curso>"
$env:CONTINGENCY_ACTOR_USER_ID="<id-admin>"
$env:CONTINGENCY_REASON="Admin indisponível; bloquear aquisições até recover atômico"
# Se DATABASE_ENV=production: também CONTINGENCY_PRODUCTION_CONFIRM=production
npx tsx scripts/contingency-withdraw-course-sale.ts
```

Efeito: `commerceStatus=NOT_FOR_SALE` + auditoria `course_sale_withdraw_contingency`. Oferta (normal/promo/flag) **preservada**. Pedidos anteriores intactos. Quando o Admin voltar: executar `recoverCourseOfferToApprovedEffective` e só então reativar a venda.

SQL verificável equivalente (último recurso, mesma semântica):

```sql
BEGIN;
UPDATE course
SET "commerceStatus" = 'NOT_FOR_SALE', "updatedAt" = NOW()
WHERE id = '<cuid>' AND "commerceStatus" = 'AVAILABLE';
-- registrar admin_audit_log.course_sale_withdraw_contingency no mesmo fluxo operacional
COMMIT;
```

## Database-live

Suíte completa deve rodar em Postgres 17 **temporário exclusivo** (não o volume `commerce_qa` de homologação do proprietário). Filtro CI `commerce-isolated` inclui `com-promo-1.database.test.ts` (oferta, snapshot, CAS, recover atômico, contingência).
