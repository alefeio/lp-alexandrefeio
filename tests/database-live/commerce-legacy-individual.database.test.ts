import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { config as loadEnv } from "dotenv";
import test from "node:test";
import { setPurchaseEmailSenderForTests } from "../../src/lib/email/purchase-mail";
import {
  assertIsolatedCommerceDatabaseLive,
  assertIsolatedCommerceLiveConnection,
} from "../../src/lib/db/urls";
import { effectiveCoursePriceCents } from "../../src/lib/commerce/course-price";
import { TRAFFIC_COURSE_SLUG } from "../../src/lib/learning/course-experience";
import { PROVIDER_STATUS_UNKNOWN } from "../../src/lib/commerce/provider";

loadEnv({ path: ".env.commerce-isolated.local", override: true });
delete process.env.VERCEL_ENV;
delete process.env.UNIT_TEST_ISOLATION;

async function requireIsolatedGate() {
  delete process.env.VERCEL_ENV;
  const declared = assertIsolatedCommerceDatabaseLive();
  const probed = await assertIsolatedCommerceLiveConnection();
  assert.equal(probed.live.database, declared.identity.database);
  assert.notEqual((process.env.MERCADO_PAGO_ENV ?? "").toLowerCase(), "production");
  return declared.identity;
}

test("legado avulso piloto: bloqueia fresh, preserva recuperável e não bloqueia COURSE", async () => {
  await requireIsolatedGate();

  const previous = {
    commerce: process.env.COMMERCE_ENABLED,
    mpEnv: process.env.MERCADO_PAGO_ENV,
    key: process.env.NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY,
    token: process.env.MERCADO_PAGO_ACCESS_TOKEN,
    secret: process.env.MERCADO_PAGO_WEBHOOK_SECRET,
    resend: process.env.RESEND_API_KEY,
  };

  process.env.MERCADO_PAGO_ENV = "test";
  process.env.COMMERCE_ENABLED = "true";
  process.env.NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY = "APP_USR-example-public";
  process.env.MERCADO_PAGO_ACCESS_TOKEN = "APP_USR-example-token";
  process.env.MERCADO_PAGO_WEBHOOK_SECRET = "example-webhook-secret";
  delete process.env.RESEND_API_KEY;
  setPurchaseEmailSenderForTests(async () => {});

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;

  const { getPrisma } = await import("../../src/lib/db/prisma");
  const {
    createOrderForUser,
    getResumeCheckoutForUser,
    preparePaymentAttempt,
  } = await import("../../src/lib/commerce/orders");
  const { hasActiveEntitlement } = await import("../../src/lib/commerce/access");
  const { decidePurchaseJourney } = await import("../../src/lib/commerce/purchase-journey");
  const { canCancelAbandonedCheckout } = await import("../../src/lib/commerce/payment-guards");

  const prisma = getPrisma();
  const stamp = Date.now();
  const userId = `legacy-iso-${stamp}`;

  await prisma.user.create({
    data: {
      id: userId,
      name: "LegacyIso",
      email: `legacy-iso-${stamp}@example.com`,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // Curso piloto (slug fixo da política). Reutiliza se já existir no isolado.
  let course = await prisma.course.findUnique({ where: { slug: TRAFFIC_COURSE_SLUG } });
  let createdCourse = false;
  if (!course) {
    course = await prisma.course.create({
      data: {
        slug: TRAFFIC_COURSE_SLUG,
        title: "Tráfego Pago Isolado",
        description: "Fixture legado",
        status: "PUBLISHED",
        commerceStatus: "AVAILABLE",
        bundlePriceCents: 9990,
        publishedAt: new Date(),
      },
    });
    createdCourse = true;
  } else if (course.commerceStatus !== "AVAILABLE" || course.status !== "PUBLISHED") {
    course = await prisma.course.update({
      where: { id: course.id },
      data: {
        status: "PUBLISHED",
        commerceStatus: "AVAILABLE",
        bundlePriceCents: course.bundlePriceCents ?? 9990,
        publishedAt: course.publishedAt ?? new Date(),
      },
    });
  }

  const moduleRow = await prisma.module.create({
    data: {
      courseId: course.id,
      slug: `legacy-mod-${stamp}`,
      title: "Módulo legado",
      description: "Teste",
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
      bundlePriceCents: 4990,
    },
  });
  const lesson = await prisma.lesson.create({
    data: {
      moduleId: moduleRow.id,
      slug: `legacy-aula-${stamp}`,
      title: "Aula legada",
      summary: "Resumo",
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 2990,
      publishedAt: new Date(),
    },
  });
  const lessonB = await prisma.lesson.create({
    data: {
      moduleId: moduleRow.id,
      slug: `legacy-aula-b-${stamp}`,
      title: "Aula B",
      summary: "Resumo",
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 1990,
      publishedAt: new Date(),
    },
  });

  try {
    // 1) Pedido histórico avulso PENDING sem cobrança recuperável (bypass do quote).
    const stale = await prisma.order.create({
      data: {
        userId,
        status: "PENDING_PAYMENT",
        currency: "BRL",
        subtotalCents: 2990,
        creditCents: 0,
        totalCents: 2990,
        checkoutKey: `legacy-stale-${stamp}`,
        items: {
          create: {
            productType: "LESSON",
            lessonId: lesson.id,
            titleSnapshot: "Aula legada",
            listPriceCents: 2990,
            creditAppliedCents: 0,
            finalPriceCents: 2990,
            lessons: { create: { lessonId: lesson.id } },
          },
        },
      },
    });

    const blockedFresh = await preparePaymentAttempt(userId, stale.id);
    assert.equal(blockedFresh.ok, false);
    if (blockedFresh.ok) return;
    assert.equal(blockedFresh.code, "offer_retired_individual");

    const resumeBlocked = await getResumeCheckoutForUser(userId, stale.id);
    assert.equal(resumeBlocked.ok, false);
    if (resumeBlocked.ok) return;
    assert.equal(resumeBlocked.code, "offer_retired_individual");

    const journey = decidePurchaseJourney({
      orderStatus: "PENDING_PAYMENT",
      payments: [],
      abandonable: true,
      retiredIndividualOffer: true,
    });
    assert.equal(journey.kind, "offer_retired");
    assert.equal(journey.primaryCta, "view_course");

    assert.equal(
      canCancelAbandonedCheckout({
        orderStatus: "PENDING_PAYMENT",
        payments: [],
      }),
      true,
    );

    // 2) Cobrança recuperável preexistente: prepare permite resume_idempotent (não cria fresh).
    const recoverable = await prisma.order.create({
      data: {
        userId,
        status: "PENDING_PAYMENT",
        currency: "BRL",
        subtotalCents: 1990,
        creditCents: 0,
        totalCents: 1990,
        checkoutKey: `legacy-recov-${stamp}`,
        items: {
          create: {
            productType: "LESSON",
            lessonId: lessonB.id,
            titleSnapshot: "Aula B",
            listPriceCents: 1990,
            creditAppliedCents: 0,
            finalPriceCents: 1990,
            lessons: { create: { lessonId: lessonB.id } },
          },
        },
        payments: {
          create: {
            provider: "MERCADO_PAGO",
            idempotencyKey: `legacy-recov-${stamp}`,
            amountCents: 1990,
            status: "PENDING",
            providerStatus: PROVIDER_STATUS_UNKNOWN,
            providerPaymentId: null,
          },
        },
      },
      include: { payments: true },
    });
    const recovPrep = await preparePaymentAttempt(userId, recoverable.id);
    assert.equal(recovPrep.ok, true);
    if (!recovPrep.ok) return;
    assert.equal(recovPrep.mode, "resume_idempotent");
    assert.equal(recovPrep.paymentId, recoverable.payments[0]?.id);

    // Encerrar fixture recuperável para não atrapalhar COURSE (não é cancelamento automático de produção).
    await prisma.payment.update({
      where: { id: recoverable.payments[0]!.id },
      data: { status: "REJECTED", providerStatus: "request_failed" },
    });
    await prisma.order.update({ where: { id: recoverable.id }, data: { status: "CANCELLED" } });

    // 3) Checkout do COURSE completo NÃO é bloqueado por overlap do avulso stale sem cobrança recuperável.
    const courseOrder = await createOrderForUser(userId, [{ type: "COURSE", id: course.id }], randomUUID());
    assert.equal(courseOrder.ok, true);
    if (!courseOrder.ok) return;
    assert.equal(courseOrder.totalCents, effectiveCoursePriceCents(course));

    const staleAfter = await prisma.order.findUnique({ where: { id: stale.id } });
    assert.equal(staleAfter?.status, "PENDING_PAYMENT");
    assert.equal(staleAfter?.totalCents, 2990);

    // 4) Pedido já pago + entitlement preservados.
    const paid = await prisma.order.create({
      data: {
        userId,
        status: "PAID",
        currency: "BRL",
        subtotalCents: 2990,
        creditCents: 0,
        totalCents: 2990,
        checkoutKey: `legacy-paid-${stamp}`,
        items: {
          create: {
            productType: "LESSON",
            lessonId: lesson.id,
            titleSnapshot: "Aula legada paga",
            listPriceCents: 2990,
            creditAppliedCents: 0,
            finalPriceCents: 2990,
            lessons: { create: { lessonId: lesson.id } },
            entitlements: {
              create: { userId, lessonId: lesson.id, status: "ACTIVE", grantedAt: new Date() },
            },
          },
        },
        payments: {
          create: {
            provider: "MERCADO_PAGO",
            idempotencyKey: `legacy-paid-${stamp}`,
            amountCents: 2990,
            status: "APPROVED",
            providerPaymentId: `mp-legacy-paid-${stamp}`,
            approvedAt: new Date(),
          },
        },
      },
    });
    assert.equal(await hasActiveEntitlement(userId, lesson.id), true);
    const paidPrep = await preparePaymentAttempt(userId, paid.id);
    assert.equal(paidPrep.ok, false);
    if (paidPrep.ok) return;
    assert.equal(paidPrep.code, "already_paid");

    // 5) Quote continua bloqueando nova aquisição avulsa.
    const newLesson = await createOrderForUser(userId, [{ type: "LESSON", id: lessonB.id }], randomUUID());
    assert.equal(newLesson.ok, false);
  } finally {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.lesson.deleteMany({ where: { id: { in: [lesson.id, lessonB.id] } } });
    await prisma.module.deleteMany({ where: { id: moduleRow.id } });
    if (createdCourse) {
      try {
        await prisma.course.delete({ where: { id: course.id } });
      } catch {
        // Curso pode ter outros vínculos no isolado — ignore.
      }
    }
    if (previous.commerce == null) delete process.env.COMMERCE_ENABLED;
    else process.env.COMMERCE_ENABLED = previous.commerce;
    if (previous.mpEnv == null) delete process.env.MERCADO_PAGO_ENV;
    else process.env.MERCADO_PAGO_ENV = previous.mpEnv;
    if (previous.key == null) delete process.env.NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY;
    else process.env.NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY = previous.key;
    if (previous.token == null) delete process.env.MERCADO_PAGO_ACCESS_TOKEN;
    else process.env.MERCADO_PAGO_ACCESS_TOKEN = previous.token;
    if (previous.secret == null) delete process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    else process.env.MERCADO_PAGO_WEBHOOK_SECRET = previous.secret;
    if (previous.resend == null) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previous.resend;
    setPurchaseEmailSenderForTests(null);
  }
});
