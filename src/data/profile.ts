import { siteConfig } from "./site-config";

export const profile = {
  title: "Gestão de produto e liderança em tecnologia",
  linkedIn: "https://www.linkedin.com/in/alexandrefeio/",
  github: "https://github.com/alefeio",
  intro:
    "Criei esta plataforma para ensinar empreendedores a construir sites e atrair clientes. Em mais de dez anos em tecnologia, fui gerente de produto na Encibra, CTO da Second Chance Brasil e professor no Instituto Gustavo Hessel.",
};

export const experience = [
  {
    organization: "Instituto Gustavo Hessel (IGH)",
    role: "Docente de tecnologia",
    period: "jan/2026 – nov/2026",
    work: "Desenvolvi o site e o sistema acadêmico, da pré-matrícula ao controle de frequência. Também preparei materiais e ministrei aulas práticas de Programação Web, Social Media e IA para Empreendedores.",
  },
  {
    organization: "Encibra",
    role: "Gerente de Produto, Requisitos e Desenvolvimento",
    period: "jan/2024 – mai/2025",
    work: "Passei da análise de requisitos à gerência de produto. Como Product Owner, defini prioridades com as áreas de negócio, organizei o backlog e facilitei as práticas de Scrum. Depois, atuei no desenvolvimento front-end.",
  },
  {
    organization: "Second Chance Brasil",
    role: "CTO · meio período",
    period: "2023 – 2025",
    work: "Liderei a criação do aplicativo desde as primeiras decisões de produto e arquitetura. Estruturei o desenvolvimento com React Native, Node.js e NestJS, a integração contínua e a implantação na Railway.",
  },
  {
    organization: "Pravaler",
    role: "Analista de Sistemas Pleno · Front-end React",
    period: "2022",
    work: "Refatorei partes da plataforma de financiamento estudantil em componentes reutilizáveis. Participei de revisões de código e da integração do front-end com o back-end.",
  },
  {
    organization: "Bússola do Investidor",
    role: "Desenvolvedor front-end",
    period: "mar/2021 – jan/2022",
    work: "Participei da migração de um sistema em ASP.NET para React. Trabalhei no design system, na autenticação e na comunicação em tempo real via WebSocket.",
  },
  {
    organization: "Lobo Developers",
    role: "Desenvolvedor full stack",
    period: "ago/2018 – set/2019",
    work: "Desenvolvi um sistema de estoque, vendas e cadastro de clientes para uma rede de lojas, com integração fiscal para emissão de NF-e.",
  },
  {
    organization: "Gabinete do vereador Celsinho Sabino",
    role: "Marketing e tecnologia",
    period: "jul/2016 – jul/2017",
    work: "Desenvolvi e mantive os canais web de comunicação institucional e coordenei ações de marketing digital.",
  },
  {
    organization: "Propagação Digital",
    role: "Fundador",
    period: "Fundada em 2014",
    work: "Fundei a agência e atendi mais de 50 clientes de diferentes segmentos com sites, sistemas, landing pages, SEO e gestão de tráfego pago.",
  },
];

export const featuredProjects = [
  {
    name: "Instituto Gustavo Hessel",
    field: "Gestão acadêmica",
    image: "/media/sobre/igh.webp",
    href: "https://institutogustavohessel.com.br/",
    work: "Criei o catálogo de cursos e a pré-matrícula por horário. Quando uma turma lota, o candidato pode entrar na lista de espera.",
  },
  {
    name: "evolUSG",
    field: "Saúde digital",
    image: "/media/sobre/evolusg.webp",
    href: "https://evolusg.com.br/",
    work: "Desenvolvi um sistema que ajuda o médico a organizar a biometria fetal e os dados de Doppler ao elaborar laudos obstétricos.",
  },
  {
    name: "SERVSAM",
    field: "Gestão de serviços",
    image: "/media/sobre/servsam.webp",
    href: "https://servsam.vercel.app/",
    work: "Construí o portal de serviços e um sistema de gestão em fase piloto que reúne orçamentos, ordens de serviço e agendamentos.",
  },
];

export type Project = { name: string; work: string; href?: string };

export const projects: Project[] = [
  {
    name: "My Dress Belém",
    work: "Organizei o catálogo de vestidos por cor e modelo, com consulta de disponibilidade pelo WhatsApp.",
    href: "https://www.mydressbelem.com.br/",
  },
  {
    name: "Alexandre Feio",
    work: "Criei esta plataforma de cursos e serviços, com aulas gratuitas, compra online e área de estudos.",
    href: siteConfig.url,
  },
  {
    name: "Methodus · Exercícios",
    work: "Desenvolvi o ambiente de prática de leitura dinâmica e memorização.",
    href: "https://methodusexercicios.com.br/",
  },
  {
    name: "Methodus · Curso online",
    work: "Construí a plataforma de cadastro e acesso dos alunos ao curso Leitura Dinâmica 4.0.",
    href: "https://ld4.methoduscursosonline.com.br/",
  },
];

// Somente páginas públicas disponíveis recebem link. Cada entrega da Methodus é um projeto.
export const otherProjects: Project[] = [
  {
    name: "Nina Trajes",
    work: "Desenvolvi a vitrine de aluguel de vestidos com agendamento de prova em domicílio pelo WhatsApp.",
    href: "https://ninatrajes.com.br/",
  },
  {
    name: "D’Hages Turismo",
    work: "Reuni os destinos, as datas de saída, as reservas de excursões e os pedidos de fretamento para grupos.",
    href: "https://www.dhagesturismo.com.br/",
  },
  {
    name: "Romaria Fluvial Muiraquitã",
    work: "Criei a página de reservas por lote para a Romaria Fluvial do Círio de Nazaré, em Belém.",
    href: "https://romariafluvial.com.br/",
  },
  {
    name: "Livre de Multas",
    work: "Desenvolvi uma página que orienta o motorista a encaminhar a notificação de trânsito ao advogado.",
    href: "https://livredemultasoficial.com.br/",
  },
  {
    name: "Machado Advogados Associados",
    work: "Organizei a apresentação da equipe, das áreas de atuação e dos artigos jurídicos do escritório.",
    href: "https://www.machadoeassociados.adv.br/",
  },
  {
    name: "Pereira de Sousa Advocacia",
    work: "Criei páginas por área jurídica e um formulário em que o visitante indica o assunto da consulta.",
    href: "https://www.pereiradesousaescritorio.com.br/",
  },
  {
    name: "Instituto Nova Ágora de Cidadania",
    work: "Desenvolvi um catálogo de cursos de tecnologia com busca por tema, carga horária e acesso às inscrições.",
    href: "https://inacbrasilia.com.br/",
  },
  {
    name: "Nova Vida · Igreja do Renascimento",
    work: "Criei o site institucional com a história da igreja, os horários de culto e orientações para a primeira visita.",
  },
  {
    name: "Ora Ora",
    work: "Desenvolvi uma comunidade em que a pessoa ora por alguém antes de publicar seu próprio pedido de oração.",
  },
];
