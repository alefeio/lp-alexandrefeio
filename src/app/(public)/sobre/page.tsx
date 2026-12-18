import type { Metadata } from "next";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, Mail, MapPin } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { ContactLink } from "@/components/ui/ContactLink";
import { Container } from "@/components/ui/Container";
import { experience, featuredProjects, otherProjects, profile, projects, type Project } from "@/data/profile";
import { siteConfig } from "@/data/site-config";
import { buttonClass } from "@/lib/button-styles";
import { ProfileActions } from "./ProfileActions";
import "./print.css";

const title = `${siteConfig.name} | ${profile.title}`;
const description =
  "Conheça a trajetória de Alexandre Feio como gerente de produto, CTO, desenvolvedor e professor em Belém. Veja projetos, formação e experiências profissionais.";
const url = `${siteConfig.url}/sobre`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: { type: "profile", title, description, url, locale: siteConfig.seo.locale, siteName: siteConfig.name },
  twitter: { card: "summary_large_image", title, description },
};

const profilePage = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url,
  name: title,
  inLanguage: "pt-BR",
  mainEntity: {
    "@type": "Person",
    "@id": `${siteConfig.url}/#person`,
    name: siteConfig.name,
    alternateName: siteConfig.fullName,
    sameAs: [profile.linkedIn, profile.github],
    knowsAbout: ["Gestão de produtos digitais", "Liderança técnica", "Desenvolvimento de software", "Marketing digital"],
  },
};

const markers = [
  { value: "10+", label: "anos em tecnologia" },
  { value: "50+", label: "clientes na Propagação Digital" },
  { value: featuredProjects.length + projects.length + otherProjects.length, label: "projetos no portfólio" },
];

const heading = "text-3xl leading-tight font-semibold tracking-[-0.04em] sm:text-4xl";
const eyebrow = "mb-3 text-xs font-semibold tracking-[0.16em] text-cta uppercase";
const external = { target: "_blank", rel: "noopener noreferrer" };

