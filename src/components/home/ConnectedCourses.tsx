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

function CoursePanel({
  course,
  title,
  promise,
  cta,
  ctaName,
  pathScenario,
  coverSrc,
  coverAlt,
}: {
  course: CourseCatalogCard;
  title: string;
  promise: string;
  cta: string;
  ctaName: string;
  pathScenario: string;
  coverSrc: string;
  coverAlt: string;
}) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="relative aspect-[16/10] overflow-hidden bg-ink/5">
        <Image src={coverSrc} alt={coverAlt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-2 text-base leading-snug">{promise}</p>
        <p className="mt-4 text-sm text-muted">
          {course.freeLessonCount} aulas grátis · {course.lessonCount} aulas · {course.moduleCount} módulos
        </p>
        {course.offer ? (
          <p className="mt-3 text-sm text-muted">
            Formação completa · <CourseOfferPrice offer={course.offer} size="sm" />
          </p>
        ) : null}
        <p className="mt-6">
          <AcquisitionLink
            className={buttonClass("secondary", "w-full sm:w-auto")}
            href={course.href}
            event="course_cta_click"
            payload={{ course_slug: course.slug, cta_name: ctaName }}
          >
            {cta}
          </AcquisitionLink>
        </p>
        {course.freeLessons[0] ? <p className="mt-3">
          <AcquisitionLink
            className="text-sm font-medium underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta"
            href={`/aulas/${course.freeLessons[0].slug}`}
            event="home_course_path_click"
            payload={{ course_slug: course.slug, lesson_slug: course.freeLessons[0].slug, scenario: pathScenario }}
          >
            Experimentar a primeira aula gratuita
          </AcquisitionLink>
        </p> : null}
      </div>
    </article>
  );
}

export function ConnectedCourses({ courses }: { courses: CourseCatalogCard[] }) {
  const traffic = courses.find((course) => course.slug === TRAFFIC_COURSE_SLUG);
  const sites = courses.find((course) => course.slug === SITES_COURSE_SLUG);
  if (!traffic && !sites) return null;

  return (
    <section id="formacoes" className="scroll-mt-24 border-t border-border py-12 lg:py-16">
      <Container>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-cta">Cursos e aprendizado · opcional</p>
        <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">{publicHomeCopy.formationsTitle}</h2>
        <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          {traffic ? (
            <CoursePanel
              course={traffic}
              title="Tráfego Pago na Prática"
              promise={publicHomeCopy.trafficPromise}
              cta="Conhecer Tráfego Pago"
              ctaName="conhecer_trafego"
              pathScenario="atrair"
              coverSrc="/media/editorial/cover-trafego.jpg"
              coverAlt="Notebook com painéis de campanha de tráfego pago sobre mesa de madeira"
            />
          ) : null}
          {sites ? (
            <CoursePanel
              course={sites}
              title="Sites que Convertem"
              promise={publicHomeCopy.sitesPromise}
              cta="Conhecer Sites que Convertem"
              ctaName="conhecer_sites"
              pathScenario="pagina"
              coverSrc="/media/editorial/cover-sites.jpg"
              coverAlt="Monitor com estrutura de landing page e materiais de planejamento"
            />
          ) : null}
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
