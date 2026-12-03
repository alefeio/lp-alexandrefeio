# UX-COM-2 — Refinamento de conversão

Branch: `feature/ux-com-2-conversion-refinement`  
BASE: `bb37e8fe8ab170e3b9fcc5c8c02aee7c3d59f6ec` (main publicada COM-PROMO-RELEASE)

## Gates

| Gate | Resultado | Resumo |
| --- | --- | --- |
| A — Vitrine única na home | PASS | `ConnectedCourses` unifica formações + grátis; `FreeCourseJourney` removido; âncoras `#formacoes` e `#aulas-gratuitas` na mesma seção |
| B — Compra na 1ª dobra | PASS | `CourseHero` com `AddToCartButton` + “Começar gratuitamente”; painel inferior preservado |
| C — Formulário comercial | PASS (diagnóstico) | Ver `docs/UX-COM-2-LEAD-FORM-DIAGNOSIS.md`; envio mockado; sem CRM; sem e-mail Production |
| D — Mensuração | PASS | CTAs distintos via `cta_name`/`cta_location`; sem `add_to_cart`/`begin_checkout` |
| E — Homologação | PASS (parcial DB live) | Lint/typecheck/build/unitários PASS; capturas em `docs/evidence/ux-com-2/`; database-live isolado conforme env `commerce-isolated` |

## Eventos comerciais distintos

| Ação | Evento | `cta_name` |
| --- | --- | --- |
| Conhecer na vitrine | `course_cta_click` | `vitrine_conhecer_*` |
| Grátis na vitrine | `course_free_start` | `vitrine_comecar_gratuitamente` |
| Comprar no hero | `course_cta_click` | `hero_comprar_curso` |
| Grátis no hero | `course_free_start` | `hero_comecar_gratuitamente` |
| Comprar no painel | `course_cta_click` | `painel_comprar_curso` |
| Orientação / implantação | `service_from_course_click` / form | modalidades + `contact_modality` |
| Formulário aceito | `generate_lead` | após `submitLead` ok |

## Restrições respeitadas

Sem merge, sem Production, sem mudança de preço/migrations/CRM/cobrança real/PR #33/campanhas/rebrand.
