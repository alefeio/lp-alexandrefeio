/**
 * Fixture sintética COM-OFFER-1.2 Gate B (commerce_qa isolado).
 * Compra avulsa paga R$ 29,90 → upgrade COURSE R$ 99,90 com crédito → due R$ 70,00.
 * Não cria cobrança real. Não envia e-mail externo.
 *
 *   npx tsx scripts/seed-com-offer-credit-fixture.ts
 */
import { randomUUID } from "node:crypto";
import { config as loadEnv } from "dotenv";
import { assertIsolatedCommerceLiveConnection } from "../src/lib/db/urls";
import { TRAFFIC_COURSE_SLUG } from "../src/lib/learning/course-experience";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

const USER_ID = "com-offer-credit-user";
const EMAIL = "com-offer-credit@example.com";
const LESSON_SLUG = "com-offer-credit-lesson";
const MODULE_SLUG = "com-offer-credit-mod";

async function main() {
  process.env.DATABASE_ENV = "test";
  process.env.MERCADO_PAGO_ENV = "test";
  process.env.COMMERCE_ENABLED = "true";
  delete process.env.VERCEL_ENV;
  delete process.env.RESEND_API_KEY;

  const probed = await assertIsolatedCommerceLiveConnection(process.env);
  console.info("[seed-com-offer-credit] isolado", {
    database: probed.declared.database,
    host: probed.declared.host,
    port: probed.declared.port,
    valueHash12: probed.declared.valueHash12,
  });

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;

  const { hashPassword } = await import("better-auth/crypto");
  const password = process.env.HOMOLOG_CREDIT_PASSWORD?.trim() || "Homolog-Credit-1.2!";
  const passwordHash = await hashPassword(password);

  const { getPrisma } = await import("../src/lib/db/prisma");
  const { createOrderForUser } = await import("../src/lib/commerce/orders");
  const { hasActiveEntitlement } = await import("../src/lib/commerce/access");
  const { setPurchaseEmailSenderForTests } = await import("../src/lib/email/purchase-mail");
  setPurchaseEmailSenderForTests(async () => {});

  const prisma = getPrisma();
  const now = new Date();

  await prisma.user.upsert({
    where: { id: USER_ID },
    create: {
      id: USER_ID,
      name: "Crédito Homolog",
      email: EMAIL,
      emailVerified: true,
      role: "USER",
      isTestAccount: true,
      createdAt: now,
      updatedAt: now,
    },
    update: {
      email: EMAIL,
      emailVerified: true,
      isTestAccount: true,
      updatedAt: now,
    },
  });
  await prisma.account.upsert({
    where: { id: `${USER_ID}-credential` },
    create: {
      id: `${USER_ID}-credential`,
      accountId: USER_ID,
      providerId: "credential",
      userId: USER_ID,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    },
    update: { password: passwordHash, updatedAt: now },
  });

  let course = await prisma.course.findUnique({ where: { slug: TRAFFIC_COURSE_SLUG } });
  if (!course) {
    course = await prisma.course.create({
      data: {
        slug: TRAFFIC_COURSE_SLUG,
        title: "Tráfego Pago na Prática",
        description: "Fixture crédito",
        status: "PUBLISHED",
        commerceStatus: "AVAILABLE",
        bundlePriceCents: 9990,
        publishedAt: now,
      },
    });
  } else {
    course = await prisma.course.update({
      where: { id: course.id },
      data: {
        status: "PUBLISHED",
        commerceStatus: "AVAILABLE",
        bundlePriceCents: 9990,
        publishedAt: course.publishedAt ?? now,
      },
    });
  }

  const moduleRow = await prisma.module.upsert({
    where: { courseId_slug: { courseId: course.id, slug: MODULE_SLUG } },
    create: {
      courseId: course.id,
      slug: MODULE_SLUG,
      title: "Módulo crédito",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
      bundlePriceCents: 4990,
    },
    update: {
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
      bundlePriceCents: 4990,
    },
  });

  const lesson = await prisma.lesson.upsert({
    where: { slug: LESSON_SLUG },
    create: {
      moduleId: moduleRow.id,
      slug: LESSON_SLUG,
      title: "Aula crédito R$ 29,90",
      summary: "Fixture elegível",
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 2990,
      publishedAt: now,
    },
    update: {
      moduleId: moduleRow.id,
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 2990,
    },
  });

  // Garantir composição mínima (segunda aula) para COURSE cotável.
  await prisma.lesson.upsert({
    where: { slug: `${LESSON_SLUG}-b` },
    create: {
      moduleId: moduleRow.id,
      slug: `${LESSON_SLUG}-b`,
      title: "Aula composição",
      summary: "Fixture",
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 1990,
      publishedAt: now,
    },
    update: {
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
    },
  });

  // Limpa pedidos PENDING anteriores desta fixture (histórico pago permanece).
  const priorPending = await prisma.order.findMany({
    where: { userId: USER_ID, status: "PENDING_PAYMENT" },
    select: { id: true },
  });
  for (const row of priorPending) {
    await prisma.order.update({ where: { id: row.id }, data: { status: "CANCELLED" } });
  }

  let paidLesson = await prisma.order.findFirst({
    where: {
      userId: USER_ID,
      status: "PAID",
      items: { some: { lessonId: lesson.id, productType: "LESSON" } },
    },
    include: { items: true },
  });

  if (!paidLesson) {
    paidLesson = await prisma.order.create({
      data: {
        userId: USER_ID,
        status: "PAID",
        currency: "BRL",
        subtotalCents: 2990,
        creditCents: 0,
        totalCents: 2990,
        checkoutKey: `credit-paid-${randomUUID()}`,
        items: {
          create: {
            productType: "LESSON",
            lessonId: lesson.id,
            titleSnapshot: lesson.title,
            listPriceCents: 2990,
            creditAppliedCents: 0,
            finalPriceCents: 2990,
            lessons: { create: { lessonId: lesson.id } },
            entitlements: {
              create: { userId: USER_ID, lessonId: lesson.id, status: "ACTIVE", grantedAt: now },
            },
          },
        },
        payments: {
          create: {
            provider: "MERCADO_PAGO",
            idempotencyKey: `credit-paid-${randomUUID()}`,
            amountCents: 2990,
            status: "APPROVED",
            providerPaymentId: `mp-credit-paid-${Date.now()}`,
            approvedAt: now,
          },
        },
      },
      include: { items: true },
    });
  }

  const entitled = await hasActiveEntitlement(USER_ID, lesson.id);
  if (!entitled) {
    const itemId = paidLesson.items[0]?.id;
    if (!itemId) throw new Error("pedido pago sem item");
    await prisma.entitlement.upsert({
      where: { orderItemId_lessonId: { orderItemId: itemId, lessonId: lesson.id } },
      create: { userId: USER_ID, lessonId: lesson.id, orderItemId: itemId, status: "ACTIVE", grantedAt: now },
      update: { status: "ACTIVE", revokedAt: null },
    });
  }

  const courseOrder = await createOrderForUser(USER_ID, [{ type: "COURSE", id: course.id }], randomUUID());
  if (!courseOrder.ok) {
    throw new Error(`falha ao criar pedido COURSE: ${courseOrder.message}`);
  }

  const row = await prisma.order.findUnique({
    where: { id: courseOrder.orderId },
    include: { items: true },
  });
  if (!row) throw new Error("pedido COURSE não encontrado");

  if (row.subtotalCents !== 9990 || row.creditCents !== 2990 || row.totalCents !== 7000) {
    throw new Error(
      `valores inesperados: subtotal=${row.subtotalCents} credit=${row.creditCents} total=${row.totalCents}`,
    );
  }

  console.info("[seed-com-offer-credit] ok", {
    email: EMAIL,
    passwordHint: "HOMOLOG_CREDIT_PASSWORD ou Homolog-Credit-1.2!",
    paidLessonOrderId: paidLesson.id,
    courseOrderId: row.id,
    subtotalCents: row.subtotalCents,
    creditCents: row.creditCents,
    totalCents: row.totalCents,
    entitlementPreserved: await hasActiveEntitlement(USER_ID, lesson.id),
    checkoutPath: `/app/checkout?orderId=${row.id}`,
    purchasePath: `/app/compras/${row.id}`,
  });

  setPurchaseEmailSenderForTests(null);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
