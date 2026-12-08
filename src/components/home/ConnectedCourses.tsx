import Image from "next/image";
import { AcquisitionLink } from "@/components/analytics/AcquisitionLink";
import { CourseOfferPrice } from "@/components/commerce/CourseOfferPrice";
import { Container } from "@/components/ui/Container";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { buttonClass, navigationLinkClass } from "@/lib/button-styles";
import { publicHomeCopy } from "@/lib/home/public-home";
import { TRAFFIC_COURSE_SLUG } from "@/lib/learning/course-experience";
import { SITES_COURSE_SLUG } from "@/lib/learning/sites-course";
import type { CourseCatalogCard } from "@/lib/learning/course-catalog";

const order = [TRAFFIC_COURSE_SLUG, SITES_COURSE_SLUG] as const;

const showcase: Record<
  (typeof order)[number],
  {
    title: string;
    promise: string;
    conhecerCtaName: string;
    coverSrc: string;
    coverAlt: string;
  }
> = {
  [TRAFFIC_COURSE_SLUG]: {
    title: "Tráfego Pago na Prática",
    promise: publicHomeCopy.trafficPromise,
    conhecerCtaName: "vitrine_conhecer_trafego",
    coverSrc: "/media/editorial/cover-trafego.jpg",
    coverAlt: "Notebook com painéis de campanha de tráfego pago sobre mesa de madeira",
  },
  [SITES_COURSE_SLUG]: {
    title: "Sites que Convertem",
    promise: publicHomeCopy.sitesPromise,
    conhecerCtaName: "vitrine_conhecer_sites",
    coverSrc: "/media/editorial/cover-sites.jpg",
    coverAlt: "Monitor com estrutura de landing page e materiais de planejamento",
  },
};

function CoursePanel({ course }: { course: CourseCatalogCard }) {
  const meta = showcase[course.slug as (typeof order)[number]];
  if (!meta) return null;

  const firstFree = course.freeLessons[0];
  const continuing = course.ctaLabel === "Continuar curso";
  const conhecerHref = continuing ? "/app/aprendizado" : course.href;
  const conhecerLabel = continuing ? "Continuar curso" : "Conhecer o curso";
  const conhecerEvent = continuing ? ("course_cta_click" as const) : ("course_cta_click" as const);
  const conhecerCtaName = continuing ? "vitrine_continuar_curso" : meta.conhecerCtaName;

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="relative aspect-[16/10] overflow-hidden bg-ink/5">
        <Image src={meta.coverSrc} alt={meta.coverAlt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-xl font-semibold tracking-tight">{meta.title}</h3>
        <p className="mt-2 text-base leading-snug">{meta.promise}</p>
        <p className="mt-4 text-sm text-muted">
          {course.freeLessonCount > 0 ? `${course.freeLessonCount} aulas grátis · ` : null}
          {course.lessonCount} aulas · {course.moduleCount} módulos
        </p>
        {course.progress ? (
          <p className="mt-2 text-sm text-muted">
            {course.progress.label}: {course.progress.detail}
          </p>
        ) : null}
        {course.offer ? (
          <p className="mt-3 text-sm text-muted">
            Formação completa · <CourseOfferPrice offer={course.offer} size="sm" showSavings />
          </p>
        ) : null}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <AcquisitionLink
            className={buttonClass("primary", "w-full sm:w-auto")}
            href={conhecerHref}
            event={conhecerEvent}
            payload={{ course_slug: course.slug, cta_name: conhecerCtaName, cta_location: "home_vitrine" }}
          >
            {conhecerLabel}
          </AcquisitionLink>
          {firstFree ? (
            <AcquisitionLink
              className={buttonClass("secondary", "w-full sm:w-auto")}
              href={`/aulas/${firstFree.slug}`}
              event="course_free_start"
              payload={{
                course_slug: course.slug,
                lesson_slug: firstFree.slug,
                cta_name: "vitrine_comecar_gratuitamente",
                cta_location: "home_vitrine",
              }}
            >
              Começar gratuitamente
            </AcquisitionLink>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ConnectedCourses({ courses }: { courses: CourseCatalogCard[] }) {
  const columns = order.flatMap((slug) => {
    const course = courses.find((item) => item.slug === slug);
    return course ? [course] : [];
  });
  if (columns.length === 0) return null;

  return (
    <section className="relative scroll-mt-24 border-t border-border py-20 lg:py-24">
      {/* Âncoras preservadas: #formacoes e #aulas-gratuitas apontam para a mesma vitrine. */}
      <div id="formacoes" className="pointer-events-none absolute -top-24 h-1 w-1" aria-hidden />
      <div id="aulas-gratuitas" className="pointer-events-none absolute -top-24 h-1 w-1" aria-hidden />
      <Container>
        <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">{publicHomeCopy.formationsTitle}</h2>
        <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          {columns.map((course) => (
            <CoursePanel key={course.id} course={course} />
          ))}
        </div>
        <p className="mt-8">
          <TrackedLink
            className={navigationLinkClass()}
            href="/cursos"
            event="cta_click"
            params={{ cta_name: "home_ver_formacoes", cta_location: "home_courses", destination_type: "catalog" }}
          >
            Ver todas as formações
          </TrackedLink>
        </p>
      </Container>
    </section>
  );
}
