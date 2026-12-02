/**
 * COM-PROMO-1.1 / 1.2 — oferta de curso, pedido com snapshot, auditoria e rollback atômico (banco isolado).
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { config as loadEnv } from "dotenv";
import test from "node:test";
import {
  contingencyWithdrawCourseSale,
  recoverCourseOfferToApprovedEffective,
  updateCourseOffer,
  UNCHANGED_OFFER_MESSAGE,
} from "../../src/lib/admin/pricing-offer-write";
import { updateProductPriceWithDb } from "../../src/lib/admin/pricing-write";
import { CONFLICT_MESSAGE } from "../../src/lib/admin/pricing-core";
import { effectiveCoursePriceCents } from "../../src/lib/commerce/course-price";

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
  await prisma.order.update({ where: { id: orderNormal.orderId }, data: { status: "CANCELLED" } });

  // Reuso do mesmo checkoutKey após mudança de oferta: metadado vem do snapshot do pedido.
  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const reactivated = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "79,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: true,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(reactivated.ok, true);
  const userReuse = `com-promo-reuse-${stamp}`;
  await prisma.user.create({
    data: {
      id: userReuse,
      name: "Aluno Reuse",
      email: `com-promo-reuse-${stamp}@example.com`,
      emailVerified: true,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });
  const checkoutKeyReuse = randomUUID();
  const first = await createOrderForUser(userReuse, [{ type: "COURSE", id: course.id }], checkoutKeyReuse);
  assert.equal(first.ok, true, first.ok ? "" : first.message);
  if (!first.ok) return;
  assert.equal(first.coursePromotionActive, true);
  assert.equal(first.totalCents, 2990);
  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const endPromo = await updateCourseOffer(actor, {
    courseId: course.id,
    normalAmountBrl: "79,90",
    promotionalAmountBrl: "29,90",
    promotionEnabled: false,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(endPromo.ok, true);
  const reused = await createOrderForUser(userReuse, [{ type: "COURSE", id: course.id }], checkoutKeyReuse);
  assert.equal(reused.ok, true, reused.ok ? "" : reused.message);
  if (!reused.ok) return;
  assert.equal(reused.orderId, first.orderId);
  assert.equal(reused.totalCents, 2990);
  assert.equal(reused.coursePromotionActive, true);

  // Concorrência administrativa CAS: uma gravação vence, a outra conflita.
  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const expectedAt = current.updatedAt.toISOString();
  const [a, b] = await Promise.all([
    updateCourseOffer(actor, {
      courseId: course.id,
      normalAmountBrl: "69,90",
      promotionalAmountBrl: "19,90",
      promotionEnabled: true,
      expectedUpdatedAt: expectedAt,
      confirmAvailable: true,
    }),
    updateCourseOffer(actor, {
      courseId: course.id,
      normalAmountBrl: "59,90",
      promotionalAmountBrl: "15,90",
      promotionEnabled: true,
      expectedUpdatedAt: expectedAt,
      confirmAvailable: true,
    }),
  ]);
  const wins = [a, b].filter((r) => r.ok).length;
  const conflicts = [a, b].filter((r) => !r.ok && r.message === CONFLICT_MESSAGE).length;
  assert.equal(wins, 1);
  assert.equal(conflicts, 1);

  // Falha na auditoria: oferta não muda.
  current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const beforeAuditFail = {
    bundle: current.bundlePriceCents,
    promo: current.promotionalPriceCents,
    enabled: current.promotionEnabled,
    audits: await prisma.adminAuditLog.count({
      where: { targetId: course.id, action: "course_price_offer_set" },
    }),
  };
  process.env.COM_PROMO_FORCE_AUDIT_FAIL = "1";
  try {
    await assert.rejects(
      () =>
        updateCourseOffer(actor, {
          courseId: course.id,
          normalAmountBrl: "49,90",
          promotionalAmountBrl: "9,90",
          promotionEnabled: true,
          expectedUpdatedAt: current.updatedAt.toISOString(),
          confirmAvailable: true,
        }),
      /audit_write_failed/,
    );
  } finally {
    delete process.env.COM_PROMO_FORCE_AUDIT_FAIL;
  }
  const afterAuditFail = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  assert.equal(afterAuditFail.bundlePriceCents, beforeAuditFail.bundle);
  assert.equal(afterAuditFail.promotionalPriceCents, beforeAuditFail.promo);
  assert.equal(afterAuditFail.promotionEnabled, beforeAuditFail.enabled);
  assert.equal(
    await prisma.adminAuditLog.count({ where: { targetId: course.id, action: "course_price_offer_set" } }),
    beforeAuditFail.audits,
  );
});

test("COM-PROMO-1.2: rollback atômico 9990/2990/ativa → 2990/null/off + contingência NOT_FOR_SALE", async () => {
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
  const adminId = `com-promo-rb-admin-${stamp}`;
  const userId = `com-promo-rb-user-${stamp}`;

  await prisma.user.create({
    data: {
      id: adminId,
      name: "Admin Rollback",
      email: `com-promo-rb-admin-${stamp}@example.com`,
      emailVerified: true,
      role: "ADMIN",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });
  await prisma.user.create({
    data: {
      id: userId,
      name: "Aluno Rollback",
      email: `com-promo-rb-user-${stamp}@example.com`,
      emailVerified: true,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  const course = await prisma.course.create({
    data: {
      slug: `com-promo-rb-${stamp}`,
      title: "Curso rollback",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
      bundlePriceCents: 9990,
      promotionalPriceCents: 2990,
      promotionEnabled: true,
      publishedAt: new Date(),
    },
  });
  const moduleRow = await prisma.module.create({
    data: {
      courseId: course.id,
      slug: "mod-rb",
      title: "Módulo",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "NOT_FOR_SALE",
    },
  });
  await prisma.lesson.create({
    data: {
      moduleId: moduleRow.id,
      slug: `com-promo-rb-l-${stamp}`,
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
  assert.equal(effectiveCoursePriceCents(course), 2990);

  const priorOrder = await createOrderForUser(userId, [{ type: "COURSE", id: course.id }], randomUUID());
  assert.equal(priorOrder.ok, true, priorOrder.ok ? "" : priorOrder.message);
  if (!priorOrder.ok) return;
  assert.equal(priorOrder.totalCents, 2990);
  const priorItem = await prisma.orderItem.findFirst({ where: { orderId: priorOrder.orderId } });
  assert.equal(priorItem?.listPriceCents, 2990);
  assert.equal(priorItem?.promotionActive, true);

  const current = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  const recovered = await recoverCourseOfferToApprovedEffective(actor, {
    courseId: course.id,
    expectedUpdatedAt: current.updatedAt.toISOString(),
    confirmAvailable: true,
  });
  assert.equal(recovered.ok, true, recovered.ok ? "" : recovered.message);

  const after = await prisma.course.findUniqueOrThrow({ where: { id: course.id } });
  assert.equal(after.bundlePriceCents, 2990);
  assert.equal(after.promotionalPriceCents, null);
  assert.equal(after.promotionEnabled, false);
  assert.equal(effectiveCoursePriceCents(after), 2990);
  assert.equal(
    await prisma.adminAuditLog.count({
      where: { targetId: course.id, action: "course_price_offer_set" },
    }),
    1,
  );

  const priorAfter = await prisma.orderItem.findFirst({ where: { orderId: priorOrder.orderId } });
  assert.equal(priorAfter?.listPriceCents, 2990);
  assert.equal(priorAfter?.finalPriceCents, priorItem?.finalPriceCents);
  assert.equal(priorAfter?.promotionActive, true);

  // Contingência: se Admin de oferta falhar, retirar de venda impede novas aquisições.
  const course2 = await prisma.course.create({
    data: {
      slug: `com-promo-ctg-${stamp}`,
      title: "Curso contingência",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "AVAILABLE",
      bundlePriceCents: 9990,
      promotionalPriceCents: 2990,
      promotionEnabled: true,
      publishedAt: new Date(),
    },
  });
  const module2 = await prisma.module.create({
    data: {
      courseId: course2.id,
      slug: "mod-ctg",
      title: "Módulo",
      description: "Fixture",
      status: "PUBLISHED",
      commerceStatus: "NOT_FOR_SALE",
    },
  });
  await prisma.lesson.create({
    data: {
      moduleId: module2.id,
      slug: `com-promo-ctg-l-${stamp}`,
      title: "Aula",
      summary: "Resumo",
      status: "PUBLISHED",
      accessType: "PAID",
      commerceStatus: "AVAILABLE",
      priceCents: 1990,
      publishedAt: new Date(),
    },
  });

  const withdrawn = await contingencyWithdrawCourseSale(actor, {
    courseId: course2.id,
    expectedUpdatedAt: course2.updatedAt.toISOString(),
    reason: "Admin indisponível; bloquear aquisições até rollback de oferta",
  });
  assert.equal(withdrawn.ok, true, withdrawn.ok ? "" : withdrawn.message);
  const afterWithdraw = await prisma.course.findUniqueOrThrow({ where: { id: course2.id } });
  assert.equal(afterWithdraw.commerceStatus, "NOT_FOR_SALE");
  assert.equal(afterWithdraw.bundlePriceCents, 9990);
  assert.equal(afterWithdraw.promotionalPriceCents, 2990);
  assert.equal(afterWithdraw.promotionEnabled, true);
  assert.equal(
    await prisma.adminAuditLog.count({
      where: { targetId: course2.id, action: "course_sale_withdraw_contingency" },
    }),
    1,
  );

  const blocked = await createOrderForUser(userId, [{ type: "COURSE", id: course2.id }], randomUUID());
  assert.equal(blocked.ok, false);
});
