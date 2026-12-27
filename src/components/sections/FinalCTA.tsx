import { Suspense } from "react";
import { finalCtaContent } from "@/data/home";
import type { Service } from "@/types/content";
import { LeadForm } from "@/components/sections/LeadForm";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { Container } from "@/components/ui/Container";

export function FinalCTA({
  selectedService,
  initialObjective,
  title = finalCtaContent.title,
  description = finalCtaContent.description,
  microcopy = finalCtaContent.microcopy,
  submitLabel,
  directContact = false,
}: {
  selectedService?: Service;
  initialObjective?: string | null;
  title?: string;
  description?: string;
  microcopy?: string;
  submitLabel?: string;
  directContact?: boolean;
}) {
  const formKey = `${selectedService?.id ?? "contato"}:${initialObjective ?? "none"}`;

  return (
    <section id="contato" aria-labelledby="contato-titulo" className="final-stage scroll-mt-36 text-on-ink">
      <Container className="grid gap-8 py-16 sm:py-20 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-center lg:gap-12">
        <div>
          <h2 id="contato-titulo" className="text-[1.85rem] font-semibold leading-[1.15] tracking-tight text-on-ink sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-on-ink-muted sm:text-lg">{description}</p>
          <p className="mt-6 text-sm text-on-ink-muted sm:text-base">{microcopy}</p>
          {directContact ? <ServiceContactLink location="trafego_contato" variant="inverted" className="mt-6 w-full sm:w-auto">Conversar no WhatsApp</ServiceContactLink> : null}
          <div aria-hidden="true" className="mt-8 hidden h-px w-24 bg-gradient-to-r from-cta to-transparent lg:block" />
        </div>
        <Suspense fallback={<div className="min-h-64 rounded-2xl border border-on-ink/15 bg-on-ink/5" aria-hidden />}>
          <LeadForm
            key={formKey}
            selectedService={selectedService}
            initialObjective={initialObjective}
            submitLabel={submitLabel}
          />
        </Suspense>
      </Container>
    </section>
  );
}
