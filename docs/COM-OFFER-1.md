# COM-OFFER-1 + UX-COM-1

Branch: `feature/com-offer-1-commercial-redesign`  
BASE: `8971c7ce5a98a84ea98870c345229c27e175df43`

## Decisões de arquitetura

- Oferta única (piloto) apenas para `trafego-pago-na-pratica`.
- Política em `src/lib/commerce/offer-policy.ts` — não usa `NOT_FOR_SALE` nas aulas para esconder avulso.
- `compositionReady` exige PAID + PUBLISHED + preço de lista; independente de aquisição individual.
- Quote rejeita LESSON/MODULE do curso piloto; COURSE completo permanece.
- Destaques da home em `src/lib/home/home-highlights.ts` (config centralizada, sem CMS).
- Modalidades de serviço via contato existente + objetivos de lead.

## Direção de arte

- Hero imersivo ~100vh desktop (`svh` / min-height adaptativo no mobile).
- Seleção manual de destaques (sem autoplay).
- Sem fotografia pessoal do fundador nas superfícies públicas alteradas.
- Fotografias editoriais em `public/media/editorial/` (geradas para fins ilustrativos).

## Origem e licença das imagens

Ver `src/lib/home/home-highlights.ts` → `homeMediaLicenses`.

## Mensuração

Novos eventos: `home_highlight_view`, `home_highlight_select`, `home_highlight_click`.  
Preservados: GA4/GTM/Ads, consentimento, Jornada do Produto, acquisition events existentes.

## Limitações

- Admin de destaques: não nesta sprint.
- Carteira COM-CREDIT-1: não iniciada; créditos de upgrade existentes preservados.
- Sem merge / Production / migration Production nesta entrega.
