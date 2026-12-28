export const portfolioCategories = [
  { id: "catalogos", name: "Catálogos e reservas", description: "Experiências que ajudam clientes a escolher e entrar em contato." },
  { id: "captacao", name: "Captação de clientes", description: "Sites que transformam uma necessidade em um caminho claro para o atendimento." },
  { id: "educacao", name: "Educação digital", description: "Ambientes para descobrir, adquirir e praticar conhecimentos." },
  { id: "gestao", name: "Sistemas de gestão", description: "Plataformas para organizar informações e tornar o trabalho mais prático." },
  { id: "comunidades", name: "Comunidades", description: "Presença digital com foco em acolhimento, informação e participação." },
] as const;

export type PortfolioCategory = (typeof portfolioCategories)[number]["id"];

export type PortfolioProject = {
  id: string;
  name: string;
  category: PortfolioCategory;
  type: string;
  description: string;
  highlights: readonly string[];
  image: string;
  imageAlt: string;
  domain: string;
  href: string | null;
  status?: string;
  note?: string;
};

export const portfolioProjects = [
  {
    id: "my-dress", name: "My Dress Belém", category: "catalogos", type: "Catálogo digital",
    description: "Vitrine de aluguel de vestidos que facilita a escolha de modelos e o contato direto com a loja para consultar disponibilidade.",
    highlights: ["Catálogo por cor", "Detalhes das peças", "WhatsApp por vestido"],
    image: "/media/portfolio/my-dress.webp", imageAlt: "Vitrine de modelos de vestidos de festa",
    domain: "mydressbelem.com.br", href: "https://www.mydressbelem.com.br/",
  },
  {
    id: "nina-trajes", name: "Nina Trajes", category: "catalogos", type: "Site e catálogo",
    description: "Uma vitrine elegante de vestidos para aluguel em Belém, com modelos organizados, detalhes ampliados e contato para consultar disponibilidade.",
    highlights: ["Catálogo visual", "Visualização ampliada", "Contato direto"],
    image: "/media/portfolio/nina-trajes.webp", imageAlt: "Vitrine de vestidos da Nina Trajes",
    domain: "ninatrajes.com.br", href: "https://ninatrajes.com.br/",
  },
  {
    id: "dhages", name: "D’ Hages Turismo", category: "catalogos", type: "Portal de turismo",
    description: "Portal de destinos, excursões e fretamento que facilita a consulta de datas, pacotes e pedidos de orçamento para grupos.",
    highlights: ["Destinos e pacotes", "Consulta de datas", "Orçamento de fretamento"],
    image: "/media/portfolio/dhages.webp", imageAlt: "Ficha de destino e pacote turístico com opção de reserva",
    domain: "dhagesturismo.com.br", href: "https://www.dhagesturismo.com.br/",
  },
  {
    id: "romaria", name: "Romaria Fluvial Muiraquitã", category: "catalogos", type: "Site de evento",
    description: "Página da experiência fluvial do Círio de Nazaré, com informações de embarque, horários, lotes e caminho para reservas quando disponíveis.",
    highlights: ["Informações do evento", "Lotes", "Reservas"],
    image: "/media/portfolio/romaria.webp", imageAlt: "Ficha de lote de embarque da Romaria Fluvial",
    domain: "romariafluvial.com.br", href: "https://romariafluvial.com.br/",
  },
  {
    id: "livre-de-multas", name: "Livre de Multas", category: "captacao", type: "Site de atendimento jurídico",
    description: "Página que orienta quem recebeu uma autuação de trânsito e facilita o envio da notificação para o atendimento jurídico.",
    highlights: ["Comunicação de serviços", "Jornada de atendimento", "Contato por WhatsApp"],
    image: "/media/portfolio/livre-de-multas.webp", imageAlt: "Página inicial explicando a análise de multas de trânsito",
    domain: "livredemultasoficial.com.br", href: "https://livredemultasoficial.com.br/",
  },
  {
    id: "machado", name: "Machado Advogados Associados", category: "captacao", type: "Site institucional",
    description: "Apresentação da equipe, áreas de atuação e conteúdo jurídico, com caminho claro para o primeiro contato com o escritório.",
    highlights: ["Equipe profissional", "Áreas de atuação", "Conteúdo jurídico"],
    image: "/media/portfolio/machado.webp", imageAlt: "Perfis profissionais exibidos no site do escritório",
    domain: "machadoeassociados.adv.br", href: "https://www.machadoeassociados.adv.br/",
  },
  {
    id: "pereira-de-sousa", name: "Pereira de Sousa Advocacia", category: "captacao", type: "Site institucional e blog",
    description: "Site que permite ao visitante encontrar a área jurídica correspondente à sua necessidade, consultar artigos e explicar o assunto no contato.",
    highlights: ["Páginas de serviços", "Blog", "Formulário contextual"],
    image: "/media/portfolio/pereira-de-sousa.webp", imageAlt: "Áreas de atuação apresentadas no site de advocacia",
    domain: "pereiradesousaescritorio.com.br", href: "https://www.pereiradesousaescritorio.com.br/",
  },
  {
    id: "alexandre-feio", name: "Alexandre Feio", category: "educacao", type: "Plataforma própria",
    description: "Minha plataforma de serviços e formação digital, que conecta apresentação profissional, aulas gratuitas, catálogo de cursos, compra e ambiente de estudos.",
    highlights: ["Serviços digitais", "Educação on-line", "Jornada de compra"],
    image: "/media/portfolio/alexandre-feio.webp", imageAlt: "Página pública da plataforma Alexandre Feio",
    domain: "alexandrefeio.com.br", href: "https://alexandrefeio.com.br/",
  },
  {
    id: "inac", name: "Instituto Nova Ágora de Cidadania", category: "educacao", type: "Portal educacional · INAC Brasília",
    description: "Vitrine de formações em tecnologia que apresenta temas, carga horária e informações para a inscrição em cursos.",
    highlights: ["Catálogo de cursos", "Informações de formação", "Inscrição"],
    image: "/media/portfolio/inac.webp", imageAlt: "Catálogo de cursos de computação e criação de jogos",
    domain: "inacbrasilia.com.br", href: "https://inacbrasilia.com.br/",
  },
  {
    id: "methodus-exercicios", name: "Methodus · Exercícios", category: "educacao", type: "Ambiente de prática",
    description: "Plataforma de exercícios para alunos praticarem leitura dinâmica e memorização em um ambiente de treino com acesso individual.",
    highlights: ["Leitura dinâmica", "Memorização", "Acesso do aluno"],
    image: "/media/portfolio/methodus-exercicios.webp", imageAlt: "Tela de acesso ao ambiente de exercícios Methodus",
    domain: "methodusexercicios.com.br", href: "https://methodusexercicios.com.br/",
    note: "O ambiente de exercícios exige acesso de aluno.",
  },
  {
    id: "methodus-cursos", name: "Methodus · Cursos Online", category: "educacao", type: "Plataforma de ensino",
    description: "Ambiente de acesso ao curso Leitura Dinâmica 4.0, com cadastro e retorno dos alunos à formação por e-mail e senha.",
    highlights: ["Curso on-line", "Cadastro", "Área do aluno"],
    image: "/media/portfolio/methodus-cursos.webp", imageAlt: "Tela de acesso ao curso Leitura Dinâmica 4.0",
    domain: "ld4.methoduscursosonline.com.br", href: "https://ld4.methoduscursosonline.com.br/",
    note: "O conteúdo do curso exige acesso de aluno.",
  },
  {
    id: "servsam", name: "SERVSAM", category: "gestao", type: "Site institucional e gestão",
    description: "Portal de serviços técnicos com caminho para orçamento e sistema de gestão para organizar orçamentos, ordens de serviço e agendamentos.",
    highlights: ["Site de serviços", "Orçamentos", "Ordens de serviço"],
    image: "/media/portfolio/servsam.webp", imageAlt: "Página pública dos serviços técnicos da SERVSAM",
    domain: "servsam.vercel.app", href: "https://servsam.vercel.app/",
    status: "Sistema em fase piloto",
  },
  {
    id: "evolusg", name: "EvolUSG", category: "gestao", type: "Saúde digital · sistema sob medida",
    description: "Sistema de apoio à organização da biometria fetal e dados de Doppler durante o trabalho de elaboração de laudos obstétricos.",
    highlights: ["Biometria fetal", "Dados de Doppler", "Fluxo de elaboração de laudos"],
    image: "/media/portfolio/evolusg.webp", imageAlt: "Apresentação pública da plataforma de ultrassonografia EvolUSG",
    domain: "evolusg.com.br", href: "https://evolusg.com.br/",
    note: "A área de trabalho médica é privada.",
  },
  {
    id: "igh", name: "Instituto Gustavo Hessel", category: "gestao", type: "IGH · gestão acadêmica",
    description: "Site institucional e gestão acadêmica, com catálogo, pré-matrículas, escolha de turmas, lista de espera, frequência e quadro de atividades.",
    highlights: ["Catálogo e pré-matrícula", "Gestão de turmas", "Organização acadêmica"],
    image: "/media/portfolio/igh.webp", imageAlt: "Interface pública de inscrição em turmas do Instituto Gustavo Hessel",
    domain: "institutogustavohessel.com.br", href: "https://institutogustavohessel.com.br/",
    status: "Projeto realizado",
    note: "Desenvolvido durante meu vínculo com o IGH, encerrado em novembro de 2026.",
  },
  {
    id: "nova-vida", name: "Nova Vida · Igreja do Renascimento", category: "comunidades", type: "Site institucional",
    description: "Site de acolhimento para apresentar a igreja, sua missão, programação de cultos e encontros e informações de localização.",
    highlights: ["Missão da comunidade", "Programação", "Informações para visitantes"],
    image: "/media/portfolio/nova-vida.webp", imageAlt: "Página institucional da Nova Vida",
    domain: "anovavida.com.br", href: "https://www.anovavida.com.br/",
  },
  {
    id: "ora-ora", name: "Ora Ora", category: "comunidades", type: "Plataforma comunitária",
    description: "Produto digital de oração com reciprocidade. A proposta conecta pedidos e intercessão em uma experiência centrada no cuidado, com atenção à privacidade.",
    highlights: ["Reciprocidade", "Experiência de participação", "Privacidade e moderação"],
    image: "/media/portfolio/ora-ora.webp", imageAlt: "Representação conceitual da marca e da regra de participação do Ora Ora",
    domain: "oraora.ia.br", href: null,
    status: "Em desenvolvimento",
    note: "Projeto em evolução; demonstração pública ainda não disponível.",
  },
] as const satisfies readonly PortfolioProject[];

const featuredIds = ["servsam", "evolusg", "my-dress"] as const;
export const featuredPortfolioProjects = featuredIds.map(id => portfolioProjects.find(project => project.id === id)!);
