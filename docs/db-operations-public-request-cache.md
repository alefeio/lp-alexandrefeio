# Redução de consultas repetidas — páginas públicas

As páginas /blog, /blog/[slug] e /cursos/[slug] consultavam os mesmos dados publicados no generateMetadata e no componente da página. React cache compartilha a leitura durante a renderização de uma requisição, sem cache persistente de preços, status de publicação ou dados de sessão. Mantém force-dynamic, autorização e filtros existentes; sem migrações, cron, alteração de preços ou telemetria.

Verificação: npm test (inclui tests/public-db-request-cache.test.ts), lint, typecheck, build e smoke de páginas públicas válidas/inválidas. O contrato estático não comprova contagem real de operações. Comparar operações PostgreSQL antes/depois em períodos equivalentes, considerando tráfego e processamento de eventos. Não executar teste que gere gravações em banco de produção.

Referência: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
