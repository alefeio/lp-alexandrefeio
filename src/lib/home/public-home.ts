export const publicHomeCopy = {
  brand: "Alexandre Feio",
  hero: "Transforme tráfego em oportunidades.",
  support: "Atraia as pessoas certas, leve-as a uma página clara e saiba o que melhorar.",
  primaryCta: "Conhecer as formações",
  secondaryCta: "Começar gratuitamente",
  formationsTitle: "Escolha o resultado que precisa agora.",
  trafficPromise: "Planeje campanhas e tome decisões com os seus próprios dados.",
  sitesPromise: "Construa e publique uma landing page para o seu negócio.",
  resultsTitle: "Você sai com algo pronto para usar.",
  resultsSupport: "Decisões, planos e páginas construídos com o seu próprio negócio.",
  freeTitle: "Comece grátis e descubra seu próximo passo.",
  freeSupport: "Três aulas abertas em cada formação.",
  modalitiesTitle: "Aprender, aplicar com orientação ou delegar.",
  modalitiesSupport: "Escolha quem executa em cada etapa — sem misturar educação e serviço no mesmo checkout.",
  modalitiesNote:
    "Valores de orientação e implantação são referências de atendimento. Verba de mídia, landing page e gestão mensal têm orçamento próprio.",
  aboutName: "Alexandre Feio",
  aboutLine: "Plataforma de educação, tecnologia, marketing e soluções digitais para pequenos negócios.",
  aboutSupport:
    "Competência profissional em desenvolvimento, tráfego pago e produto — apresentada pela plataforma, sem depender da exposição da imagem pessoal do fundador.",
  learnLabel: "APRENDER",
  learnCta: "Ver as formações",
  delegateLabel: "DELEGAR",
  delegateCta: "Conhecer a gestão",
  blogTitle: "Aprenda a atrair e converter mais clientes",
  blogSupport: "Conteúdos práticos sobre sites, tráfego pago e estratégias para melhorar seus resultados.",
  blogCta: "Ver todos os artigos",
} as const;

export const publicHomeMetadata = {
  title: "Educação e soluções digitais para pequenos negócios",
  description:
    "Alexandre Feio: plataforma de cursos, aulas práticas e soluções profissionais de tráfego, páginas e mensuração para pequenos negócios.",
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
