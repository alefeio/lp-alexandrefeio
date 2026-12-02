# Evidências COM-PROMO-1 / 1.1

Ambiente de homologação do proprietário: `next start` · `http://localhost:3010` · banco `commerce_qa` @ `127.0.0.1:55434`.

Cenário ilustrativo (somente QA): normal R$ 99,90 · promo R$ 29,90 · promoção ativa.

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
| `desktop-checkout-credit.png` | Carrinho/checkout com crédito (99,90 − 29,90 = 70,00) |
| `desktop-landing-promo-off.png` | Landing após desativar promoção |
| `desktop-admin-history.png` | Histórico de oferta |
| `mobile-course-landing-promo.png` | Landing mobile |
| `desktop-course-landing-hero.png` | Hero (referência) |

Arquivos legados ainda presentes: `desktop-home-full.png`, `desktop-home-hero.png` (podem ser substituídos pelos novos acima).

## Seed

`npx tsx scripts/seed-com-promo-1-homolog.ts` (recusa Production).
