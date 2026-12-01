"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { AcquisitionLink } from "@/components/analytics/AcquisitionLink";
import { buttonClass, navigationLinkClass } from "@/lib/button-styles";
import { trackEvent } from "@/lib/analytics";
import { acquisitionAnalyticsPayload, type AcquisitionEvent } from "@/lib/learning/acquisition-analytics";
import { homeHighlights, type HomeHighlight } from "@/lib/home/home-highlights";
import { publicHomeCopy } from "@/lib/home/public-home";
import { cn } from "@/lib/cn";

const highlightLabels: Record<string, string> = {
  trafego: "Tráfego Pago na Prática",
  sites: "Sites que Convertem",
  servicos: "Soluções profissionais",
};

export function ImmersiveHomeHero() {
  const labelId = useId();
  const groupId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const active = homeHighlights[activeIndex] ?? homeHighlights[0];

  useEffect(() => {
    if (!active) return;
    trackEvent(
      "home_highlight_view",
      acquisitionAnalyticsPayload({
        highlight_id: active.id,
        highlight_position: String(activeIndex + 1),
        cta_name: "hero_view",
        course_slug: active.courseSlug,
        lesson_slug: active.lessonSlug,
      }),
    );
  }, [active, activeIndex]);

  if (!active) return null;

  function selectHighlight(index: number, highlight: HomeHighlight) {
    setActiveIndex(index);
    trackEvent(
      "home_highlight_select",
      acquisitionAnalyticsPayload({
        highlight_id: highlight.id,
        highlight_position: String(index + 1),
        cta_name: "hero_select",
        course_slug: highlight.courseSlug,
        lesson_slug: highlight.lessonSlug,
      }),
    );
  }

  function trackHighlightClick(ctaName: string, highlight: HomeHighlight = active) {
    trackEvent(
      "home_highlight_click",
      acquisitionAnalyticsPayload({
        highlight_id: highlight.id,
        highlight_position: String(activeIndex + 1),
        cta_name: ctaName,
        course_slug: highlight.courseSlug,
        lesson_slug: highlight.lessonSlug,
      }),
    );
  }

  return (
    <section
      aria-labelledby={labelId}
      className="relative isolate min-h-[min(100svh,56rem)] overflow-hidden bg-ink text-on-ink lg:min-h-[calc(100svh-4.5rem)]"
    >
      <div className="absolute inset-0">
        <Image
          src={active.imageSrc}
          alt={active.imageAlt}
          fill
          priority={activeIndex === 0}
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(11,18,32,0.88)_0%,rgba(11,18,32,0.62)_48%,rgba(11,18,32,0.34)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(11,18,32,0.55)_0%,transparent_42%)]" />
      </div>

      <div className="relative mx-auto flex min-h-[min(100svh,56rem)] w-full max-w-6xl flex-col justify-end gap-8 px-4 pb-10 pt-28 sm:px-6 lg:min-h-[calc(100svh-4.5rem)] lg:justify-center lg:pb-16 lg:pt-24">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-on-ink">{publicHomeCopy.brand}</p>
          <p className="mt-5 text-xs font-medium uppercase tracking-[0.16em] text-accent">{active.category}</p>
          <h1 id={labelId} className="mt-3 text-[2.15rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.35rem]">
            {active.title}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-on-ink-muted sm:text-lg">{active.description}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <AcquisitionLink
              className={buttonClass("primary", "w-full sm:w-auto")}
              href={active.primaryCta.href}
              event={active.primaryCta.event as AcquisitionEvent}
              payload={{
                highlight_id: active.id,
                highlight_position: String(activeIndex + 1),
                cta_name: active.primaryCta.ctaName,
                course_slug: active.courseSlug,
                lesson_slug: active.lessonSlug,
              }}
              onNavigate={() => trackHighlightClick(active.primaryCta.ctaName)}
            >
              {active.primaryCta.label}
            </AcquisitionLink>
            {active.secondaryCta ? (
              <AcquisitionLink
                className={navigationLinkClass("on-ink")}
                href={active.secondaryCta.href}
                event={active.secondaryCta.event as AcquisitionEvent}
                payload={{
                  highlight_id: active.id,
                  highlight_position: String(activeIndex + 1),
                  cta_name: active.secondaryCta.ctaName,
                  course_slug: active.courseSlug,
                  lesson_slug: active.lessonSlug,
                }}
                onNavigate={() => {
                  if (active.secondaryCta) trackHighlightClick(active.secondaryCta.ctaName);
                }}
              >
                {active.secondaryCta.label}
              </AcquisitionLink>
            ) : null}
          </div>
        </div>

        <div
          role="radiogroup"
          aria-labelledby={groupId}
          className="grid gap-3 sm:grid-cols-3"
        >
          <p id={groupId} className="sr-only">
            Escolha um destaque da plataforma
          </p>
          {homeHighlights.map((highlight, index) => {
            const selected = index === activeIndex;
            const optionId = `${groupId}-${highlight.id}`;
            return (
              <button
                key={highlight.id}
                id={optionId}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left transition-[border-color,background-color] duration-200 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  selected ? "border-on-ink/50 bg-on-ink/10" : "border-on-ink/20 bg-ink/30 hover:border-on-ink/40",
                )}
                onClick={() => selectHighlight(index, highlight)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "ArrowDown" && event.key !== "ArrowUp") {
                    return;
                  }
                  event.preventDefault();
                  const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
                  const next = (index + delta + homeHighlights.length) % homeHighlights.length;
                  const nextHighlight = homeHighlights[next];
                  if (!nextHighlight) return;
                  selectHighlight(next, nextHighlight);
                  queueMicrotask(() => document.getElementById(`${groupId}-${nextHighlight.id}`)?.focus());
                }}
              >
                <span className="block text-[0.7rem] font-medium uppercase tracking-[0.14em] text-on-ink-muted">
                  {highlight.category}
                </span>
                <span className="mt-1 block text-sm font-medium leading-snug text-on-ink">
                  {highlightLabels[highlight.id] ?? highlight.category}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
