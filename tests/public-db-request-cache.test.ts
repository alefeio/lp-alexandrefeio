import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const routes = [
  ["src/app/(public)/blog/page.tsx", "listPublishedPostCards", "queryPublishedPostCards", ""],
  ["src/app/(public)/blog/[slug]/page.tsx", "getPublishedPost", "queryPublishedPost", "slug"],
  ["src/app/(public)/cursos/[slug]/page.tsx", "getPublishedCourse", "queryPublishedCourse", "slug"],
] as const;

for (const [path, name, query, args] of routes) {
  test(`${path}: metadata e render compartilham uma única consulta pública por requisição`, () => {
    const source = readFileSync(path, "utf8");
    assert.ok(source.includes('import { cache } from "react";'));
    assert.ok(source.includes(`${name} as ${query}`));
    assert.ok(source.includes(`const ${name} = cache(${query});`));
    assert.equal(source.split(`await ${name}(${args})`).length - 1, 2);
    assert.ok(source.includes('export const dynamic = "force-dynamic";'));
    assert.ok(!source.includes("unstable_cache"));
    assert.ok(!source.includes("use cache"));
  });
}

test("detalhe do curso preserva sessão e direitos de acesso sem cache persistente", () => {
  const source = readFileSync(routes[2][0], "utf8");
  assert.ok(source.includes("const session = await getSession();"));
  assert.ok(source.includes("session ? await loadOwnedLessonIds(session.user.id) : []"));
  assert.equal(source.split("cache(").length - 1, 1);
});
