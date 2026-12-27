# AF — serviços profissionais primeiro

Base: `bb37e8fe8ab170e3b9fcc5c8c02aee7c3d59f6ec`. Branch isolada: `feat/af-service-first-conversion`.

## Objetivo
- Primeira dobra fixa, clara, com sites/páginas, sistemas sob medida e campanhas.
- Contato direto sem cadastro: link oficial do WhatsApp obtido de `siteConfig` (mesma mensagem e número existentes).
- Serviços, portfólio real e processo antes das opções de aprendizado. Formação, preço do catálogo, aula gratuita, continuidade do aluno e blog permanecem disponíveis.
- Menu público serviços/projetos/sobre/cursos/blog; conta de aluno permanece disponível, com menor hierarquia visual. Em telas menores, WhatsApp e menu estão na barra superior.
- /trafego-pago: contato WhatsApp no hero e no bloco de contato, com formulário e objetivo pré-selecionado mantidos como opção. Preços de referência permanecem nessa página, não na home.

## Provas e limites
Miniaturas de páginas públicas de SERVSAM e EvolUSG, reaproveitadas como imagens isoladas do PR #39 (commit 726b416df6b49e1c13b1a773bb259c26b4df2d52), verificadas visualmente sem registros privados; páginas públicas responderam HTTP 200. My Dress Belém é um link verificado de catálogo público. Nenhuma alegação de desempenho ou depoimento foi criada. Não foi mesclada nenhuma alteração de PR.

Não foram alterados schema, migrações, APIs, preços, checkout, autenticação, consentimento, identificação de campanha, armazenamento de cliente, blog ou conteúdo dos cursos. Evento `whatsapp_click` existente é usado para cliques externos; não é confirmação de mensagem ou geração de lead. Também são preservados `service_interest`, `home_highlight_view` e `home_highlight_click`; seleção de destaque não é disparada sem carrossel. Instrumentação das formações permanece separada.

## Homologação de navegação (sem enviar lead)
1. Abrir / em desktop e 320–430 px mobile. Confirmar hierarquia e ausência de overflow; botão "Conversar com Alexandre" visível e link de contato oficial.
2. Clicar "Conhecer soluções" e verificar #servicos; menu Projetos/Sobre/Cursos/Blog e WhatsApp disponível; mobile abrir e fechar menu por botão/Escape.
3. Nos projetos, verificar miniaturas sem dados privados e links externos corretos.
4. Verificar #modalidades, #formacoes, #aulas-gratuitas e #contato; curso/primeira aula conduzem às rotas existentes e ofertas vêm do catálogo.
5. Abrir /trafego-pago e /trafego-pago?modalidade=delegar-implantacao#contato. Verificar contato direto, formulário opcional, intenção pré-preenchida, escopo e preço sem fazer envio.
6. Confirmar acessibilidade de teclado e consentimento. Se inspecionar clique em WhatsApp, interceptar a navegação externa para não enviar mensagem nem abrir conversa real; conferir `whatsapp_click` e não `generate_lead`.

Não se deve testar checkout, criar pedido, enviar lead, alterar dados ou executar migração no banco remoto para homologar esta entrega. A persistência de leads não foi alterada; PR #38 permanece independente.
