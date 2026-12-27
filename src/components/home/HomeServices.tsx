import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Globe, LayoutDashboard, Megaphone, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { navigationLinkClass } from "@/lib/button-styles";
import { emailHref } from "@/lib/contact";
import { siteConfig } from "@/data/site-config";

const solutions = [
  {
    id: "sites", Icon: Globe, title: "Sites e páginas de venda",
    outcome: "Uma presença profissional que facilita o contato.",
    description: "Sites institucionais, catálogos e páginas de divulgação, com visual cuidado, conteúdo claro e uma boa experiência no celular.",
    features: ["Apresente seus serviços", "Facilite pedidos de orçamento", "Prepare sua presença no Google"],
    serviceName: "site_essencial",
  },
  {
    id: "sistemas", Icon: LayoutDashboard, title: "Sistemas e automações",
    outcome: "Menos retrabalho. Mais controle da operação.",
    description: "Ferramentas feitas para a rotina da sua empresa, com funcionalidades pensadas para organizar processos e facilitar o trabalho.",
    features: ["Centralize informações", "Organize atendimentos e tarefas", "Automatize atividades repetitivas"],
    serviceName: "sistemas",
  },
  {
    id: "marketing", Icon: Megaphone, title: "Google Ads e tráfego pago",
    outcome: "Seja encontrado por quem procura seu serviço.",
    description: "Planejamento, implantação e acompanhamento de anúncios, com atenção ao caminho que leva do clique ao contato.",
    features: ["Campanhas com objetivo definido", "Mensuração das oportunidades", "Ajustes orientados pelos dados"],
    serviceName: "gestao_trafego",
  },
];

const projects = [
  {
    name: "SERVSAM", category: "Site institucional e gestão",
    description: "Portal de serviços com caminho direto para orçamento e sistema de gestão em fase piloto.",
    src: "/media/projetos/servsam.webp", width: 800, height: 356,
    href: "https://servsam.vercel.app/",
  },
  {
    name: "EvolUSG", category: "Sistema sob medida",
    description: "Plataforma desenvolvida para apoiar a organização da rotina de elaboração de laudos obstétricos.",
    src: "/media/projetos/evolusg.webp", width: 800, height: 500,
    href: "https://evolusg.com.br/",
  },
];

