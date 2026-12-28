import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PortfolioPage, { metadata } from "../src/app/(public)/portfolio/page";
import { HomeProjects } from "../src/components/home/HomeServices";
import { portfolioCategories, portfolioProjects, featuredPortfolioProjects } from "../src/data/portfolio";
import { navigation } from "../src/data/navigation";
import { marketingSitemap } from "../src/lib/seo/public-sitemap";
import { accessSync } from "node:fs";

test("portfólio reúne 16 projetos únicos em cinco categorias, com as duas Methodus distintas", () => {
  assert.equal(portfolioProjects.length, 16);
  assert.equal(new Set(portfolioProjects.map(p=>p.id)).size, 16);
  assert.equal(portfolioCategories.length, 5);
  for (const category of portfolioCategories) assert.ok(portfolioProjects.some(p=>p.category===category.id));
  for (const project of portfolioProjects) accessSync("public"+project.image);
  assert.deepEqual(portfolioProjects.filter(p=>p.id.startsWith("methodus")).map(p=>p.href), ["https://methodusexercicios.com.br/","https://ld4.methoduscursosonline.com.br/"]);
  assert.equal(portfolioProjects.find(p=>p.id==="ora-ora")!.href,null);
});

test("página apresenta todos os casos, categorias, contato e link profissional, sem exigir login", () => {
  const html=renderToStaticMarkup(createElement(PortfolioPage));
  for (const project of portfolioProjects) {
    assert.ok(html.includes(`data-project="${project.id}"`),project.id);
    if(project.href) assert.ok(html.includes(`href="${project.href}"`),project.id);
  }
  assert.equal((html.match(/data-project="/g)??[]).length,16);
  for(const category of portfolioCategories){assert.ok(html.includes(`href="#${category.id}"`));assert.ok(html.includes(`id="${category.id}"`));}
  assert.ok(html.includes("Demonstração ainda não disponível"));
  assert.equal(html.includes('href="https://oraora.ia.br/'),false);
  assert.ok(html.includes("linkedin.com/in/alexandrefeio"));
  assert.ok(html.includes("wa.me/"));
  assert.equal(html.includes("<form"),false);
});

test("home mantém três destaques e acesso claro ao portfólio; metadados e sitemap incluem rota pública", () => {
  const html=renderToStaticMarkup(createElement(HomeProjects));
  assert.equal(featuredPortfolioProjects.length,3);
  assert.equal((html.match(/data-project="/g)??[]).length,3);
  assert.ok(html.includes("Ver portfólio completo"));
  assert.ok(html.includes('href="/portfolio"'));
  assert.equal(navigation.find(n=>n.label==="Projetos")?.href,"/portfolio");
  assert.equal(metadata.alternates?.canonical,"https://alexandrefeio.com.br/portfolio");
  assert.ok(marketingSitemap("https://alexandrefeio.com.br").some(item=>item.url==="https://alexandrefeio.com.br/portfolio"));
});
