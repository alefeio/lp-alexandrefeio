/**
 * COM-PROMO-1.1 — oferta de curso, pedido com snapshot e auditoria (banco isolado).
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { config as loadEnv } from "dotenv";
import test from "node:test";
import { updateCourseOffer, UNCHANGED_OFFER_MESSAGE } from "../../src/lib/admin/pricing-offer-write";
import { updateProductPriceWithDb } from "../../src/lib/admin/pricing-write";
import { CONFLICT_MESSAGE } from "../../src/lib/admin/pricing-core";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

test("COM-PROMO-1: oferta, pedido, snapshot, legado course write e permissões", async () => {
  const { assertIsolatedCommerceLiveConnection, evaluateIsolatedCommerceDatabaseLive } = await import(
    "../../src/lib/db/urls"
  );
  const isolated = evaluateIsolatedCommerceDatabaseLive(process.env);
  assert.equal(isolated.ok, true, isolated.ok ? "" : isolated.message);
  await assertIsolatedCommerceLiveConnection(process.env);

  process.env.DATABASE_ENV = "test";
  delete process.env.VERCEL_ENV;
  process.env.MERCADO_PAGO_ENV = "test";
  process.env.COMMERCE_ENABLED = "true";

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;
  const { getPrisma } = await import("../../src/lib/db/prisma");
  const { createOrderForUser } = await import("../../src/lib/commerce/orders");
  const prisma = getPrisma();
  const stamp = Date.now();
  const adminId = `com-promo-admin-${stamp}`;
  const userId = `com-promo-user-${stamp}`;

  await prisma.user.create({
    data: {
      id: adminId,
      name: "Admin Promo",
      email: `com-promo-admin-${stamp}@example.com`,
      emailVerified: true,
      role: "ADMIN",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });
  await prisma.user.create({
    data: {
      id: userId,
      name: "Aluno Promo",
      email: `com-promo-user-${stamp}@example.com`,
      emailVerified: true,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  const course = await prisma.course.create({
    data: {
      slug: `com-promo-${stamp}`,
      title: "Curso promo",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
      bundlePriceCents: 9990,
      promotionalPriceCents: null,
      promotionEnabled: false,
      publishedAt: new Date(),
    },
  });
  const moduleRow = await prisma.module.create({
    data: {
      courseId: course.id,
      slug: "mod",
      title: "Módulo",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "NOT_FOR_SALE",
    },
  });
  await prisma.lesson.create({
    data: {
      moduleId: moduleRow.id,
      slug: `com-promo-l-${stamp}`,
      title: "Aula paga",
      summary: "Resumo",
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 4990,
      publishedAt: new Date(),
    },
  });

  const actor = { userId: adminId, role: "ADMIN" };
  const denied = await updateCourseOffer(
    { userId, role: "USER" },
    {
      courseId: course.id,
      normalAmountBrl: "99,90",
      promotionalAmountBrl: "29,90",
      promotionEnabled: true,
      expectedUpdatedAt: course.updatedAt.toISOString(),
      confirmAvailable: true,
    },
  );
  assert.equal(denied.ok, false);

  const invalid = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "99,90",
    promotionalAmountBrl: "99,90",
    promotionEnabled: true,
    expectedUpdatedAt: course.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(invalid.ok, false);

  let current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const staged = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "99,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: false,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(staged.ok, true);
  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  assert.equal(current.promotionalPriceCents, 2990);
  assert.equal(current.promotionEnabled, false);

  const activated = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "99,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: true,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(activated.ok, true);
  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  assert.equal(current.promotionEnabled, true);

  const noop = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "99,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: true,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(noop.ok, true);
  assert.equal(noop.message, UNCHANGED_OFFER_MESSAGE);
  assert.equal(await prisma.adminAuditLog.count({ where: { targetId: course.id, action: "course_price_offer_set" } }), 2);

  const legacy = await updateProductPriceWithDb(prisma as never, actor, {
    target: "course",
    id: course.id,
    amountBrl: "10,00",
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(legacy.ok, false);
  assert.match(legacy.ok ? "" : legacy.message, /oferta do curso/i);
  assert.equal((await prisma.course.findUniqueOrThrow({ where: { id: course.id } })).bundlePriceCents, 9990);

  const conflict = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "89,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: true,
    expectedUpdatedAt: "2000-01-01T00:00:00.000Z",
    confirmAvailable: true,
  });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.ok ? "" : conflict.message, CONFLICT_MESSAGE);

  const order = await createOrderForUser(userId, [{ type: "COURSE", id: course.id }], randomUUID());
  assert.equal(order.ok, true, order.ok ? "" : order.message);
  if (!order.ok) return;
  assert.equal(order.totalCents, 2990);
  const item = await prisma.orderItem.findFirst({ where: { orderId: order.orderId } });
  assert.equal(item?.listPriceCents, 2990);
  assert.equal(item?.promotionActive, true);
  assert.equal(item?.finalPriceCents, 2990);

  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const raised = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "79,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: true,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(raised.ok, true);
  const afterRaise = await prisma.orderItem.findFirst({ where: { orderId: order.orderId } });
  assert.equal(afterRaise?.listPriceCents, 2990);
  assert.equal(afterRaise?.promotionActive, true);

  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const disabled = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "79,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: false,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(disabled.ok, true);
  const afterOff = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  assert.equal(afterOff.promotionEnabled, false);
  assert.equal(afterOff.promotionalPriceCents, 2990);

  const userB = `com-promo-user-b-${stamp}`;
  await prisma.user.create({
    data: {
      id: userB,
      name: "Aluno B",
      email: `com-promo-user-b-${stamp}@example.com`,
      emailVerified: true,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });
  const orderNormal = await createOrderForUser(userB, [{ type: "COURSE", id: course.id }], randomUUID());
  assert.equal(orderNormal.ok, true, orderNormal.ok ? "" : orderNormal.message);
  if (!orderNormal.ok) return;
  assert.equal(orderNormal.totalCents, 7990);
  const normalItem = await prisma.orderItem.findFirst({ where: { orderId: orderNormal.orderId } });
  assert.equal(normalItem?.listPriceCents, 7990);
  assert.equal(normalItem?.promotionActive, false);
});
