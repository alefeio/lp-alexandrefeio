# COM-OFFER-1 + UX-COM-1 — Inventário e plano (pré-release)

Status: **preparação somente**. Sem branch de oferta, sem edição de superfícies públicas, sem merge.

## Gate 0 — Sequenciamento

| Item | Estado |
|------|--------|
| COM-AUDIT-1 OWNER ACCEPTANCE | PASS 7/7 (declarado) |
| PR #34 HEAD freeze | `8971c7ce5a98a84ea98870c345229c27e175df43` |
| RELEASE-01 | PASS **condicional** a backup recuperável (Prisma Console) |
| Backup comprovado + autorização explícita do proprietário | **PENDENTE** → bloqueia RELEASE-02 / publicação |
| Branch `feature/com-offer-1-commercial-redesign` | **NÃO criar** até `main` publicada e auditada |
| Incorporar redesenho na PR #34 | **PROIBIDO** |
| PR #33 | **INTOUCADA** |

Working tree atual: branch `feature/com-audit-1-commercial-operations` @ HEAD congelado. Artefato local de preflight e este inventário devem permanecer fora do escopo da PR #34.

---

## Gate 1 — Inventário

### Home atual

- Orquestrador: `src/components/home/CourseHome.tsx`
- Ordem: `HomeHero` → continuation → `ConnectedCourses` → `HomeResults` → `FreeCourseJourney` → `HomeAbout` → `HomeRecentArticles`
- Hero: grid 2 colunas + `AcquisitionConversionFlow` (não é full-bleed / ~100vh)
- Copy: `src/lib/home/public-home.ts`
- Foto pessoal: `HomeAbout` → `/alexandre.jpg`

### Identidade / tokens

- `src/app/globals.css` (`@theme inline`): ink, on-ink, cta, accent, Geist Sans/Mono
- Preservar tokens aprovados; tipografia expressiva sem trocar a marca

### Catálogo / landings / aulas

- Cursos: `/cursos`, `/cursos/[slug]` via `CourseSales`
- Slugs conhecidos: Tráfego (`TRAFFIC_COURSE_SLUG`), Sites (`SITES_COURSE_SLUG`)
- Aulas: `/aulas/[slug]`; módulos e sala de aula existentes
- Landing de serviço tráfego: `/trafego-pago` (`TrafegoPagoLanding`) — distinta da landing do curso
- Fonte de verdade de preços: admin Pricing Desk + `commerceStatus` / `bundlePriceCents` / `priceCents` no banco
- Oferta pedagógica FREE vs PAID: `accessType` nas lessons

### Superfícies com `/alexandre.jpg` (remover na repaginação pública)

| Arquivo | Uso |
|---------|-----|
| `public/alexandre.jpg` | Ativo (~94 KB) |
| `src/components/home/HomeAbout.tsx` | Foto About home |
| `src/components/course/CourseSales.tsx` | Bloco de autoridade |
| `src/components/sections/AboutSection.tsx` | Seção about reutilizada |
| `src/components/seo/JsonLd.tsx` | `Person.image` |

Credenciais textuais podem permanecer; imagem pessoal não.

### Serviços / modalidades / blog / carrinho

- Serviços e contato: fluxo atual de contato (reutilizar; registrar modalidade)
- Blog: `HomeRecentArticles` + rotas de artigos — preservar URLs/SEO/capas
- Carrinho / checkout / credits: `quote.ts`, `orders.ts`, Pricing Desk admin
- Compras anteriores / entitlements: preservar; créditos via `eligibleCreditCents`
- Sem CMS de destaques/home hero hoje (admin pricing não cobre banner)

### Mídia pública existente

- `logoAF_vert.png`, `favicon.png`, `alexandre.jpg`, fixture mínima
- Capas de curso/blog: dependem do storage/catálogo (não há banco editorial de hero)

### Mensuração / SEO

- GA4/GTM/Ads + `ViewEvent` / `AcquisitionLink` / Jornada do Produto
- Metadados home: `publicHomeMetadata`; curso: `CourseSales` + `learning-jsonld`
- Canonicals e URLs devem ser preservados

---

## Gate 5 — `compositionReady` (risco crítico)

```ts
// quote.ts
function compositionReady(lessonIds, lessons) {
  return lessonIds.every((id) => {
    const lesson = lessons.find(...);
    return lesson.accessType === "PAID"
      && forSale(lesson.status, lesson.commerceStatus, lesson.priceCents);
  });
}
```

**Não** marcar aulas do Tráfego como `NOT_FOR_SALE` para “esconder” compra avulsa: isso **quebra** a cotação do **curso completo**.

Separar dimensões:

| Dimensão | Campo / regra | Oferta única piloto (Tráfego) |
|----------|---------------|-------------------------------|
| Publicação pedagógica | `status` lesson/module/course | Inalterado |
| Aquisição individual (nova) | flag/policy server-side (ex.: `individualPurchaseAllowed` ou allowlist por curso) | **bloqueada** para LESSON/MODULE novos |
| Composição do curso | `compositionReady` deve aceitar lições “composable” mesmo sem venda avulsa | **ajustar** |
| Direitos adquiridos | entitlements / OrderItem | **preservar** |

Demais cursos: regras atuais intactas.

Preço curso completo: R$ 99,90 via Pricing Desk (fonte de verdade). UI + API + quote devem recusar LESSON/MODULE novos do Tráfego; orientação contextual em URLs antigas.

---

## Direção de arte (pós-release)

- Hero home: full-width ~100vh desktop (`svh` / min-height adaptativo no mobile); seleção **manual** de destaques (sem autoplay)
- Destaques iniciais (nomes reais do catálogo): (1) Tráfego Pago na Prática, (2) formação Sites/LPs, (3) soluções profissionais
- Fotografia editorial (tech / marketing / aprendizado) — **zero** foto do fundador; registrar origem/licença
- Seções home: banner → cursos → aulas grátis → modalidades Aprender / Orientação / Delegar → exemplos práticos → empresas → blog → rodapé
- Landing do curso Tráfego: conversão (não hero excessivo); sem comparação aula/módulo/curso
- Admin de destaques: avaliar extensão do admin existente; se escopo explodir, hardcode + etapa posterior documentada

---

## Referências (a consultar na execução)

Alura, Rocketseat, Domestika, MasterClass, Felipe Germano, Gê Carvalho, Sebrae PR — princípios apenas; registrar o que foi de fato consultado.

---

## GO / NO-GO para início da implementação

| Critério | Resultado |
|----------|-----------|
| Inventário e plano | **GO** (este documento) |
| Criar branch / editar UI / ofertar única no código | **NO-GO** até publicação COM-AUDIT + main auditada |
| Merge / migration Production / cobranças / Ads | **NO-GO** sem autorização explícita |

### Próximo passo do proprietário

1. Comprovar backup recuperável (Prisma Console).
2. Autorizar RELEASE-02 / publicação da PR #34.
3. Após `main` efetiva, abrir `feature/com-offer-1-commercial-redesign` a partir dessa `main` e executar Gates 2–13 em PR draft própria.
