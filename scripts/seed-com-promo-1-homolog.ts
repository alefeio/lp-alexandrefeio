/**
 * Homologação COM-PROMO-1 em commerce_qa apenas.
 * Cenário ilustrativo: normal 9990, promo 2990, promoção ativa.
 *
 *   npx tsx scripts/seed-com-promo-1-homolog.ts
 */
import { config as loadEnv } from "dotenv";
import { assertIsolatedCommerceLiveConnection } from "../src/lib/db/urls";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

async function main() {
  process.env.DATABASE_ENV = "test";
  process.env.MERCADO_PAGO_ENV = "test";
  process.env.COMMERCE_ENABLED = "true";
  delete process.env.VERCEL_ENV;

  await assertIsolatedCommerceLiveConnection(process.env);

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;
  const { getPrisma } = await import("../src/lib/db/prisma");
  const prisma = getPrisma();

  const course = await prisma.course.findFirst({
    where: { slug: "trafego-pago-na-pratica" },
    select: {
      id: true,
      slug: true,
      bundlePriceCents: true,
      promotionalPriceCents: true,
      promotionEnabled: true,
      commerceStatus: true,
    },
  });
  if (!course) throw new Error("Curso trafego-pago-na-pratica não encontrado no commerce_qa.");

  const updated = await prisma.course.update({
    where: { id: course.id },
    data: {
      bundlePriceCents: 9990,
      promotionalPriceCents: 2990,
      promotionEnabled: true,
    },
    select: {
      id: true,
      slug: true,
      bundlePriceCents: true,
      promotionalPriceCents: true,
      promotionEnabled: true,
      commerceStatus: true,
    },
  });

  console.info("[seed-com-promo-1-homolog] ok", {
    before: course,
    after: updated,
    note: "Somente commerce_qa. Não usar em Production.",
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
