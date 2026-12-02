import { formatPriceCents } from "@/lib/learning/money";
import type { CourseOfferPresentation } from "@/lib/commerce/course-price";

export function CourseOfferPrice({
  offer,
  className = "",
  size = "md",
  showSavings = true,
}: {
  offer: CourseOfferPresentation;
  className?: string;
  size?: "sm" | "md" | "lg";
  showSavings?: boolean;
}) {
  if (offer.effectiveCents == null) return null;

  const priceClass =
    size === "lg" ? "text-lg font-semibold" : size === "sm" ? "text-sm font-medium" : "text-base font-semibold";

  if (!offer.promotionActive || offer.normalCents == null) {
    return <span className={`${priceClass} ${className}`.trim()}>{formatPriceCents(offer.effectiveCents)}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 gap-y-1 ${className}`.trim()}>
      <span className="text-sm text-muted line-through decoration-muted/80">{formatPriceCents(offer.normalCents)}</span>
      <span className={`${priceClass} text-cta`}>{formatPriceCents(offer.effectiveCents)}</span>
      {offer.percentOff != null ? (
        <span className="text-xs font-medium uppercase tracking-wide text-cta">{Math.round(offer.percentOff)}% off</span>
      ) : null}
      {showSavings && offer.savingsCents > 0 ? (
        <span className="text-xs text-muted">Economia {formatPriceCents(offer.savingsCents)}</span>
      ) : null}
    </span>
  );
}

export function courseOfferCtaLabel(prefix: string, offer: CourseOfferPresentation): string {
  if (offer.effectiveCents == null) return prefix;
  return `${prefix} — ${formatPriceCents(offer.effectiveCents)}`;
}