function ProfileIntro() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-on-ink print:bg-white print:text-ink">
        <Image
          src="/media/editorial/hero-servicos.jpg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="-z-20 object-cover object-[65%_55%] print:hidden"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/85 to-ink/25 max-md:bg-ink/50 print:hidden" />
        <Container className="py-14 sm:py-20 lg:py-24 print:py-0">
          <div className="flex items-center gap-2 text-sm font-medium text-on-ink-muted print:hidden">
            <MapPin className="size-4" aria-hidden="true" /> {siteConfig.location.short}
          </div>
          <h1 className="mt-4 text-[clamp(2.45rem,7vw,5.25rem)] leading-none font-semibold tracking-[-0.06em] print:mt-0">
            <span className="print:hidden">{siteConfig.name}<span className="text-accent" aria-hidden="true">.</span></span>
            <span className="hidden print:inline">{siteConfig.fullName}</span>
          </h1>
          <p className="mt-4 text-xl leading-tight font-medium tracking-tight sm:text-2xl print:mt-1">{profile.title}</p>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg print:mt-2 print:max-w-none">
            {profile.intro}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-6 print:hidden">
            <a href="#projetos" className={buttonClass("primary", "gap-3")}>
              Ver projetos <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            <a href="#experiencia" className="inline-flex min-h-12 items-center gap-2 text-sm font-medium hover:underline">
              <span>Experiência<span className="max-sm:sr-only"> profissional</span></span> <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
          <div className="mt-4 flex max-w-xl flex-wrap items-center gap-x-5 text-sm text-slate-200 print:hidden">
            <a className="inline-flex min-h-11 items-center gap-1 hover:underline" href={profile.linkedIn} {...external}>
              LinkedIn <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <a className="inline-flex min-h-11 items-center gap-1 hover:underline" href={profile.github} {...external}>
              GitHub <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <div className="flex w-full flex-wrap items-center gap-x-5 sm:w-auto sm:flex-1">
              <ProfileActions />
            </div>
          </div>
          <p className="mt-2 hidden print:block">
            {siteConfig.location.short} · <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a> ·{" "}
            <a href={profile.linkedIn}>LinkedIn</a> · <a href={profile.github}>GitHub</a> · <a href={url}>alexandrefeio.com.br/sobre</a>
          </p>
        </Container>
      </section>
      <div className="border-b border-border bg-surface print:hidden">
        <Container>
          <dl className="grid grid-cols-3 divide-x divide-border py-7 sm:py-9">
            {markers.map(({ value, label }) => (
              <div key={label} className="flex flex-col-reverse items-center justify-end gap-1 px-1 text-center sm:px-4 lg:flex-row-reverse lg:justify-center lg:gap-4 lg:text-left">
                <dt className="max-w-36 text-xs leading-snug text-muted sm:text-base">{label}</dt>
                <dd className="text-3xl font-semibold tracking-tight text-cta sm:text-4xl lg:text-5xl">{value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </div>
    </>
  );
}

function ProjectLinks({ items }: { items: Project[] }) {
  return (
    <ul className="grid gap-x-12 sm:grid-cols-2">
      {items.map(({ name, work, href }) => (
        <li key={name} className="border-t border-border py-5">
          <h3 className="font-semibold">
            {href ? (
              <a href={href} {...external} className="inline-flex items-center gap-1.5 hover:text-cta hover:underline">
                {name} <ArrowUpRight className="size-4 shrink-0 text-cta" aria-hidden="true" />
              </a>
            ) : name}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{work}</p>
        </li>
      ))}
    </ul>
  );
}

function Portfolio() {
  return (
    <section id="projetos" className="scroll-mt-16 py-14 sm:py-20" aria-labelledby="titulo-projetos">
      <Container>
        <p className={eyebrow}>Portfólio</p>
        <h2 id="titulo-projetos" className={heading}>Projetos selecionados</h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
          {featuredProjects.map(({ name, field, image, href, work }) => (
            <li key={name} className="group relative">
              <div className="relative aspect-[2.22] overflow-hidden rounded-xl border border-border bg-surface print:hidden">
                <Image
                  src={image}
                  alt=""
                  fill
                  sizes="(min-width: 1152px) 346px, (min-width: 768px) 31vw, 95vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
                />
              </div>
              <p className="mt-5 text-xs font-medium tracking-widest text-cta uppercase print:hidden">{field}</p>
              <h3 className="mt-1.5 text-xl font-semibold tracking-tight">
                <a href={href} {...external} className="flex items-center justify-between gap-1 after:absolute after:inset-0 group-hover:text-cta">
                  {name} <ArrowUpRight className="size-5 shrink-0 text-cta" aria-hidden="true" />
                </a>
              </h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{work}</p>
            </li>
          ))}
        </ul>
        <div className="mt-9">
          <ProjectLinks items={projects} />
          <details className="group border-y border-border print:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-cta hover:underline">
              <span className="group-open:hidden">Ver mais {otherProjects.length} projetos</span>
              <span className="hidden group-open:inline">Mostrar menos projetos</span>
              <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ProjectLinks items={otherProjects} />
          </details>
        </div>
      </Container>
    </section>
  );
}

function Career() {
  return (
    <section id="experiencia" className="scroll-mt-16 border-y border-border bg-surface py-14 sm:py-20" aria-labelledby="titulo-experiencia">
      <Container className="grid items-start gap-9 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 print:static">
          <p className={eyebrow}>Trajetória</p>
          <h2 id="titulo-experiencia" className={heading}>Experiência profissional</h2>
          <p className="mt-4 max-w-sm leading-relaxed text-muted print:hidden">{siteConfig.fullName}</p>
          <a href="#formacao" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-cta hover:underline print:hidden">
            Formação e competências <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </div>
        <ol className="ml-1 border-l border-border">
          {experience.map(({ organization, role, period, work }) => (
            <li key={organization} className="relative pb-9 pl-6 last:pb-0 sm:pl-8">
              <span aria-hidden="true" className="absolute top-2 left-0 size-2.5 -translate-x-[55%] rounded-full bg-cta ring-4 ring-blue-50 print:hidden" />
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="text-xl font-semibold tracking-tight">{organization}</h3>
                <p className="text-sm whitespace-nowrap text-muted tabular-nums">{period}</p>
              </div>
              <p className="mt-1 font-medium text-cta">{role}</p>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{work}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

const education = [
  ["Formação acadêmica", "Sistemas de Informação pela FAP/Estácio e Marketing pela mesma instituição (2018)."],
  ["Estudos de pós-graduação", "IA para Devs na Estácio e MBA em Social Media e Tráfego Pago na Faculdade Metropolitana."],
  ["Escola DNC", "Gestão de Dados com foco em Machine Learning (2025), Formação em Projetos (2024), Formação em Marketing (2023) e Gestão de Projetos (2022)."],
  ["Rocketseat", "Ignite Lab (2022), Ignite (2021) e GoStack (2020)."],
];

const skills = [
  ["Produto e gestão", "Roadmap, definição de MVP, requisitos, critérios de aceite, priorização de backlog, Scrum, Kanban, Jira e Trello."],
  ["Desenvolvimento", "React, Next.js, React Native, TypeScript, JavaScript, Angular, Node.js, NestJS, PHP, Laravel, REST, GraphQL e WebSocket."],
  ["Dados e infraestrutura", "PostgreSQL, Prisma, MySQL, MongoDB, Docker, Git, CI/CD, Railway e conhecimentos básicos de AWS."],
  ["Marketing e mensuração", "UX, SEO, Google Analytics 4, Google Tag Manager, Google Ads e Meta Ads."],
];

function Qualifications() {
  return (
    <section id="formacao" className="scroll-mt-16 py-14 sm:py-20" aria-label="Formação e competências">
      <Container className="grid gap-10 md:grid-cols-2 md:gap-16">
        {[{ name: "Formação", rows: education }, { name: "Competências", rows: skills }].map(({ name, rows }) => (
          <div key={name}>
            <h2 className={heading}>{name}</h2>
            <dl className="mt-6">
              {rows.map(([label, text]) => (
                <div key={label} className="border-t border-border py-4">
                  <dt className="font-semibold">{label}</dt>
                  <dd className="mt-1 text-[0.95rem] leading-relaxed text-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </Container>
    </section>
  );
}

export default function AboutPage() {
  return (
    <article id="perfil-profissional">
      <JsonLd data={profilePage} />
      <ProfileIntro />
      <Portfolio />
      <Career />
      <Qualifications />
      <section id="contato" className="scroll-mt-16 bg-ink py-14 text-on-ink sm:py-16">
        <Container className="grid items-center gap-7 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className={heading}>
              <span className="print:hidden">Vamos conversar?</span>
              <span className="hidden print:inline">Disponibilidade</span>
            </h2>
            <p className="mt-3 max-w-xl leading-relaxed text-on-ink-muted">
              Moro em Belém, no Pará. Estou aberto a projetos e oportunidades de trabalho remoto ou híbrido.
              Posso considerar uma mudança de cidade conforme a proposta.
            </p>
          </div>
          <div className="flex flex-col items-start gap-4 lg:items-center print:hidden">
            <ContactLink location="sobre_projeto" variant="inverted" className="gap-3">
              Falar sobre um projeto <ArrowRight className="size-4" aria-hidden="true" />
            </ContactLink>
            <a href={`mailto:${siteConfig.contact.email}`} className="inline-flex min-h-11 items-center gap-2 text-sm hover:underline">
              <Mail className="size-4" aria-hidden="true" /> {siteConfig.contact.email}
            </a>
          </div>
        </Container>
      </section>
    </article>
  );
}
