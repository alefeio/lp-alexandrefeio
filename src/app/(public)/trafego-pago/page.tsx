import type { Metadata } from "next";
import { TrafegoPagoLanding } from "@/components/trafego-pago/TrafegoPagoLanding";
import { siteConfig } from "@/data/site-config";
import { getPrisma } from "@/lib/db/prisma";
import { isProductForSale } from "@/lib/commerce/config";
import { courseOfferPresentation } from "@/lib/commerce/course-price";
import { TRAFFIC_COURSE_SLUG } from "@/lib/learning/course-experience";
import { formatPriceCents } from "@/lib/learning/money";
import { leadObjectives } from "@/data/lead-objectives";

const title = "Gestão de Tráfego Pago";
const description =
  "Gestão de tráfego pago, Google Ads e estrutura de conversão para empresas. Anúncios, páginas e mensuração trabalhando juntos.";

const VALID_OBJECTIVES = new Set(leadObjectives.map((item) => item.value));

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/trafego-pago" },
  openGraph: {
    url: "/trafego-pago",
    title: `${title} | ${siteConfig.name}`,
    description,
  },
  twitter: {
    title: `${title} | ${siteConfig.name}`,
    description,
  },
  robots: { index: true, follow: true },
};

export default async function TrafegoPagoPage({
  searchParams,
}: {
  searchParams: Promise<{ modalidade?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.modalidade) ? params.modalidade[0] : params.modalidade;
  const initialObjective = raw && VALID_OBJECTIVES.has(raw) ? raw : null;

  const prisma = getPrisma();
  const course = await prisma.course.findUnique({
    where: { slug: TRAFFIC_COURSE_SLUG },
    select: {
      bundlePriceCents: true,
      promotionalPriceCents: true,
      promotionEnabled: true,
      commerceStatus: true,
      status: true,
    },
  });
  const offer = course ? courseOfferPresentation(course) : null;
  const coursePriceLabel =
    course &&
    course.status === "PUBLISHED" &&
    offer?.effectiveCents != null &&
    isProductForSale(course.commerceStatus, offer.effectiveCents)
      ? offer.promotionActive && offer.normalCents != null
        ? `${formatPriceCents(offer.normalCents)} → ${formatPriceCents(offer.effectiveCents)}`
        : formatPriceCents(offer.effectiveCents)
      : null;

  const personId = `${siteConfig.url}/#person`;
  const service = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Gestão de Tráfego Pago",
    serviceType: "Gestão de tráfego pago",
    url: `${siteConfig.url}/trafego-pago`,
    description,
    provider: { "@id": personId },
    areaServed: [
      { "@type": "City", name: siteConfig.location.city },
      { "@type": "Country", name: "Brasil" },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(service) }} />
      <TrafegoPagoLanding coursePriceLabel={coursePriceLabel} initialObjective={initialObjective} />
    </>
  );
}
