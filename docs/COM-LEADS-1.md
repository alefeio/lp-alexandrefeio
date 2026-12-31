# COM-LEADS-1 — Persistência de contatos institucionais

## Incidente

Teste real do formulário de delegação em Production não gerou e-mail em `alexandrefpenha@gmail.com`.
Auditoria: o fluxo institucional dependia exclusivamente do Resend e **não persistia** o contato.

## Diagnóstico (Gate A)

Fontes consultáveis sem alterar Production:

| Fonte | Resultado |
| --- | --- |
| Variáveis de envio em Production | Presentes (`CONTACT_*`, `RESEND_API_KEY`) — existência ≠ validade/permissão |
| Gmail (assunto “Novo contato pelo site”, spam/lixeira) | Sem resultados no período auditado pelo proprietário |
| Logs Vercel (7 dias) | Retenção insuficiente / consulta recusada |
| Banco Production | Sem tabela de contato institucional antes desta hotfix |
| LandingPageLead | Não se aplica ao formulário institucional |
| Resend domains (chave local de homolog) | `alexandrefeio.com.br` = verified (`sa-east-1`) |
| Resend API keys endpoint | HTTP 200 com a chave local — permissão de leitura básica OK |
| Histórico de mensagens Resend | Sem payload recuperável utilizável nesta etapa (sem importação) |

Classificação histórica (sem fabricar PII):

| Classe | Qtd. | Nota |
| --- | --- | --- |
| Recuperáveis | 0 | Sem payload recuperável no Resend/Gmail/DB nesta etapa |
| Tentativas identificadas sem dados recuperáveis | Desconhecido | Eventos GA4 `generate_lead` / `form_submit` não carregam PII |
| Testes | ≥1 | Teste do proprietário em Production |
| Eventos sem comprovação de contato | Possíveis | Telemetria anônima não prova envio |
| Desconhecidos | N | Qualquer lead anterior ao persistência |

**Não declarar inexistência de contatos** apenas pela ausência de registros.
Importação automática em Production: **não** nesta etapa (Gate I).

## Fluxo novo (Gates C–E)

1. Validar entrada (`prepareLead` + honeypot/tamanho).
2. Rate limit durable (`ContactLeadRateLimitBucket`).
3. Persistir `ContactLead` + tarefas `ADMIN`/`CONFIRMATION` atomicamente.
4. Confirmar transação.
5. Tentar notificações Resend (complementar).
6. Sucesso ao visitante = **persistência OK** (mesmo se e-mail falhar).

Idempotência: `submissionId` (UUID estável no cliente) + `contentHash`.
Replay compatível → mesmo lead; conteúdo incompatível → `conflict`.

Estados de notificação: `PENDING` → `PROCESSING` → `ACCEPTED` | `FAILED` | `UNKNOWN`.
Aceitação pelo Resend ≠ entrega na caixa de entrada.

## Admin (Gate F–G)

- `/admin/leads` e `/admin/leads/[id]`
- Menu: **Oportunidades** (+ contador de novos)
- `requireAdmin` em layout, páginas e actions
- Separado de leads privados (`LandingPageLead`)

## Mensuração (Gate H)

`generate_lead` só após persistência confirmada; replays não disparam conversão duplicada.
Sem PII em GA4/GTM/Ads.

## Notificações (mecanismo efetivo)

Processamento **síncrono na request** após commit (sem depender de background Vercel).
Retentativa administrativa em `/admin/leads/[id]`.
Sem reenvio indiscriminado de `UNKNOWN`/`ACCEPTED`.

## Notificações (COM-LEADS-1.1)

- Claim atômico `PENDING|FAILED` → `PROCESSING` (incremento único)
- `ACCEPTED` nunca reenviado; `UNKNOWN` não reenviado automaticamente
- `PROCESSING` abandonado → `UNKNOWN` (conservador)
- Idempotency-Key Resend: `contact-lead/{leadId}/{kind}/{attempt}` (24h)
- Retentativa admin **por kind**, só `FAILED`, com `actorUserId` no histórico

## Transporte de e-mail (COM-LEADS-1.2)

Variável: `CONTACT_EMAIL_TRANSPORT` = `resend` | `disabled` | `mock`.

| Ambiente | Ausente | Inválida | Com chave Resend presente |
| --- | --- | --- | --- |
| Production (`DATABASE_ENV`/`VERCEL_ENV=production`) | `resend` (compatível) | `disabled` (fail-safe) | Só envia se modo `resend` |
| Local / QA / CI | `disabled` | `disabled` | **Não** envia se `disabled`/`mock` |

- `disabled`: não instancia nem chama o provedor; grava `FAILED` / `email_transport_disabled`.
- `mock`: resultados determinísticos via `CONTACT_EMAIL_MOCK_RESULT` (`accepted`|`failed`|`unknown`); IDs com prefixo `mock:`; `lastError` `mock_transport_*`.
- Persistência do lead **nunca** depende do transporte.
- Homolog local: `npm run com-leads:uat:prep` + `npm run com-leads:uat:start` (porta 3011, commerce_qa, transporte `disabled`).
- Causa histórica UAT: `next start` carregou `RESEND_*`/`CONTACT_*` de `.env.local`; apagar vars só no script de prep **não** isolava o processo Next.

## Investigação histórica (Gate C)

- 7 mensagens examinadas via API
- 1 formulário comercial admin completo recuperável (delivered 03/12)
- 1 confirmação ao visitante
- 5 outras (compra/auth/probe)
- PII em `private-local/com-leads-resend/` (fora do git)
- Chave local ≠ comprovação de Production

## Release (Gate K)

- Migration aditiva `20261208010000_com_leads_1_contact_lead`
- Lista autorizada: `COM_LEADS_1_AUTHORIZED_MIGRATIONS`
- Homolog: schema **25/25** up to date
- Não migrar Production nesta etapa sem autorização
- Rollback: **não** voltar a versão que descarta contatos; contingência = desabilitar formulário + WhatsApp
- Smoke futuro em Production (autorizado): persistência + Admin + aceite Resend + confirmação humana do e-mail
