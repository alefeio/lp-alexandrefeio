import Image from "next/image";
import { FinalCTA } from "@/components/sections/FinalCTA";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { TrackedLink } from "@/components/ui/TrackedLink";
import {
  trafegoPagoService,
  trafegoScenarios,
  trafegoSolution,
  trafegoSteps,
} from "@/data/trafego-pago";
import { buttonClass, navigationLinkClass } from "@/lib/button-styles";

export function TrafegoPagoLanding({
  coursePriceLabel,
  initialObjective,
}: {
  coursePriceLabel?: string | null;
  initialObjective?: string | null;
}) {
  return (
    <>
      <section
        id="topo"
        aria-labelledby="trafego-titulo"
        className="relative isolate overflow-hidden bg-ink scroll-mt-36 py-4 text-on-ink sm:py-16 lg:min-h-[min(88vh,40rem)] lg:py-20"
      >
        <div className="absolute inset-0">
          <Image
            src="/media/editorial/landing-trafego-hero.jpg"
            alt="Ambiente profissional de planejamento de campanhas de tráfego pago"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(11,18,32,0.9)_0%,rgba(11,18,32,0.7)_50%,rgba(11,18,32,0.42)_100%)]" />
        </div>
        <Container className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(18rem,0.95fr)] lg:gap-14">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-on-ink">Implantação profissional</p>
            <h1
              id="trafego-titulo"
              className="mt-4 max-w-xl text-[2.05rem] font-semibold leading-[1.08] tracking-tight text-on-ink sm:text-5xl lg:text-[3.15rem]"
            >
              Gestão de Tráfego Pago para gerar oportunidades reais.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-on-ink-muted sm:text-lg">
              Escopo claro, entrega na conta do cliente e solicitação de proposta sem checkout automático.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:mt-8 sm:flex-row sm:items-center sm:gap-3">
              <ServiceContactLink location="trafego_hero" serviceName="delegar_implantacao" className="w-full sm:w-auto">
                Conversar no WhatsApp
              </ServiceContactLink>
              <TrackedLink
                href="#como-funciona"
                event="cta_click"
                params={{ cta_name: "trafego_como_funciona", cta_location: "trafego_hero", destination_type: "anchor" }}
                className={navigationLinkClass("on-ink")}
              >
                Ver escopo e entrega
              </TrackedLink>
            </div>
            <p className="mt-3 text-sm text-on-ink-muted">
              Sem cadastro. <TrackedLink href="?modalidade=delegar-implantacao#contato" event="service_interest" params={{service_name:"delegar_implantacao"}} className="underline underline-offset-4">Prefiro solicitar por formulário.</TrackedLink>
            </p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-on-ink/20 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
            <Image
              src="/media/editorial/cover-trafego.jpg"
              alt="Detalhe de painéis de campanha em notebook sobre mesa de trabalho"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>

      <Section id="problema" titleId="trafego-problema-titulo">
        <Container>
          <div className="max-w-2xl">
            <h2 id="trafego-problema-titulo" className="text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
              Gerar tráfego é só uma parte.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              A campanha perde força quando a página é lenta, a oferta não fica clara ou o contato que chegou não é medido.
            </p>
          </div>
          <ol className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
            {["Anúncio", "Página", "Contato", "Oportunidade"].map((step, index) => (
              <li key={step} className="flex items-center gap-4 text-lg font-semibold tracking-tight sm:text-xl">
                {index > 0 ? (
                  <span aria-hidden="true" className="hidden text-cta sm:inline">
                    →
                  </span>
                ) : null}
                <span className="font-mono text-sm text-cta sm:hidden">0{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section id="solucao" titleId="trafego-solucao-titulo">
        <Container>
          <div className="max-w-2xl">
            <h2 id="trafego-solucao-titulo" className="text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
              Escopo da implantação profissional.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              O trabalho principal é conduzir as campanhas. Site e landing page entram quando estão no caminho do resultado.
            </p>
          </div>
          <ul className="mt-10 border-t border-border">
            {trafegoSolution.map((item) => (
              <li key={item.title} className="grid gap-1 border-b border-border py-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-baseline sm:gap-8">
                <h3 className="text-lg font-semibold tracking-tight">{item.title}</h3>
                <p className="text-base leading-relaxed text-muted">{item.description}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section id="cenarios" titleId="trafego-cenarios-titulo">
        <Container>
          <h2 id="trafego-cenarios-titulo" className="max-w-2xl text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
            Dois pontos de partida.
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
            {trafegoScenarios.map((scenario) => (
              <article key={scenario.title} className="border-t border-cta pt-5">
                <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{scenario.title}</h3>
                <p className="mt-3 max-w-md text-base leading-relaxed text-muted">{scenario.description}</p>
                {scenario.title.includes("não está preparado") ? (
                  <p className="mt-5">
                    <TrackedLink
                      href="?modalidade=criar-site#contato"
                      event="service_interest"
                      params={{ service_name: "site_essencial" }}
                      className={buttonClass("secondary")}
                    >
                      Preciso de landing page
                    </TrackedLink>
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </Container>
      </Section>

      <Section id="como-funciona" titleId="trafego-processo-titulo">
        <Container>
          <h2 id="trafego-processo-titulo" className="max-w-2xl text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
            Entrega e acompanhamento.
          </h2>
          <ol className="process-track mt-12" data-active="true">
            {trafegoSteps.map((step) => (
              <li key={step.number} className="relative pl-10 lg:pl-0 lg:pt-10">
                <span className="absolute top-0 left-0 z-10 grid size-6 place-items-center rounded-full border border-cta bg-background font-mono text-[10px] text-cta lg:left-0">
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{step.description}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section id="modalidades" titleId="trafego-modalidades-titulo">
        <Container>
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Modalidades</p>
            <h2 id="trafego-modalidades-titulo" className="mt-3 text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
              Aprender, aplicar com orientação ou delegar.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              Educação e atendimento profissional no mesmo ecossistema — com escopos e contratações distintos.
            </p>
          </div>
          <div className="mt-10 grid gap-8 lg:grid-cols-3">
            <article className="border-t border-border pt-5">
              <h3 className="text-xl font-semibold tracking-tight">Aprender no meu ritmo</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Curso completo Tráfego Pago na Prática, com três aulas gratuitas. A formação completa é a única oferta educacional paga deste curso.
              </p>
              <p className="mt-4 text-sm font-medium">
                {coursePriceLabel ? `Formação completa · ${coursePriceLabel}` : "Consulte o preço da formação no curso"}
              </p>
              <p className="mt-5">
                <TrackedLink
                  href="/cursos/trafego-pago-na-pratica"
                  event="cta_click"
                  params={{ cta_name: "servico_aprender_curso", cta_location: "trafego_modalidades", destination_type: "internal" }}
                  className={buttonClass("secondary")}
                >
                  Ver o curso
                </TrackedLink>
              </p>
            </article>
            <article className="border-t border-border pt-5">
              <h3 className="text-xl font-semibold tracking-tight">Aplicar com orientação</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Curso completo, revisão de um plano e sessão de 60 minutos. Contratação por contato.
              </p>
              <p className="mt-4 text-sm font-medium">Referência do piloto: R$ 349</p>
              <p className="mt-5">
                <TrackedLink
                  href="?modalidade=aplicar-orientacao#contato"
                  event="service_interest"
                  params={{ service_name: "aplicar_orientacao" }}
                  className={buttonClass("secondary")}
                >
                  Solicitar orientação
                </TrackedLink>
              </p>
            </article>
            <article className="border-t border-border pt-5">
              <h3 className="text-xl font-semibold tracking-tight">Delegar a implantação</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Planejamento e implantação de campanha de Pesquisa na conta do cliente, com mensuração validada e publicação mediante aprovação.
              </p>
              <p className="mt-4 text-sm font-medium">Referência do piloto: R$ 1.490</p>
              <p className="mt-5">
                <TrackedLink
                  href="?modalidade=delegar-implantacao#contato"
                  event="service_interest"
                  params={{ service_name: "delegar_implantacao" }}
                  className={buttonClass("primary")}
                >
                  Solicitar implantação
                </TrackedLink>
              </p>
            </article>
          </div>
          <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">
            Verba de mídia, criação de landing page e gestão mensal têm orçamento próprio. Não é obrigatório comprar o curso para contratar serviços.
          </p>
        </Container>
      </Section>

      <Section id="por-que" titleId="trafego-porque-titulo">
        <Container className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Credenciais</p>
          <h2 id="trafego-porque-titulo" className="mt-3 text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
            Desenvolvimento, marketing e produto no mesmo olhar.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
            Anúncio e página são tratados juntos. Se a estrutura técnica atrapalha a campanha, o ajuste não precisa passar para outra pessoa.
          </p>
          <TrackedLink
            href="?modalidade=delegar-implantacao#contato"
            event="service_interest"
            params={{ service_name: "delegar_implantacao" }}
            className={buttonClass("primary", "mt-8 w-full sm:w-auto")}
          >
            Solicitar proposta
          </TrackedLink>
        </Container>
      </Section>

      <FinalCTA
        selectedService={trafegoPagoService}
        initialObjective={initialObjective}
        title="Vamos entender onde está o próximo gargalo da sua aquisição?"
        description="Converse diretamente comigo pelo WhatsApp. Se preferir deixar seus dados para retorno, use o formulário ao lado; a modalidade de interesse pode ser alterada antes do envio."
        directContact
        microcopy="Sem compromisso. Sem cobrança automática de serviços."
        submitLabel="Enviar contato"
      />
    </>
  );
}
