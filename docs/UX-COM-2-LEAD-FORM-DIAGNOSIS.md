# UX-COM-2 — Diagnóstico do formulário comercial

**Escopo:** auditoria e validação com transporte mockado. Sem CRM. Sem e-mail real em Production nesta entrega.

**Destinatário Production (referência operacional, não revalidado por envio real aqui):** `alexandrefpenha@gmail.com` via `CONTACT_TO_EMAIL`.

## Fluxo auditado

1. `LeadForm.tsx` captura nome, empresa, WhatsApp, e-mail e objetivo.
2. `submitLead` (`src/app/actions/submit-lead.ts`) chama `prepareLead` + `dispatchLeadEmails`.
3. Transporte: Resend (`RESEND_API_KEY`) com `CONTACT_FROM_EMAIL` e `CONTACT_REPLY_TO_EMAIL`.
4. Sucesso → redireciona `/obrigado` (token em `sessionStorage`).
5. Persistência comercial de lead no banco: **ausente** no fluxo institucional auditado.

## Checklist

| Item | Resultado | Evidência |
| --- | --- | --- |
| Pré-seleção `delegar-implantacao` | PASS | Query `?modalidade=` + `resolveObjective` em `LeadForm` |
| Pré-seleção `aplicar-orientacao` | PASS | Idem; objetivos em `lead-objectives.ts` |
| Alterar objetivo após pré-seleção | PASS | Select editável; key remonta com modalidade da URL |
| Modalidade ↔ e-mail admin | PASS | Label de `leadObjectives` vira campo `Interesse` em `buildLeadEmail` |
| Nome / empresa / WhatsApp / e-mail | PASS | `validateLead` + formatação WhatsApp |
| Atribuição comercial | PASS | `sanitizeAttributionInput` + bloco ORIGEM DO LEAD |
| Reply-To admin | PASS | Admin: `replyTo = lead.email`; confirmação: `CONTACT_REPLY_TO_EMAIL` |
| Confirmação ao visitante | PASS | `buildConfirmationEmail`; status `confirmation: sent\|failed` sem bloquear redirect se admin OK |
| Falha de envio admin | PASS | `rejected` se admin falha; UI de erro |
| `/obrigado` | PASS | Token `THANK_YOU_STORAGE_KEY`; sem reenvio automático |
| Duplicidade de envios | PASS (cliente) | `sending.current` impede submit paralelo; sem idempotência server-side |
| Antispam / abuso | PASS parcial | Honeypot `extra`, `MIN_FILL_MS` (1s), limites de tamanho; **sem rate limit IP** |
| Link WhatsApp alternativo | PASS | CTA WhatsApp no formulário + link no e-mail admin |
| Eventos sem PII | PASS | `form_start`, `form_submit`, `generate_lead`, `service_interest` com service/objective sanitizados |
| Persistência CRM | N/A | Não implementada (fora de escopo) |

## Testes de envio (mock)

- Suíte `tests/lead-form-dispatch.test.ts`: `dispatchLeadEmails` com send stub.
- Casos: admin OK + confirmação OK; admin OK + confirmação falha; admin falha.
- `prepareLead`: honeypot, fill rápido, objetivos válidos (`aplicar-orientacao`, `delegar-implantacao`).
- **Envio real Production:** pendente de validação explícita em etapa futura. Não executado nesta entrega.

## Limitações

- Sem CRM / fila / retry de confirmação.
- Sem rate limit por IP ou CAPTCHA.
- Confirmação ao visitante pode falhar sem falhar o lead admin.
- Variáveis de ambiente Production não são lidas nem impressas neste diagnóstico.
