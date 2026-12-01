# COM-OFFER-1.1 + UX-COM-1.1

Branch: `feature/com-offer-1-commercial-redesign`  
BASE: `8971c7ce5a98a84ea98870c345229c27e175df43`  
PR: [#35](https://github.com/alefeio/lp-alexandrefeio/pull/35) (draft)

## Decisões de arquitetura

- Oferta única (piloto) apenas para `trafego-pago-na-pratica`.
- Política em `src/lib/commerce/offer-policy.ts` — não usa `NOT_FOR_SALE` nas aulas para esconder avulso.
- `compositionReady` **isolado ao piloto**: demais cursos exigem `forSale` (PUBLISHED + AVAILABLE + preço); o piloto relaxa AVAILABLE nas aulas componentes para o COURSE completo continuar cotável.
- Quote rejeita LESSON/MODULE do curso piloto; COURSE completo permanece.
- Pedidos avulsos anteriores: ver `legacyIndividualOrderPolicy` (pago, pendente, desconhecido, recusado, cancelado, nova aquisição). Sem cancelamento automático; direitos adquiridos preservados.
- Destaques da home em `src/lib/home/home-highlights.ts` (config centralizada, sem CMS).
- Modalidades de serviço via `?modalidade=` + objetivos de lead (orientação / implantação / landing page).

## Direção de arte

- Hero imersivo ~100vh desktop (`svh` / min-height adaptativo no mobile).
- Seleção manual de destaques (sem autoplay); semântica `radiogroup`/`radio` com setas de teclado.
- Sem fotografia pessoal do fundador nas superfícies públicas alteradas.
- Capas e miniaturas editoriais em `public/media/editorial/` (home, landing do curso, serviços, resultados).

## Origem e licença das imagens

Ver `src/lib/home/home-highlights.ts` → `homeMediaLicenses`.  
Ativos gerados para a plataforma; **não** há atribuição de exclusividade jurídica de stock de terceiros.

## Clareza comercial

- Preço público da formação vem do catálogo/admin (`bundlePriceCents`).
- Removido texto técnico “Fonte de preço: catálogo / admin”.
- Superfícies de aquisição do piloto não exibem preço avulso de aula/módulo.
- Históricos de compra preservam valores legítimos.

## Contato por modalidade

- CTAs de orientação → `/trafego-pago?modalidade=aplicar-orientacao#contato`
- CTAs de implantação → `/trafego-pago?modalidade=delegar-implantacao#contato`
- Necessidade de landing page → `?modalidade=criar-site#contato`
- Visitante pode alterar o objetivo antes do envio.
- `form_submit` registra `contact_modality` + `service_name` derivado do objetivo.

## Mensuração

- Eventos: `home_highlight_view`, `home_highlight_select`, `home_highlight_click`.
- CTA de aula gratuita aponta para `/aulas/<primeira-aula>` e usa `course_free_start` com `lesson_slug`.
- Clique capturado no `AcquisitionLink` (mouse/toque/teclado), sem depender de span interno.
- Destino propagado via `journeyPath` / Jornada do Produto; GA4/GTM/Ads preservados; consentimento respeitado.
- Abertura efetiva do conteúdo: evento de visualização da aula (existente), não o clique que só navega âncora.

## Hydration / PlatformShell

Investigado: o warning residual do `PlatformShell`/`ConsentProvider` **não** bloqueia consentimento, navegação nem coleta nesta entrega. Manutenção posterior.

## Homologação (Gate G)

| Check | Resultado |
|---|---|
| Lint | PASS |
| Typecheck | PASS |
| Build | PASS |
| Unit (909 pass / 1 skip) | PASS |
| Database-live `commerce-isolated` | PASS (commerce + AI idempotency com flags isoladas) |
| Runtime local | `http://localhost:3010` + `commerce_qa` @ `127.0.0.1:55434` |

Identidade sanitizada do isolado:

- host `127.0.0.1` · port `55434` · database `commerce_qa`
- `valueHash12=23a0ceee5e80` · `userFingerprint=9a99c34fcc28`
- Postgres `17.12` · `productionHostMatch=false`

## Métricas LCP/CLS (laboratório)

Condições: Chromium embutido Cursor, localhost:3010, cache frio parcial, consentimento aceito.

| Página | Mediana loadEventEnd (3×, ms) | Nota |
|---|---|---|
| `/` | ~12–15k (dev Turbopack) | Lab only — não confundir com campo |
| `/cursos/trafego-pago-na-pratica` | similar ordem | CLS visual: hero full-bleed estável; sem autoplay |

CLS: sem deslocamento perceptível no hero após seleção manual (troca de imagem com overlay fixo).  
**Não** usar estes números como métrica de campo / Core Web Vitals de produção.

## Evidências

`docs/evidence/com-offer-1/` — ver `README.md`.

## Limitações

- Admin de destaques / CMS: não nesta sprint.
- COM-CREDIT-1: não iniciada; créditos de upgrade existentes preservados.
- Checkout com crédito fictício elegível: coberto por testes unitários/database-live; evidência visual de checkout omitida nesta rodada (sessão admin sem fixture de crédito dedicada na UI).
- Mobile viewport formal: capturas desktop + CSS responsivo; evidência mobile dedicada pode complementar.
- Sem merge / Production / migration Production nesta entrega.
- E-mails reais: não enviados nos testes (Resend rejeita `@example.com`).

## GO / NO-GO

| Decisão | Escopo |
|---|---|
| **GO** | Aceite do proprietário para gates A–F em PR draft #35 após revisão das evidências |
| **HOLD** | Merge / Production / campanhas Ads |
| **NO-GO** | Cobrança real, migration Production, reabrir COM-AUDIT-1 / PR #33 |
