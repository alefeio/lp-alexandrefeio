import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeAbout } from "../src/components/home/HomeAbout";
import { navigation, footerNavigation } from "../src/data/navigation";
import { featuredProjects, otherProjects, projects } from "../src/data/profile";
import { siteConfig } from "../src/data/site-config";
import { personAuthor } from "../src/lib/seo/learning-jsonld";
import { buildPublicSitemap, marketingSitemap } from "../src/lib/seo/public-sitemap";

test("menu, rodapé, autores e sitemap direcionam ao mesmo perfil público", () => {
  for (const links of [navigation, footerNavigation]) {
    assert.equal(links.find(({ label }) => label === "Sobre")?.href, "/sobre");
  }
  const home = renderToStaticMarkup(createElement(HomeAbout));
  assert.match(home, /id="sobre"/);
  assert.match(home, /href="\/sobre"/);
  const url = siteConfig.url + "/sobre";
  assert.equal(personAuthor().url, url);
  for (const entries of [
    marketingSitemap(siteConfig.url),
    buildPublicSitemap(siteConfig.url, { courses: [], lessons: [] }),
  ]) {
    assert.equal(entries.filter((entry) => entry.url === url).length, 1);
  }
});

test("o portfólio mantém as duas entregas da Methodus e usa apenas links públicos distintos", () => {
  const portfolio = [...featuredProjects, ...projects, ...otherProjects];
  const urls = portfolio.flatMap(({ href }) => (href ? [href] : []));
  assert.equal(new Set(urls).size, urls.length);
  for (const href of urls) assert.equal(new URL(href).protocol, "https:");
  const methodus = portfolio.filter(({ name }) => name.startsWith("Methodus"));
  assert.equal(methodus.length, 2);
  assert.ok(methodus.every(({ href }) => href));
  for (const project of featuredProjects) assert.ok(existsSync("public" + project.image));
});