export function HomeServices() {
  return (
    <section id="servicos" aria-labelledby="services-title" className="scroll-mt-24 bg-background py-14 sm:py-20">
      <Container>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cta">Soluções profissionais</p>
            <h2 id="services-title" className="mt-3 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">O que posso construir para sua empresa.</h2>
          </div>
          <p className="max-w-md text-base leading-relaxed text-muted">Cada empresa tem uma necessidade. Eu ajudo a encontrar a solução certa, sem exigir que você aprenda tecnologia para colocá-la em prática.</p>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {solutions.map(({ id, Icon, title, outcome, description, features, serviceName }) => (
            <article key={id} className="flex min-w-0 flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_16px_35px_-30px_rgba(15,23,42,.4)] sm:p-6">
              <div className="grid size-12 place-items-center rounded-xl bg-[#eef3ff] text-cta"><Icon className="size-6" aria-hidden /></div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-sm font-semibold">{outcome}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>
              <ul className="mt-5 flex-1 space-y-2 border-t border-border pt-4 text-sm">
                {features.map(feature => <li key={feature} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-cta" aria-hidden />{feature}</li>)}
              </ul>
              <ServiceContactLink location={`home_service_${id}`} serviceName={serviceName} variant="secondary" className="mt-6 w-full">Conversar sobre este serviço</ServiceContactLink>
              {id === "marketing" ? <TrackedLink href="/trafego-pago" event="cta_click" params={{cta_name:"home_trafego_escopo",cta_location:"home_service_marketing",destination_type:"internal"}} className="mt-3 text-center text-sm font-medium text-cta underline underline-offset-4">Ver escopo da gestão</TrackedLink> : null}
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function HomeProjects() {
  return (
    <section id="projetos" aria-labelledby="projects-title" className="scroll-mt-24 border-y border-border bg-white py-14 sm:py-20">
      <Container>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cta">Portfólio</p>
        <h2 id="projects-title" className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Projetos reais, necessidades diferentes.</h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">Conheça exemplos de soluções que desenvolvi. Você pode acessar as páginas públicas e entender como cada proposta foi aplicada.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {projects.map(project => (
            <article key={project.name} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-background">
              <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-[#eaf0fb]">
                <Image src={project.src} alt={`Página pública do projeto ${project.name}`} width={project.width} height={project.height} sizes="(max-width: 767px) 95vw, 50vw" className="h-full w-full object-contain"/>
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-cta">{project.category}</p>
                <h3 className="mt-2 text-xl font-semibold">{project.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{project.description}</p>
                <a href={project.href} target="_blank" rel="noopener noreferrer" className={navigationLinkClass("default", "mt-3 gap-2")}>Conhecer {project.name} <ArrowUpRight className="size-4" aria-hidden /></a>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-border bg-background p-5 sm:flex-row sm:items-center sm:justify-between">
          <div><h3 className="font-semibold">My Dress Belém</h3><p className="mt-1 text-sm text-muted">Catálogo digital de aluguel de vestidos com consulta pelo WhatsApp.</p></div>
          <a href="https://www.mydressbelem.com.br/" target="_blank" rel="noopener noreferrer" className={navigationLinkClass("default", "shrink-0 gap-2")}>Visitar catálogo <ArrowUpRight className="size-4" aria-hidden /></a>
        </div>
      </Container>
    </section>
  );
}

const steps = [
  ["Conversamos", "Entendo o que você oferece, como seus clientes chegam e o que precisa melhorar."],
  ["Definimos a solução", "Você recebe uma proposta de escopo, prazo e investimento antes de contratar."],
  ["Eu executo", "Cuido da implantação combinada e você acompanha e aprova as etapas."],
  ["Acompanhamos", "Conferimos a entrega e combinamos os ajustes e o suporte necessários."],
];

export function HomeServiceProcess() {
  return (
    <section id="como-funciona" aria-labelledby="process-title" className="scroll-mt-24 bg-background py-14 sm:py-20">
      <Container>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cta">Como funciona</p>
        <h2 id="process-title" className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Do primeiro contato à solução pronta.</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, copy], index) => (
            <li key={title} className="rounded-xl border border-border bg-white p-5">
              <span className="font-mono text-sm font-semibold text-cta">0{index + 1}</span>
              <h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
            </li>
          ))}
        </ol>
        <div id="empresas" className="mt-8 flex scroll-mt-24 flex-col gap-5 rounded-2xl bg-ink p-6 text-on-ink sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Sparkles className="mb-3 size-6 text-accent" aria-hidden />
            <h3 className="text-2xl font-semibold tracking-tight">Quer delegar a execução?</h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-on-ink-muted sm:text-base">Você não precisa comprar um curso, criar conta ou preencher um formulário para conversar comigo sobre seu projeto.</p>
          </div>
          <ServiceContactLink location="home_delegar" variant="inverted" className="shrink-0">Falar com Alexandre</ServiceContactLink>
        </div>
      </Container>
    </section>
  );
}

export function HomeContact() {
  const mailHref = emailHref();
  return (
    <section id="contato" aria-labelledby="home-contact-title" className="final-stage scroll-mt-24 py-14 text-on-ink sm:py-20">
      <Container className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Vamos conversar</p>
          <h2 id="home-contact-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Qual é o próximo passo do seu negócio?</h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-on-ink-muted">Conte sua ideia ou o problema que deseja resolver. Vamos entender juntos se um site, um sistema ou uma campanha faz sentido para você.</p>
          <p className="mt-4 text-sm text-on-ink-muted">Belém, Pará · Atendimento em todo o Brasil</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <ServiceContactLink location="home_contact" variant="inverted">Conversar no WhatsApp</ServiceContactLink>
          {mailHref ? <a className="break-all text-center text-sm text-on-ink underline underline-offset-4" href={mailHref}>{siteConfig.contact.email}</a> : null}
          <Link href="/trafego-pago#contato" className="inline-flex items-center justify-center gap-2 text-sm text-on-ink-muted underline underline-offset-4">Prefiro formulário <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </Container>
    </section>
  );
}
