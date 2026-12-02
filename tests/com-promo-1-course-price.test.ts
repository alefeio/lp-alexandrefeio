import assert from "node:assert/strict";
import test from "node:test";
import {
  courseOfferPresentation,
  effectiveCoursePriceCents,
  isValidCoursePromotion,
  validateCourseOfferWrite,
} from "../src/lib/commerce/course-price";
import { amountDueCents, quoteCart, type CreditSource, type SaleCourse, type SaleLesson } from "../src/lib/commerce/quote";

function paidLesson(id: string, courseId = "course"): SaleLesson {
  return {
    id,
    slug: id,
    title: id,
    accessType: "PAID",
    status: "PUBLISHED",
    commerceStatus: "AVAILABLE",
    priceCents: 1490,
    moduleId: "mod",
    courseId,
  };
}

function course(patch: Partial<SaleCourse> = {}): SaleCourse {
  return {
    id: "course",
    slug: "trafego-pago-na-pratica",
    title: "Tráfego",
    status: "PUBLISHED",
    commerceStatus: "AVAILABLE",
    bundlePriceCents: 9990,
    promotionalPriceCents: 2990,
    promotionEnabled: false,
    paidLessonIds: ["a", "b"],
    lessonCount: 2,
    ...patch,
  };
}

test("effectiveCoursePriceCents: normal sem promoção", () => {
  assert.equal(effectiveCoursePriceCents({ bundlePriceCents: 9990, promotionalPriceCents: 2990, promotionEnabled: false }), 9990);
});

test("effectiveCoursePriceCents: promoção ativa válida", () => {
  assert.equal(effectiveCoursePriceCents({ bundlePriceCents: 9990, promotionalPriceCents: 2990, promotionEnabled: true }), 2990);
});

test("effectiveCoursePriceCents: promoção inválida não aplica", () => {
  assert.equal(effectiveCoursePriceCents({ bundlePriceCents: 2990, promotionalPriceCents: 9990, promotionEnabled: true }), 2990);
  assert.equal(isValidCoursePromotion(2990, 9990), false);
});

test("validateCourseOfferWrite rejeita ativar sem promo ou promo >= normal", () => {
  assert.equal(validateCourseOfferWrite({ normalCents: 9990, promotionalCents: null, promotionEnabled: true }).ok, false);
  assert.equal(validateCourseOfferWrite({ normalCents: 9990, promotionalCents: 9990, promotionEnabled: true }).ok, false);
  assert.equal(validateCourseOfferWrite({ normalCents: 9990, promotionalCents: 2990, promotionEnabled: true }).ok, true);
});

test("courseOfferPresentation calcula desconto real", () => {
  const offer = courseOfferPresentation({ bundlePriceCents: 9990, promotionalPriceCents: 2990, promotionEnabled: true });
  assert.equal(offer.promotionActive, true);
  assert.equal(offer.effectiveCents, 2990);
  assert.equal(offer.savingsCents, 7000);
  assert.ok(offer.percentOff != null && offer.percentOff > 70);
});

test("quoteCart usa preço efetivo promocional do curso", () => {
  const lessons = [paidLesson("a"), paidLesson("b")];
  const quoted = quoteCart({
    lines: [{ type: "COURSE", id: "course" }],
    lessons,
    modules: [],
    courses: [course({ promotionEnabled: true })],
    ownedLessonIds: [],
    sources: [],
  });
  assert.equal(quoted.ok, true);
  if (!quoted.ok) return;
  assert.equal(quoted.totalCents, 2990);
  assert.equal(quoted.items[0]?.listPriceCents, 2990);
});

test("matriz crédito × promoção", () => {
  const cases: Array<{ promo: boolean; credit: number; total: number }> = [
    { promo: false, credit: 0, total: 9990 },
    { promo: true, credit: 0, total: 2990 },
    { promo: false, credit: 2990, total: 7000 },
    { promo: true, credit: 1490, total: 1500 },
    { promo: true, credit: 2990, total: 0 },
  ];
  for (const row of cases) {
    const sources: CreditSource[] =
      row.credit > 0
        ? [{ orderItemId: "oi", finalPriceCents: row.credit, lessonIds: ["a", "b"] }]
        : [];
    const quoted = quoteCart({
      lines: [{ type: "COURSE", id: "course" }],
      lessons: [paidLesson("a"), paidLesson("b")],
      modules: [],
      courses: [course({ promotionEnabled: row.promo })],
      ownedLessonIds: [],
      sources,
    });
    assert.equal(quoted.ok, true, JSON.stringify(row));
    if (!quoted.ok) continue;
    assert.equal(quoted.totalCents, row.total, JSON.stringify(row));
    assert.equal(amountDueCents(row.promo ? 2990 : 9990, row.credit), row.total);
  }
});
