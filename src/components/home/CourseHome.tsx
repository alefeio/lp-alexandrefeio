import type { ReactNode } from "react";
import { ConnectedCourses } from "@/components/home/ConnectedCourses";
import { FreeCourseJourney } from "@/components/home/FreeCourseJourney";
import { HomeAbout } from "@/components/home/HomeAbout";
import { HomeModalities } from "@/components/home/HomeModalities";
import { HomeRecentArticles } from "@/components/home/HomeRecentArticles";
import { ImmersiveHomeHero } from "@/components/home/ImmersiveHomeHero";
import { HomeServices, HomeProjects, HomeServiceProcess, HomeContact } from "@/components/home/HomeServices";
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
      <HomeServices />
      <HomeProjects />
      <HomeServiceProcess />
      <HomeAbout />
      <HomeModalities />
      <ConnectedCourses courses={courses} />
      <FreeCourseJourney courses={courses} />
      <HomeRecentArticles posts={recentPosts} />
      <HomeContact />
    </>
  );
}
