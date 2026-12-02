# Evidências COM-PROMO-1 / 1.1 / 1.2

Ambiente de homologação do proprietário: `next start` · `http://localhost:3010` · banco `commerce_qa` @ `127.0.0.1:55434`.

Cenário ilustrativo (somente QA): normal R$ 99,90 · promo R$ 29,90 · promoção ativa.

## Checkout: R$ 70,00 ≠ upgrade promocional a zero

| Evidência | O que mostra | Cálculo |
|---|---|---|
| `desktop-checkout-credit.png` | Checkout/carrinho com **crédito sobre o preço normal** | Normal **R$ 99,90** − crédito elegível **R$ 29,90** = **R$ 70,00** a pagar |
| Checkout promocional + crédito elegível | Upgrade no preço promocional | Promo **R$ 29,90** − crédito elegível **R$ 29,90** = **R$ 0,00** |

Ambos confirmados em homologação **sem cobranças reais**. Não usar o PNG de R$ 70,00 como prova do upgrade promocional zerado.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `desktop-course-landing-promo.png` | Landing com promoção |
| `desktop-purchase-panel-promo.png` | Painel de compra |
| `desktop-services-promo.png` | Serviços / modalidades |
| `desktop-admin-offer.png` | Pricing Desk (oferta) |
| `desktop-home-promo.png` | Home com formação + preço |
| `desktop-catalog-promo.png` | Catálogo `/cursos` |
| `desktop-cart-promo.png` | Carrinho |
| `desktop-checkout-promo.png` | Checkout promocional |
| `desktop-checkout-credit.png` | Crédito sobre normal → **R$ 70,00** (não é o cenário zero) |
| `desktop-landing-promo-off.png` | Landing após desativar promoção |
| `desktop-admin-history.png` | Histórico de oferta |
| `mobile-course-landing-promo.png` | Landing mobile |
| `desktop-course-landing-hero.png` | Hero (referência) |
| `rehearsal-22-to-24.json` | Ensaio isolado do guard de migrate (COM-PROMO-1.2) |

Arquivos legados ainda presentes: `desktop-home-full.png`, `desktop-home-hero.png` (podem ser substituídos pelos novos acima).

## Seed

`npx tsx scripts/seed-com-promo-1-homolog.ts` (recusa Production).

## Ensaio de migrate (1.2)

`npx tsx scripts/rehearse-com-promo-1-2-migrate.ts` — Postgres temporário `:55436`, não Production / não `commerce_qa`.
