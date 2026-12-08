# Evidências UX-COM-2

Homologação: `next start` · `http://localhost:3010` · banco isolado `commerce_qa`.

Para capturar compra no hero com comércio de teste: `COMMERCE_ENABLED=true`, `DATABASE_ENV=development`, `MERCADO_PAGO_ENV=test` (sem cobrança real).

## Antes (Production publicada)

| Arquivo | Conteúdo |
| --- | --- |
| `before-desktop-home-hero.png` | Hero da home (banner preservado) |
| `before-desktop-home-vitrine-duplicada.png` | Vitrine `#formacoes` |
| `before-desktop-home-aulas-gratis-duplicada.png` | Seção redundante “Comece grátis…” |
| `before-desktop-course-hero.png` | Hero do curso só com CTA gratuito |

## Depois (branch local)

| Arquivo | Conteúdo |
| --- | --- |
| `after-desktop-home-vitrine-unica.png` | Vitrine única com Conhecer + Começar gratuitamente |
| `after-desktop-course-hero-compra.png` | Hero com Comprar + Começar gratuitamente |
| `after-mobile-home-vitrine-unica.png` | Home mobile / vitrine |
| `after-mobile-course-hero-compra.png` | Hero mobile com CTAs empilhados |

## Diagnóstico de leads

Ver `docs/UX-COM-2-LEAD-FORM-DIAGNOSIS.md`. Envio real Production **não** executado nesta entrega.
