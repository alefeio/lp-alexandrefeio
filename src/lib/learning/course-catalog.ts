import { getPrisma } from "@/lib/db/prisma";
import { loadOwnedLessonIds } from "@/lib/commerce/catalog";
import { courseOfferPresentation, type CourseOfferPresentation } from "@/lib/commerce/course-price";
import { listPublishedCourses } from "@/lib/learning/catalog";

export type CatalogFreeLesson = {
  slug: string;
  title: string;
  number: number;
};

export type CourseCatalogCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  lessonCount: number;
  moduleCount: number;
  freeLessonCount: number;
  freeLessons: CatalogFreeLesson[];
  href: string;
  ctaLabel: "Conhecer o curso" | "Continuar curso";
  microcopy: string | null;
  progress: { label: "Em andamento"; detail: string } | null;
  /** Oferta pública do curso completo; null/ausente se fora de venda ou sem preço efetivo. */
  offer?: CourseOfferPresentation | null;
};

type PublishedCourse = Awaited<ReturnType<typeof listPublishedCourses>>[number];

export function buildCourseCatalogCard(
  course: PublishedCourse,
  input: { ownedLessonIds: string[]; completedLessonIds: string[] } = {
    ownedLessonIds: [],
    completedLessonIds: [],
  },
): CourseCatalogCard {
  const lessons = course.modules.flatMap((moduleRow) => moduleRow.lessons);
  const owned = new Set(input.ownedLessonIds);
  const completed = new Set(input.completedLessonIds);
  const freeLessonCount = lessons.filter((lesson) => lesson.accessType === "FREE").length;
  const freeLessons = lessons.flatMap((lesson, index) =>
    lesson.accessType === "FREE" && lesson.slug && lesson.title
      ? [{ slug: lesson.slug, title: lesson.title, number: index + 1 }]
      : [],
  );
  const accessible = lessons.filter((lesson) => lesson.accessType === "FREE" || owned.has(lesson.id));
  const completedAccessible = accessible.filter((lesson) => completed.has(lesson.id)).length;
  const inProgress = accessible.length > 0 && completedAccessible > 0 && completedAccessible < accessible.length;
  const started = accessible.some((lesson) => completed.has(lesson.id)) || inProgress;
  const presentation = courseOfferPresentation({
    bundlePriceCents: course.bundlePriceCents,
    promotionalPriceCents: course.promotionalPriceCents ?? null,
    promotionEnabled: course.promotionEnabled ?? false,
  });
  const forSale =
    course.commerceStatus === "AVAILABLE" &&
    presentation.effectiveCents != null &&
    Number.isSafeInteger(presentation.effectiveCents) &&
    presentation.effectiveCents > 0;

  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    summary: course.subtitle?.trim() || course.description.trim(),
    lessonCount: lessons.length,
    moduleCount: course.modules.length,
    freeLessonCount,
    freeLessons,
    href: `/cursos/${course.slug}`,
    ctaLabel: started ? "Continuar curso" : "Conhecer o curso",
    microcopy: freeLessonCount > 0 && !started ? "Comece gratuitamente" : null,
    progress:
      started && accessible.length > 0
        ? {
            label: "Em andamento",
            detail: `${completedAccessible} de ${accessible.length} aulas`,
          }
        : null,
    offer: forSale ? presentation : null,
  };
}

export async function loadCourseCatalog(userId?: string | null): Promise<CourseCatalogCard[]> {
  const courses = await listPublishedCourses();
  if (!userId) {
    return courses.map((course) => buildCourseCatalogCard(course));
  }

  const [ownedLessonIds, completedRows] = await Promise.all([
    loadOwnedLessonIds(userId),
    getPrisma().lessonProgress.findMany({
      where: { userId, completedAt: { not: null } },
      select: { lessonId: true },
    }),
  ]);
  const completedLessonIds = completedRows.map((row) => row.lessonId);
  return courses.map((course) => buildCourseCatalogCard(course, { ownedLessonIds, completedLessonIds }));
}
