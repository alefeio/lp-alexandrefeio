import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, Layers3 } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { PortfolioCard } from "@/components/portfolio/PortfolioCard";
import { portfolioCategories, portfolioProjects } from "@/data/portfolio";
import { siteConfig } from "@/data/site-config";
import { buttonClass, navigationLinkClass } from "@/lib/button-styles";

const title = "Portfólio de projetos | Alexandre Feio";
const description = "Conheça 16 projetos desenvolvidos por Alexandre Feio: sites, catálogos, sistemas de gestão, plataformas educacionais e comunidades. Tecnologia, produto digital e desenvolvimento web.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${siteConfig.url}/portfolio` },
  openGraph: { title, description, url: `${siteConfig.url}/portfolio`, type: "website", images: [{ url: "/media/portfolio/servsam.webp", alt: "Projeto SERVSAM, desenvolvido por Alexandre Feio" }] },
};

export default function PortfolioPage() {
  return (
    <>
      <section className="border-b border-border bg-background pb-12 pt-6 sm:pb-16 sm:pt-10">
        <Container>
          <Link href="/" className={navigationLinkClass("default", "gap-2 text-muted")}><ArrowLeft className="size-4" aria-hidden /> Voltar ao início</Link>
          <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.8fr)] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cta">Portfólio profissional</p>
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Tecnologia que resolve necessidades reais.</h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">Conheça soluções que desenvolvi, de sites que facilitam o atendimento a sistemas que organizam processos. Cada projeto mostra um problema, uma proposta e recursos concretos.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ServiceContactLink location="portfolio_hero">Conversar sobre meu projeto</ServiceContactLink>
                <a href="https://www.linkedin.com/in/alexandrefeio/" target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "gap-2")}><BriefcaseBusiness className="size-4" aria-hidden /> Perfil profissional <ArrowUpRight className="size-4" aria-hidden /></a>
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5 sm:p-6">
              <Layers3 className="size-7 text-cta" aria-hidden />
              <dl className="mt-5 grid grid-cols-2 gap-4">
                <div><dt className="text-sm text-muted">Projetos</dt><dd className="mt-1 text-4xl font-semibold tracking-tight">{portfolioProjects.length}</dd></div>
                <div><dt className="text-sm text-muted">Tipos de solução</dt><dd className="mt-1 text-4xl font-semibold tracking-tight">{portfolioCategories.length}</dd></div>
              </dl>
              <p className="mt-5 border-t border-border pt-4 text-sm leading-relaxed text-muted">Gestão de produto, desenvolvimento web, UX e entrega de soluções digitais.</p>
            </div>
          </div>
          <nav aria-label="Categorias do portfólio" className="mt-9 flex flex-wrap gap-2">
            {portfolioCategories.map(category => {
              const count = portfolioProjects.filter(project => project.category === category.id).length;
              return <a key={category.id} href={`#${category.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:border-cta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta">{category.name} <span className="text-xs tabular-nums text-muted">{count}</span></a>;
            })}
          </nav>
        </Container>
      </section>
      <div className="bg-surface py-12 sm:py-16">
        <Container className="space-y-16">
          {portfolioCategories.map(category => (
            <section key={category.id} id={category.id} aria-labelledby={`title-${category.id}`} className="scroll-mt-24">
              <div className="border-b border-border pb-4">
                <h2 id={`title-${category.id}`} className="text-2xl font-semibold tracking-tight sm:text-3xl">{category.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{category.description}</p>
              </div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {portfolioProjects.filter(project => project.category === category.id).map(project => <PortfolioCard key={project.id} project={project} />)}
              </div>
            </section>
          ))}
          <p className="text-sm leading-relaxed text-muted">As imagens são demonstrações de páginas públicas e registros do portfólio. As interfaces e disponibilidades dos projetos podem evoluir após a entrega; áreas privadas não são disponibilizadas por aqui.</p>
        </Container>
      </div>
      <section className="final-stage py-12 text-on-ink sm:py-16">
        <Container className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Vamos conversar?</h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-on-ink-muted">Se você procura uma solução para seu negócio ou alguém para integrar sua equipe de produto e tecnologia, posso apresentar melhor meu trabalho e entender a sua necessidade.</p>
          </div>
          <div className="flex flex-col gap-3">
            <ServiceContactLink location="portfolio_final" variant="inverted">Falar com Alexandre</ServiceContactLink>
            <a href="https://www.linkedin.com/in/alexandrefeio/" target="_blank" rel="noopener noreferrer" className={navigationLinkClass("on-ink", "justify-center gap-2")}>Conhecer minha trajetória <ArrowUpRight className="size-4" aria-hidden /></a>
          </div>
        </Container>
      </section>
    </>
  );
}
