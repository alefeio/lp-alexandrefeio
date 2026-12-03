import Image from "next/image";
import Link from "next/link";
import { AcquisitionLink } from "@/components/analytics/AcquisitionLink";
import { AddToCartButton } from "@/components/commerce/AddToCartButton";
import { CourseOfferPrice, courseOfferCtaLabel } from "@/components/commerce/CourseOfferPrice";
import { SitesPageVisual } from "@/components/course/CourseProductVisual";
import { Container } from "@/components/ui/Container";
import { buttonClass } from "@/lib/button-styles";
import type { CourseOfferPresentation } from "@/lib/commerce/course-price";
import { TRAFFIC_COURSE_SLUG } from "@/lib/learning/course-experience";
import { SITES_COURSE_SLUG } from "@/lib/learning/sites-course";
import { formatPriceCents } from "@/lib/learning/money";
import type { ReactNode } from "react";

const SITES_HERO_STEPS = ["Oferta", "Estrutura", "Copy", "Página publicada"] as const;

export function CourseHero({
  slug,
  eyebrow,
  title,
  support,
  riskNote,
  ownsAllPaid,
  hasPartialPurchase,
  courseOpen,
  courseId,
  paidLessonIds,
  firstFreeHref,
  priceLabel,
  priceOffer = null,
}: {
  slug: string;
  eyebrow: string;
  title: string;
  support: string;
  riskNote: string | null;
  ownsAllPaid: boolean;
  hasPartialPurchase: boolean;
  courseOpen: boolean;
  courseId: string;
  paidLessonIds: string[];
  firstFreeHref: string | null;
  priceLabel: string | null;
  priceOffer?: CourseOfferPresentation | null;
}) {
  const isTraffic = slug === TRAFFIC_COURSE_SLUG;
  const buyLabel =
    priceOffer && courseOpen ? courseOfferCtaLabel("Comprar curso completo", priceOffer) : "Comprar curso completo";

  return (
    <section
      className={
        isTraffic
          ? "relative isolate overflow-hidden bg-ink py-4 text-on-ink max-[380px]:py-2 sm:py-16 lg:min-h-[min(88vh,42rem)] lg:py-20"
          : "hero-stage final-stage overflow-x-clip py-4 text-on-ink max-[380px]:py-2 sm:py-16 lg:py-20"
      }
    >
      {isTraffic ? (
        <>
          <div className="absolute inset-0">
            <Image
              src="/media/editorial/landing-trafego-hero.jpg"
              alt="Mesa de trabalho com notebook e materiais de planejamento de campanha"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(11,18,32,0.9)_0%,rgba(11,18,32,0.72)_52%,rgba(11,18,32,0.45)_100%)]" />
          </div>
        </>
      ) : null}
      <Container className="relative grid min-w-0 items-center gap-10 max-[380px]:px-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
        <div className="min-w-0 max-w-xl">
          <p className="text-xs font-medium uppercase leading-snug tracking-[0.16em] text-on-ink max-[380px]:tracking-[0.08em]">{eyebrow}</p>
          <h1 className="mt-3 text-balance break-words text-[1.65rem] font-semibold leading-tight tracking-tight max-[380px]:mt-1.5 max-[380px]:text-[1.35rem] max-[380px]:leading-[1.15] sm:mt-4 sm:text-5xl sm:leading-[1.12]">
            {title}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-on-ink-muted max-[380px]:mt-1.5 max-[380px]:text-[0.8125rem] max-[380px]:leading-snug sm:mt-4 sm:text-base">
            {support}
          </p>
          {priceOffer?.effectiveCents != null ? (
            <p className="mt-4 text-base font-medium text-on-ink">
              Formação completa · <CourseOfferPrice offer={priceOffer} className="text-accent" showSavings />
            </p>
          ) : priceLabel ? (
            <p className="mt-4 text-base font-medium text-on-ink">
              Formação completa · <span className="text-accent">{priceLabel}</span>
            </p>
          ) : null}
          <div className="mt-5 flex flex-col items-stretch gap-3 max-[380px]:mt-2.5 max-[380px]:gap-2 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center">
            {ownsAllPaid ? (
              <Link className={buttonClass("primary")} href="/app/aprendizado">
                Continuar curso
              </Link>
            ) : (
              <>
                {courseOpen ? (
                  <AddToCartButton
                    id={courseId}
                    type="COURSE"
                    label={buyLabel}
                    lessonIds={paidLessonIds}
                    className="mt-0 w-full sm:w-auto"
                    analyticsEvent="course_cta_click"
                    analyticsPayload={{
                      course_slug: slug,
                      cta_name: "hero_comprar_curso",
                      cta_location: "course_hero",
                    }}
                  />
                ) : null}
                {firstFreeHref ? (
                  <AcquisitionLink
                    className={buttonClass(courseOpen ? "secondary" : "primary", "w-full sm:w-auto")}
                    href={firstFreeHref}
                    event="course_free_start"
                    payload={{
                      course_slug: slug,
                      cta_name: "hero_comecar_gratuitamente",
                      cta_location: "course_hero",
                    }}
                  >
                    Começar gratuitamente
                  </AcquisitionLink>
                ) : null}
              </>
            )}
          </div>
          {hasPartialPurchase && !ownsAllPaid && courseOpen ? (
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-on-ink-muted">
              Compras anteriores elegíveis viram crédito automaticamente no checkout.
            </p>
          ) : null}
          {riskNote ? <p className="mt-3 max-w-lg text-sm leading-relaxed text-on-ink-muted">{riskNote}</p> : null}
        </div>
        <div className="min-w-0">
          {isTraffic ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-on-ink/20 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
              <Image
                src="/media/editorial/cover-trafego.jpg"
                alt="Detalhe editorial de análise de campanha em notebook"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
          ) : null}
          {slug === SITES_COURSE_SLUG ? (
            <div className="grid gap-4">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-on-ink/15">
                <Image
                  src="/media/editorial/cover-sites.jpg"
                  alt="Monitor com estrutura de landing page em construção"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <SitesPageVisual />
              <ol className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Oferta, estrutura, copy e página publicada">
                {SITES_HERO_STEPS.map((step, index) => (
                  <li key={step} className="flex min-w-0 items-center gap-2">
                    <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-medium text-on-ink">
                      {step}
                    </span>
                    {index < SITES_HERO_STEPS.length - 1 ? (
                      <span className="text-on-ink-muted" aria-hidden>
                        →
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

export function formatHeroPrice(cents: number | null, open: boolean): string | null {
  if (!open || cents == null) return null;
  return formatPriceCents(cents);
}

export function heroPriceNode(offer: CourseOfferPresentation | null, open: boolean): ReactNode {
  if (!open || !offer?.effectiveCents) return null;
  return <CourseOfferPrice offer={offer} className="text-accent" showSavings />;
}
