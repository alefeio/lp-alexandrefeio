import type { ReactNode } from "react";
import { ConnectedCourses } from "@/components/home/ConnectedCourses";
import { FreeCourseJourney } from "@/components/home/FreeCourseJourney";
import { HomeAbout } from "@/components/home/HomeAbout";
import { HomeModalities } from "@/components/home/HomeModalities";
import { HomeRecentArticles } from "@/components/home/HomeRecentArticles";
import { HomeResults } from "@/components/home/HomeResults";
import { ImmersiveHomeHero } from "@/components/home/ImmersiveHomeHero";
import type { PublishedBlogCard } from "@/lib/blog/service";
import type { CourseCatalogCard } from "@/lib/learning/course-catalog";

export function CourseHome({
  courses,
  continuation = null,
  recentPosts = [],
}: {
  courses: CourseCatalogCard[];
  continuation?: ReactNode;
  recentPosts?: PublishedBlogCard[];
}) {
  return (
    <>
      <ImmersiveHomeHero />
      {continuation}
      <ConnectedCourses courses={courses} />
      <FreeCourseJourney courses={courses} />
      <HomeModalities />
      <HomeResults courses={courses} />
      <section id="empresas" className="scroll-mt-24 border-t border-border py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Para empresas</p>
          <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Soluções profissionais com escopo claro.
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            Da estratégia à implantação de campanha, com a conta pertencente ao cliente e publicação mediante aprovação.
            Não é obrigatório comprar o curso para contratar atendimento.
          </p>
          <p className="mt-6">
            <a className="text-sm font-medium underline underline-offset-4" href="/trafego-pago#modalidades">
              Conhecer o atendimento profissional
            </a>
          </p>
        </div>
      </section>
      <HomeAbout />
      <HomeRecentArticles posts={recentPosts} />
    </>
  );
}
