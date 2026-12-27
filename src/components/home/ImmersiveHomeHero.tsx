"use client";

import { useEffect } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUpRight, Check, Globe, LayoutDashboard, Megaphone } from "lucide-react";
import { AcquisitionLink } from "@/components/analytics/AcquisitionLink";
import { Container } from "@/components/ui/Container";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { navigationLinkClass } from "@/lib/button-styles";
import { trackEvent } from "@/lib/analytics";
import { publicHomeCopy } from "@/lib/home/public-home";

const capabilities = [
  { Icon: Globe, label: "Sites e páginas" },
  { Icon: LayoutDashboard, label: "Sistemas sob medida" },
  { Icon: Megaphone, label: "Google Ads e campanhas" },
];

export function ImmersiveHomeHero() {
  useEffect(() => {
    trackEvent("home_highlight_view", {
      highlight_id: "servicos", highlight_position: "1", cta_name: "hero_view",
    });
  }, []);

  return (
    <section aria-labelledby="home-hero-title" className="relative isolate overflow-hidden border-b border-border bg-surface">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#dfe9ff_0%,transparent_58%)]" />
      <Container className="grid items-center gap-8 py-9 sm:gap-10 sm:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:gap-12 lg:py-16">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-foreground">
            <span className="size-2 rounded-full bg-cta" aria-hidden />
            Tecnologia e marketing para empresas
          </p>
          <h1 id="home-hero-title" className="mt-5 max-w-2xl text-[clamp(2.3rem,5.1vw,3.9rem)] font-semibold leading-[1.04] tracking-[-0.045em]">
            Mais oportunidades para seu negócio. <span className="text-cta">Da tecnologia, eu cuido.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            {publicHomeCopy.support} Do planejamento à entrega, você conversa diretamente comigo.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
            {capabilities.map(({ Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-2 text-sm font-medium">
                <Icon className="size-4 text-cta" aria-hidden /> {label}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <ServiceContactLink location="home_hero" hero className="w-full sm:w-auto">
              {publicHomeCopy.primaryCta}
            </ServiceContactLink>
            <AcquisitionLink href="#servicos" event="home_highlight_click" payload={{ highlight_id: "servicos", highlight_position: "1", cta_name: "hero_servicos_solucoes" }} onNavigate={() => trackEvent("cta_click", { cta_name: "hero_servicos_solucoes", cta_location: "home_hero", destination_type: "anchor" })} className={navigationLinkClass("default", "justify-center gap-2 sm:justify-start")}>
              {publicHomeCopy.secondaryCta}<ArrowDown className="size-4" aria-hidden />
            </AcquisitionLink>
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Check className="size-4 shrink-0 text-cta" aria-hidden /> Sem cadastro. Conte o que seu negócio precisa.</p>
        </div>
        <figure className="relative min-w-0 rounded-[1.7rem] border border-[#d3e0f8] bg-[#edf3ff] p-4 sm:p-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_18px_45px_-24px_rgba(15,23,42,.5)]">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
              <div aria-hidden className="flex gap-1"><i className="size-2 rounded-full bg-slate-300"/><i className="size-2 rounded-full bg-slate-300"/><i className="size-2 rounded-full bg-slate-300"/></div>
              <span className="truncate text-[0.68rem] font-medium text-muted">Projeto desenvolvido · SERVSAM</span>
            </div>
            <Image src="/media/projetos/servsam.webp" alt="Página institucional da SERVSAM, projeto de site com apresentação dos serviços e botão de orçamento" width={800} height={356} preload sizes="(max-width: 1023px) 90vw, 42vw" className="h-auto w-full"/>
          </div>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-stretch gap-3 sm:gap-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <Image src="/media/projetos/evolusg.webp" alt="Tela pública de apresentação da plataforma EvolUSG" width={800} height={500} sizes="(max-width: 1023px) 45vw, 20vw" className="h-auto w-full"/>
              <p className="px-3 py-2 text-xs font-semibold">EvolUSG · sistema</p>
            </div>
            <div className="flex min-w-0 flex-col justify-between rounded-xl bg-ink p-3 text-on-ink sm:p-4">
              <div className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
                <Image src="/alexandre.jpg" alt="" width={48} height={48} className="size-10 shrink-0 rounded-full object-cover object-top sm:size-12"/>
                <div className="min-w-0"><p className="text-xs font-semibold sm:text-sm">Alexandre Feio</p><p className="mt-1 text-[0.66rem] leading-snug text-on-ink-muted sm:text-xs">Responsável pelo projeto</p></div>
              </div>
              <p className="mt-3 text-xs leading-snug text-on-ink-muted sm:text-sm">Design, desenvolvimento e estratégia no mesmo projeto.</p>
            </div>
          </div>
          <figcaption className="mt-4 flex items-center justify-between gap-3 text-xs font-medium text-muted">
            <span>Imagens de projetos reais · páginas públicas</span>
            <a href="#projetos" className="inline-flex shrink-0 items-center gap-1 text-cta underline underline-offset-4">Ver projetos <ArrowUpRight className="size-3" aria-hidden /></a>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
