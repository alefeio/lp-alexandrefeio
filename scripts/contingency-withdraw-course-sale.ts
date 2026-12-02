/**
 * Contingência operacional: retira curso de venda (NOT_FOR_SALE) sem depender do painel Admin.
 * Impede novas aquisições com preço incorreto até a recuperação atômica da oferta.
 * Não altera preços. Não toca pedidos existentes.
 *
 * Uso (operador local, banco explícito — NÃO presumir Production):
 *   $env:CONTINGENCY_WITHDRAW_CONFIRM="withdraw-sale"
 *   $env:CONTINGENCY_COURSE_ID="<cuid>"
 *   $env:CONTINGENCY_REASON="Admin indisponível; bloquear checkout até recover"
 *   npx tsx scripts/contingency-withdraw-course-sale.ts
 *
 * Preferível quando o Admin estiver acessível:
 *   recoverCourseOfferToApprovedEffective (normal←efetivo, promo null, off) numa única gravação.
 */
import { config as loadEnv } from "dotenv";
import { getPrisma } from "../src/lib/db/prisma";
import { readDatabaseEnvLabel } from "../src/lib/db/urls";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

async function main() {
  if (process.env.CONTINGENCY_WITHDRAW_CONFIRM?.trim() !== "withdraw-sale") {
    throw new Error('Confirme com CONTINGENCY_WITHDRAW_CONFIRM=withdraw-sale.');
  }
  if (process.env.VERCEL_REGION || process.env.VERCEL_DEPLOYMENT_ID || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    throw new Error("Contingência recusada no runtime da plataforma Vercel.");
  }

  const label = readDatabaseEnvLabel(process.env);
  if (label === "production") {
    if (process.env.CONTINGENCY_PRODUCTION_CONFIRM?.trim() !== "production") {
      throw new Error(
        "DATABASE_ENV=production exige também CONTINGENCY_PRODUCTION_CONFIRM=production.",
      );
    }
  }

  const courseId = process.env.CONTINGENCY_COURSE_ID?.trim();
  const reason = process.env.CONTINGENCY_REASON?.trim();
  const actorUserId = process.env.CONTINGENCY_ACTOR_USER_ID?.trim();
  if (!courseId) throw new Error("Defina CONTINGENCY_COURSE_ID.");
  if (!reason) throw new Error("Defina CONTINGENCY_REASON.");
  if (!actorUserId) throw new Error("Defina CONTINGENCY_ACTOR_USER_ID (admin existente).");

  const prisma = getPrisma();
  const actor = await prisma.user.findUnique({
    where: { id: actorUserId },
    select: { id: true, role: true },
  });
  if (!actor || actor.role !== "ADMIN") {
    throw new Error("CONTINGENCY_ACTOR_USER_ID deve ser um usuário ADMIN.");
  }

  const current = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      slug: true,
      commerceStatus: true,
      bundlePriceCents: true,
      promotionalPriceCents: true,
      promotionEnabled: true,
      updatedAt: true,
    },
  });
  if (!current) throw new Error("Curso não encontrado.");

  if (current.commerceStatus === "NOT_FOR_SALE") {
    console.log(
      JSON.stringify(
        {
          ok: true,
          alreadyWithdrawn: true,
          courseId: current.id,
          slug: current.slug,
        },
        null,
        2,
      ),
    );
    return;
  }

  const { contingencyWithdrawCourseSale } = await import("../src/lib/admin/pricing-offer-write");
  const result = await contingencyWithdrawCourseSale(
    { userId: actor.id, role: actor.role },
    {
      courseId: current.id,
      expectedUpdatedAt: current.updatedAt.toISOString(),
      reason,
    },
  );

  console.log(
    JSON.stringify(
      {
        ok: result.ok,
        message: result.message,
        courseId: current.id,
        slug: current.slug,
        offerPreserved: {
          bundlePriceCents: current.bundlePriceCents,
          promotionalPriceCents: current.promotionalPriceCents,
          promotionEnabled: current.promotionEnabled,
        },
        nextStep:
          "Quando o Admin estiver disponível, execute recoverCourseOfferToApprovedEffective e só então reative a venda.",
      },
      null,
      2,
    ),
  );

  if (!result.ok) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
