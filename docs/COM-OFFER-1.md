# COM-OFFER-1.2 — Fechamento técnico para release

Branch: `feature/com-offer-1-commercial-redesign`  
BASE: `8971c7ce5a98a84ea98870c345229c27e175df43`  
PR: [#35](https://github.com/alefeio/lp-alexandrefeio/pull/35) (draft)

## Decisões de arquitetura (preservadas + Gate A)

- Oferta única (piloto) apenas para `trafego-pago-na-pratica`.
- Política em `src/lib/commerce/offer-policy.ts` — não usa `NOT_FOR_SALE` nas aulas para esconder avulso.
- `quoteCart` bloqueia novas aquisições LESSON/MODULE do piloto; COURSE completo permanece.
- **1.2 Gate A:** `preparePaymentAttempt` bloqueia tentativa *fresh* (`create_new` / `continue_same`) em pedidos avulsos legados do piloto sem cobrança recuperável (`offer_retired_individual`).
- Cobrança recuperável (`providerPaymentId` ou `outcome_unknown` / `charge_dispatched`) continua com `reuse_provider` / `resume_idempotent` — sem cancelamento automático.
- Pedidos avulsos stale **não** bloqueiam overlap do checkout COURSE completo.
- UX de pedido: jornada `offer_retired` + CTA “Conhecer o curso completo”.
- Créditos elegíveis, entitlements pagos, snapshots e histórico preservados.

## Gate A — Pedidos avulsos legados

| Cenário | Resultado |
|---|---|
| PENDING sem cobrança recuperável | `preparePaymentAttempt` → `offer_retired_individual` |
| PENDING com `outcome_unknown` | `resume_idempotent` permitido |
| Pedido PAID + entitlement | `already_paid`; entitlement ativo |
| Overlap stale vs COURSE | COURSE criado normalmente |
| Quote LESSON novo | continua bloqueado |

Teste database-live: `commerce-legacy-individual.database.test.ts` (allowlist `commerce-isolated`).

## Gate B — Checkout com crédito

Fixture: `scripts/seed-com-offer-credit-fixture.ts` em `commerce_qa`.

| Campo | Valor |
|---|---|
| Aula paga elegível | R$ 29,90 |
| Curso completo | R$ 99,90 |
| Crédito aplicado | R$ 29,90 |
| Valor final | R$ 70,00 |

Evidências: `checkout-credit-70.png`, `purchase-credit-breakdown.png`, `mobile-checkout-credit.png`.  
Sem cobrança real (formulário MP de teste não submetido). Entitlement da aula paga permanece ativo.

## Gate C — Desempenho de laboratório

Servidor: `next start` (produção), não Turbopack dev.  
Instrumentação: `scripts/measure-lab-cwv.mjs` via PerformanceObserver (LCP/CLS). `loadEventEnd` só contextual.  
Condições: Chrome headless, cache desabilitado, sem throttling de rede, 3 runs → mediana.

### Medianas HEAD (produção local :3010)

| Página | Viewport | LCP (ms) | CLS |
|---|---|---:|---:|
| Home | desktop 1365 | 1080 | 0.000 |
| Home | mobile 390 | 224 | 0.000 |
| Landing curso | desktop | 640 | 0.000 |
| Landing curso | mobile | 564 | 0.000 |
| Serviços | desktop | 480 | 0.000 |
| Serviços | mobile | 344 | 0.000 |

### Medianas BASE (`8971c7c`, :3011)

| Página | Viewport | LCP (ms) | CLS |
|---|---|---:|---:|
| Home | desktop | 1520 | 0.000 |
| Home | mobile | 376 | 0.000 |
| Landing curso | desktop | 348 | 0.000 |
| Landing curso | mobile | 564 | 0.000 |
| Serviços | desktop | 488 | 0.000 |
| Serviços | mobile | 500 | 0.000 |

Metas de referência (lab): LCP ≤ 2,5 s · CLS ≤ 0,1 — **atingidas** em todos os cenários medidos.  
Não confundir com métricas de campo / RUM.

JSON bruto: `docs/evidence/com-offer-1/lab-cwv-HEAD.json`, `lab-cwv-BASE.json`.

## Gate D — Evidências mobile

| Arquivo | Conteúdo |
|---|---|
| `mobile-home-360.png` / `mobile-home-390.png` | Home |
| `mobile-highlight-sites.png` / `mobile-highlight-empresas.png` | Destaques selecionáveis (+ tráfego em home) |
| `mobile-cookie-banner.png` | Banner de cookies |
| `mobile-vitrine-cursos.png` | Vitrine |
| `mobile-aulas-gratuitas.png` | Aulas gratuitas |
| `mobile-course-landing.png` | Landing do curso |
| `mobile-services-form.png` | Serviços + formulário por modalidade |
| `mobile-checkout-credit.png` | Checkout com crédito |

Sem overflow horizontal perceptível; tipografia legível em 360/390.

## Gate E — Isolamento

- Banco: `commerce_qa` @ `127.0.0.1:55434` · `valueHash12=23a0ceee5e80` · Postgres 17 · `productionHostMatch=false`
- `MERCADO_PAGO_ENV=test` + chaves fictícias `APP_USR-example-*`
- `RESEND_API_KEY` ausente no runtime de homologação; testes usam `setPurchaseEmailSenderForTests` (transporte mock, sem envio externo). Rejeição de `@example.com` **não** é o mecanismo de isolamento.

## Homologação

| Check | Resultado |
|---|---|
| Lint / typecheck / build | a validar no CI pós-push |
| Unitários | a validar no CI pós-push |
| Database-live `commerce-isolated` | inclui legado avulso (local PASS no Gate A) |
| Runtime | `next start` :3010 + commerce_qa |

## Limitações

- PR #35 permanece draft; sem merge / migration Production / Ads / COM-CREDIT-1.
- Fixture de crédito e módulo sintético ficam no `commerce_qa` (não Production).
- Brick MP de teste pode falhar ao carregar com chave fictícia; valor R$ 70,00 já confirmado na UI sem criar cobrança.
- Métricas são de laboratório local (máquina do desenvolvedor), não Core Web Vitals de campo.
- Direção visual não foi alterada nesta rodada.

## GO / NO-GO

| Decisão | Escopo |
|---|---|
| GO técnico isolado | Gates A–E em commerce_qa + lab CWV |
| NO-GO Production | Sem publicação / merge / cobrança real |
