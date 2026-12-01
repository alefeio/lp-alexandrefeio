import { LESSON_01_SLUG } from "@/lib/learning/lesson-01";
import { TRAFFIC_COURSE_SLUG } from "@/lib/learning/course-experience";
import { SITE_LESSON_01_SLUG } from "@/lib/learning/site-ajuda-a-vender";
import { SITES_COURSE_SLUG } from "@/lib/learning/sites-course";

/**
 * Destaques da home — configuração centralizada (sem CMS nesta sprint).
 * Ordem = prioridade de apresentação; seleção manual no banner (sem autoplay).
 */
export type HomeHighlight = {
  id: string;
  category: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  courseSlug?: string;
  lessonSlug?: string;
  primaryCta: {
    label: string;
    href: string;
    event: "course_cta_click" | "home_course_path_click" | "service_from_course_click";
    ctaName: string;
  };
  secondaryCta?: {
    label: string;
    href: string;
    event: "course_free_start" | "home_course_path_click" | "service_from_course_click";
    ctaName: string;
  };
};

export const homeHighlights: readonly HomeHighlight[] = [
  {
    id: "trafego",
    category: "Formação",
    title: "Aprenda a transformar cliques em oportunidades.",
    description:
      "Tráfego Pago na Prática: planeje campanhas, leia os números e decida a próxima ação com os seus dados.",
    imageSrc: "/media/editorial/hero-trafego.jpg",
    imageAlt: "Mesa de trabalho com notebook exibindo painéis de campanha e análise de tráfego pago",
    courseSlug: TRAFFIC_COURSE_SLUG,
    lessonSlug: LESSON_01_SLUG,
    primaryCta: {
      label: "Conhecer Tráfego Pago",
      href: `/cursos/${TRAFFIC_COURSE_SLUG}`,
      event: "course_cta_click",
      ctaName: "hero_trafego_conhecer",
    },
    secondaryCta: {
      label: "Começar aula gratuita",
      href: `/aulas/${LESSON_01_SLUG}`,
      event: "course_free_start",
      ctaName: "hero_trafego_gratis",
    },
  },
  {
    id: "sites",
    category: "Formação",
    title: "Crie páginas que vão além da aparência.",
    description: "Sites que Convertem: da oferta clara à landing page publicada para o seu negócio.",
    imageSrc: "/media/editorial/hero-sites.jpg",
    imageAlt: "Estúdio com monitor mostrando estrutura de landing page em construção",
    courseSlug: SITES_COURSE_SLUG,
    lessonSlug: SITE_LESSON_01_SLUG,
    primaryCta: {
      label: "Conhecer Sites que Convertem",
      href: `/cursos/${SITES_COURSE_SLUG}`,
      event: "course_cta_click",
      ctaName: "hero_sites_conhecer",
    },
    secondaryCta: {
      label: "Começar aula gratuita",
      href: `/aulas/${SITE_LESSON_01_SLUG}`,
      event: "course_free_start",
      ctaName: "hero_sites_gratis",
    },
  },
  {
    id: "servicos",
    category: "Empresas",
    title: "Da estratégia à implantação.",
    description:
      "Aprenda no seu ritmo, aplique com orientação ou delegue a implantação da campanha — com a conta pertencente ao cliente.",
    imageSrc: "/media/editorial/hero-servicos.jpg",
    imageAlt: "Mesa de planejamento com materiais de campanha e indicadores para pequenos negócios",
    primaryCta: {
      label: "Ver modalidades",
      href: "#modalidades",
      event: "home_course_path_click",
      ctaName: "hero_servicos_modalidades",
    },
    secondaryCta: {
      label: "Solicitar implantação",
      href: "/trafego-pago?modalidade=delegar-implantacao#contato",
      event: "service_from_course_click",
      ctaName: "hero_servicos_contato",
    },
  },
] as const;

/**
 * Origem das fotografias editoriais usadas nas superfícies públicas desta entrega.
 * Autorização: ativos gerados sob demanda para a plataforma Alexandre Feio.
 * Não atribuímos exclusividade jurídica de stock de terceiros — não há licença
 * de banco de imagens externo comprovada nestes arquivos.
 */
export const homeMediaLicenses = [
  {
    file: "/media/editorial/hero-trafego.jpg",
    origin: "Ilustração editorial gerada para COM-OFFER-1 / UX-COM-1",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/hero-sites.jpg",
    origin: "Ilustração editorial gerada para COM-OFFER-1 / UX-COM-1",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/hero-servicos.jpg",
    origin: "Ilustração editorial gerada para COM-OFFER-1 / UX-COM-1",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/cover-trafego.jpg",
    origin: "Ilustração editorial gerada para COM-OFFER-1.1 / UX-COM-1.1",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/cover-sites.jpg",
    origin: "Ilustração editorial gerada para COM-OFFER-1.1 / UX-COM-1.1",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/landing-trafego-hero.jpg",
    origin: "Ilustração editorial gerada para COM-OFFER-1.1 / UX-COM-1.1",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/thumb-aula-trafego.jpg",
    origin: "Derivado de hero-trafego.jpg (mesma autorização)",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
  {
    file: "/media/editorial/thumb-aula-sites.jpg",
    origin: "Derivado de hero-sites.jpg (mesma autorização)",
    authorization: "Uso interno da plataforma Alexandre Feio (ativo original da entrega)",
  },
] as const;
