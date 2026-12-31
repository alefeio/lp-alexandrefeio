# Resend dry-run (agregado público)

Gerado por `scripts/investigate-resend-com-leads-readonly.ts`.

| Métrica | Valor |
| --- | --- |
| Examinadas | 7 |
| Conteúdo bloqueado pela API | 0 |
| Formulário comercial (admin) | 1 |
| Confirmação ao visitante | 1 |
| Contatos com dados completos recuperáveis | 1 |
| Contatos parciais | 0 |
| Testes | 0 |
| Sem relação / outra | 5 |

Observações:

- Há 1 mensagem com assunto iniciando em `Novo contato pelo site` e `last_event=delivered` em 03/12 (domínio `alexandrefeio.com.br`), correlacionável ao teste do proprietário.
- `delivered` no Resend **não** prova presença na caixa principal do Gmail.
- Artefato com PII está **fora do repositório** (`private-local/com-leads-resend/`).
- A chave local **não foi comprovada** como idêntica à conta Production; validar no painel antes de importar.
- Nenhuma importação em Production nesta etapa.
