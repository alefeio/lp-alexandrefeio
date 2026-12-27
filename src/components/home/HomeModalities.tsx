import { AcquisitionLink } from "@/components/analytics/AcquisitionLink";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { Container } from "@/components/ui/Container";
import { buttonClass } from "@/lib/button-styles";
import { publicHomeCopy } from "@/lib/home/public-home";

const modalities = [
  {
    id: "aprender",
    label: publicHomeCopy.learnLabel,
    title: "Aprender no meu ritmo",
    body: "Curso completo com aulas práticas aplicadas ao seu negócio. Três aulas gratuitas para começar.",
    cta: { label: "Ver as formações", href: "#formacoes", event: "home_course_path_click" as const, ctaName: "modalidade_aprender" },
  },
  {
    id: "orientacao",
    label: "APLICAR COM ORIENTAÇÃO",
    title: "Aplicar com orientação",
    body: "Se você prefere executar, pode solicitar uma orientação e revisão de um plano de tráfego pago.",
    cta: {
      label: "Solicitar orientação",
      href: "/trafego-pago?modalidade=aplicar-orientacao#contato",
      event: "service_from_course_click" as const,
      ctaName: "modalidade_orientacao",
    },
  },
  {
    id: "delegar",
    label: publicHomeCopy.delegateLabel,
    title: "Delegar a implantação",
    body: "Eu cuido da execução. Você recebe uma proposta personalizada e acompanha a entrega.",
    cta: {
      label: "Solicitar implantação",
      href: "/trafego-pago?modalidade=delegar-implantacao#contato",
      event: "service_from_course_click" as const,
      ctaName: "modalidade_delegar",
    },
  },
] as const;

export function HomeModalities() {
  return (
    <section id="modalidades" className="scroll-mt-24 border-b border-border py-10 sm:py-12">
      <Container>
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Como avançar</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{publicHomeCopy.modalitiesTitle}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted">{publicHomeCopy.modalitiesSupport}</p>
        </div>
        <div className="mt-6 grid gap-3 lg:grid-cols-3">
          {[modalities[2], modalities[1], modalities[0]].map((item) => (
            <article key={item.id} className={`flex min-h-full flex-col rounded-xl border p-5 ${item.id === "delegar" ? "border-cta/40 bg-[#eef3ff]" : "border-border bg-surface"}`}>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-cta">{item.label}</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{item.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{item.body}</p>
              <p className="mt-5">
                {item.id === "delegar" ? <ServiceContactLink location="home_modalidade_delegar" serviceName="delegar_implantacao">Conversar sobre seu projeto</ServiceContactLink> : null}
                <AcquisitionLink
                  className={item.id === "delegar" ? "mt-3 block text-sm font-medium underline underline-offset-4" : buttonClass("secondary")}
                  href={item.cta.href}
                  event={item.cta.event}
                  payload={{ cta_name: item.cta.ctaName, scenario: item.id }}
                >
                  {item.id === "delegar" ? "Solicitar por formulário" : item.cta.label}
                </AcquisitionLink>
              </p>
            </article>
          ))}
        </div>
        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted">{publicHomeCopy.modalitiesNote}</p>
      </Container>
    </section>
  );
}
