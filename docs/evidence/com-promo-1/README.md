# Evidências COM-PROMO-1

Ambiente: `next start` · `http://localhost:3010` · banco `commerce_qa` @ `127.0.0.1:55434`.

Cenário ilustrativo (somente QA): normal R$ 99,90 · promo R$ 29,90 · promoção ativa.

## Desktop

| Arquivo | Conteúdo |
|---|---|
| `desktop-course-landing-promo.png` | Landing: normal riscado + promo + 70% off |
| `desktop-purchase-panel-promo.png` | Painel de compra com CTA R$ 29,90 |
| `desktop-services-promo.png` | Serviços: Formação completa · R$ 99,90 → R$ 29,90 |
| `desktop-admin-offer.png` | Pricing Desk (oferta + histórico) |
| `desktop-cart-promo.png` | Carrinho com preço efetivo promocional |
| `mobile-course-landing-promo.png` | Landing mobile |

## Notas

- Seed local: `npx tsx scripts/seed-com-promo-1-homolog.ts` (recusa Production).
- Admin homolog: `com-audit-admin@example.com` / `Homolog-Audit-1.2!` (somente commerce_qa).
