import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("UX-COM-2 distingue CTAs comerciais sem duplicar add_to_cart/begin_checkout", () => {
  const connected = readFileSync("src/components/home/ConnectedCourses.tsx", "utf8");
  const hero = readFileSync("src/components/course/CourseHero.tsx", "utf8");
  const panel = readFileSync("src/components/course/CoursePurchasePanel.tsx", "utf8");
  const cart = readFileSync("src/components/commerce/AddToCartButton.tsx", "utf8");
  const analytics = readFileSync("src/lib/analytics.ts", "utf8");
  const form = readFileSync("src/components/sections/LeadForm.tsx", "utf8");
  const modalities = readFileSync("src/components/home/HomeModalities.tsx", "utf8");

  assert.match(connected, /vitrine_conhecer_/);
  assert.match(connected, /vitrine_comecar_gratuitamente/);
  assert.match(hero, /hero_comprar_curso/);
  assert.match(hero, /hero_comecar_gratuitamente/);
  assert.match(panel, /painel_comprar_curso/);
  assert.match(panel, /painel_comecar_gratuitamente/);
  assert.match(modalities, /modalidade_orientacao/);
  assert.match(modalities, /modalidade_delegar/);
  assert.match(form, /trackGenerateLeadOnce/);
  assert.match(form, /contact_modality/);

  assert.equal(cart.includes('"add_to_cart"'), false);
  assert.equal(analytics.includes('"add_to_cart"'), false);
  assert.equal(analytics.includes('"begin_checkout"'), false);
  assert.match(analytics, /checkout_started/);
  assert.match(analytics, /purchase_completed/);
  assert.match(analytics, /generate_lead/);
});
