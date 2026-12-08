# Evidências COM-LEADS-1

## Ambiente

| Item | Valor |
| --- | --- |
| UX-COM-2 | `http://127.0.0.1:3010` · branch `feature/ux-com-2-conversion-refinement` |
| COM-LEADS-1 | `http://127.0.0.1:3011` · branch `hotfix/com-leads-1-persistent-lead-capture` |
| Banco homolog | `commerce_qa` @ `127.0.0.1:55434` · container `lp-commerce-qa-pg17` · PG 17.12 |
| Fingerprint | `valueHash12=23a0ceee5e80` |

## Persistência sem Resend

Script: `scripts/evidence-com-leads-persist-no-resend.ts`

Resultado: `ok=true`, notificações `FAILED`, lead `NEW` permanece no banco.

## Admin

`/admin/leads` sem sessão → redirect ` /entrar?next=%2Fadmin%2Fleads`.

## Formulário

`/trafego-pago?modalidade=delegar-implantacao` HTTP 200 com campos Nome/Empresa/WhatsApp/E-mail/Objetivo.

## Resend (diagnóstico local, sem envio)

- Domínio `alexandrefeio.com.br`: verified (sa-east-1)
- API key presente e autorizada a listar domains/api-keys
- Aceite ≠ entrega
- Contatos históricos recuperáveis nesta etapa: **0**
