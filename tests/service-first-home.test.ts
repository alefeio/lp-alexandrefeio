import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CourseHome } from "../src/components/home/CourseHome";
import { TrafegoPagoLanding } from "../src/components/trafego-pago/TrafegoPagoLanding";
import { ServiceContactLink } from "../src/components/ui/ServiceContactLink";
import { buildWhatsAppUrl } from "../src/lib/contact";
import { siteConfig } from "../src/data/site-config";
import { navigation } from "../src/data/navigation";

test("primeira dobra exibe contato oficial sem exigir cadastro e serviços antes de cursos", () => {
  const html = renderToStaticMarkup(createElement(CourseHome, { courses: [] }));
  const aboveFold = html.slice(0, html.indexOf('id="servicos"'));
  assert.ok(aboveFold.includes("Mais oportunidades para seu negócio"));
  assert.ok(aboveFold.includes("Conversar com Alexandre"));
  assert.ok(aboveFold.includes(buildWhatsAppUrl()!));
  assert.ok(aboveFold.includes('href="#servicos"'));
  assert.equal(aboveFold.includes("/cadastro"), false);
  assert.equal(aboveFold.includes('href="/trafego-pago#contato"'), false);
  assert.equal(aboveFold.includes('role="radio"'), false);
  for (const id of ["servicos","projetos","como-funciona","empresas","sobre","modalidades","contato"]) {
    assert.equal((html.match(new RegExp(`id="${id}"`, "g")) ?? []).length, 1);
  }
  assert.ok(html.indexOf('id="servicos"') < html.indexOf('id="modalidades"'));
  assert.ok(html.includes("https://servsam.vercel.app/"));
  assert.ok(html.includes("https://evolusg.com.br/"));
  assert.ok(html.includes("https://www.mydressbelem.com.br/"));
  assert.ok(html.includes(`mailto:${siteConfig.contact.email}`));
  assert.ok(html.includes('href="/trafego-pago#contato"'));
  assert.deepEqual(navigation.slice(0, 3).map(item=>item.label), ["Serviços","Projetos","Sobre"]);
});

test("botão comercial tem link oficial, destino externo seguro e não submete formulário", () => {
  const html = renderToStaticMarkup(createElement(ServiceContactLink, { location:"home_hero", hero:true }, "Conversar com Alexandre"));
  assert.ok(html.includes(`href="${buildWhatsAppUrl()}"`));
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.equal(html.includes("<form"), false);
  assert.equal(html.includes("generate_lead"), false);
});

test("landing de anúncios preserva formulário, âncoras e preço dinâmico com rota direta de contato", () => {
  const html = renderToStaticMarkup(createElement(TrafegoPagoLanding, {coursePriceLabel:"R$ 99,90",initialObjective:"delegar-implantacao"}));
  const aboveFold = html.slice(0, html.indexOf('id="problema"'));
  assert.ok(aboveFold.includes(buildWhatsAppUrl()!));
  assert.ok(aboveFold.includes("?modalidade=delegar-implantacao#contato"));
  assert.ok(html.includes('id="contato"'));
  assert.ok(html.includes("R$ 99,90"));
  assert.ok(html.includes("?modalidade=aplicar-orientacao#contato"));
  assert.ok(html.includes("Conversar no WhatsApp"));
});
