# Portfólio público — 27/12/2026 (Belém)

A pedido de Alexandre, página pública `/portfolio` com 16 projetos em cinco
categorias, catálogo visual e descrições do problema/solução. O menu principal,
rodapé, seção de projetos e seção Sobre apontam para a página. Hero da home,
oferta de serviços, cursos, contatos, checkout e banco de dados não mudam.

Fonte do inventário: portfólio e currículo fornecidos pelo proprietário em
27/12/2026. As miniaturas são as imagens individuais incorporadas no PDF de
portfólio, extraídas sem publicar as páginas do documento ou o currículo.
Os registros visuais representam as interfaces na época em que foram capturados;
os sites podem ter evoluído. Nenhuma imagem de painel privado foi incluída.

## Verificação de destinos

Em 27/12, os 15 destinos com links externos retornaram HTTP 200 e título consistente
com a respectiva marca. O domínio Ora Ora retornou 404; mantido no portfólio como
em desenvolvimento, com demonstração indisponível e sem link ativo enganoso.
SERVSAM indicado como piloto; IGH indicado como projeto do vínculo encerrado em
novembro/2026. Nina Trajes não menciona Barcarena ou entrega domiciliar.
Os dois produtos Methodus têm cartões e destinos distintos.

## Verificação local

- 16 projetos, 5 categorias e 3 destaques na página inicial.
- Metadados canônicos, sitemap e acesso público sem formulário.
- TypeScript, lint dos arquivos novos/alterados, 6 testes focados PASS.
- Suíte completa: 927 pass, 0 fail, 1 skip (teste já condicional por ambiente).
- Nenhuma alteração de preço, checkout, schema, banco de dados real ou configuração comercial.

- Build de produção e navegador real Chromium em 1440/390/320 px: PASS, imagens decodificadas, navegação e âncoras, sem overflow/erros de página. Banco sintético próprio 7724180136474722322, 24 migrations do zero, encerrado. O sitemap respondeu com /portfolio.
