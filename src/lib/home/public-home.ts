export const publicHomeCopy = {
  brand: "Alexandre Feio",
  hero: "Mais oportunidades para seu negócio. Da tecnologia, eu cuido.",
  support: "Crio sites que facilitam o contato, sistemas que organizam sua operação e campanhas de Google Ads voltadas a gerar oportunidades.",
  primaryCta: "Conversar com Alexandre",
  secondaryCta: "Conhecer soluções",
  formationsTitle: "Prefere aprender e fazer você mesmo?",
  trafficPromise: "Planeje campanhas e tome decisões com os seus próprios dados.",
  sitesPromise: "Construa e publique uma landing page para o seu negócio.",
  resultsTitle: "Você sai com algo pronto para usar.",
  resultsSupport: "Decisões, planos e páginas construídos com o seu próprio negócio.",
  freeTitle: "Comece grátis e descubra seu próximo passo.",
  freeSupport: "Três aulas abertas em cada formação.",
  modalitiesTitle: "Você escolhe como avançar.",
  modalitiesSupport: "O atendimento profissional é o caminho principal. Os cursos e a orientação estão disponíveis se você prefere executar por conta própria.",
  modalitiesNote:
    "Serviços profissionais têm orçamento personalizado. Para detalhes de orientação e implantação de tráfego pago, consulte a página de gestão.",
  aboutName: "Alexandre Feio",
  aboutLine: "Sou desenvolvedor, profissional de produto e marketing digital. Ajudo empresas a transformar necessidades em soluções digitais bonitas, úteis e fáceis de usar.",
  aboutSupport:
    "Trabalho desde a definição do problema até a implantação, integrando design, desenvolvimento e estratégia. Assim, você tem um contato direto para acompanhar seu projeto.",
  learnLabel: "APRENDER",
  learnCta: "Ver as formações",
  delegateLabel: "DELEGAR",
  delegateCta: "Conhecer a gestão",
  blogTitle: "Aprenda a atrair e converter mais clientes",
  blogSupport: "Conteúdos práticos sobre sites, tráfego pago e estratégias para melhorar seus resultados.",
  blogCta: "Ver todos os artigos",
} as const;

export const publicHomeMetadata = {
  title: "Sites, sistemas e tráfego pago para pequenos negócios",
  description:
    "Alexandre Feio: criação de sites e páginas, sistemas sob medida e gestão de Google Ads para empresas. Converse diretamente e conheça as soluções profissionais.",
  canonical: "/",
} as const;

/** A home personalizada é por request. Não entra em cache compartilhado. */
export const studentHomeRendering = {
  dynamic: "force-dynamic",
  sharedCache: false,
} as const;

export function homeAudience(signedIn: boolean): "anonymous" | "student" {
  return signedIn ? "student" : "anonymous";
}

export function homeBelongsToViewer(builtForUserId: string, viewerId: string): boolean {
  return builtForUserId.length > 0 && builtForUserId === viewerId;
}
