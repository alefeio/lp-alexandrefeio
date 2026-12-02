import assert from "node:assert/strict";
import test from "node:test";
import {
  assertAuthorizedProductionMigrate,
  assertMigrationTargetAllowed,
  COM_PROMO_1_AUTHORIZED_MIGRATIONS,
  evaluateAuthorizedProductionMigrate,
  pendingMatchesAuthorized,
  readMigrationDatabaseHost,
} from "../src/lib/db/urls";

const baseOk = {
  DATABASE_ENV: "production",
  PRODUCTION_MIGRATE_LOCAL_OPERATOR: "1",
  PRODUCTION_MIGRATE_CONFIRM: "production",
  PRODUCTION_MIGRATE_NAME: "20261111010000_add_personal_note",
  PRODUCTION_MIGRATE_HOST: "db.prisma.io",
  POSTGRES_URL: "postgresql://user:secret@db.prisma.io:5432/postgres",
};

const comPromoOk = {
  ...baseOk,
  PRODUCTION_MIGRATE_NAME: undefined,
  PRODUCTION_MIGRATE_NAMES: COM_PROMO_1_AUTHORIZED_MIGRATIONS.join(","),
};

test("assertMigrationTargetAllowed continua bloqueando Production", () => {
  assert.throws(
    () => assertMigrationTargetAllowed({ DATABASE_ENV: "production" }),
    /Refusing to migrate/,
  );
  assert.throws(
    () => assertMigrationTargetAllowed({ VERCEL_ENV: "production", DATABASE_ENV: "development" }),
    /VERCEL_ENV=production/,
  );
});

test("readMigrationDatabaseHost não depende de credenciais no retorno", () => {
  assert.equal(readMigrationDatabaseHost({ POSTGRES_URL: baseOk.POSTGRES_URL }), "db.prisma.io");
  assert.equal(readMigrationDatabaseHost({}), null);
});

test("produção autorizada exige confirmações e host coincidente (unitária)", () => {
  const ok = evaluateAuthorizedProductionMigrate({
    env: baseOk,
    migrationNames: ["20261111010000_add_personal_note"],
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.actualHost, "db.prisma.io");
    assert.deepEqual(ok.migrationNames, ["20261111010000_add_personal_note"]);
  }
});

test("produção autorizada aceita lista COM-PROMO-1 via PRODUCTION_MIGRATE_NAMES", () => {
  const ok = evaluateAuthorizedProductionMigrate({
    env: comPromoOk,
    migrationNames: [...COM_PROMO_1_AUTHORIZED_MIGRATIONS],
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.migrationNames, [...COM_PROMO_1_AUTHORIZED_MIGRATIONS]);
  }
});

test("compat migrationName espelha lista unitária", () => {
  const ok = evaluateAuthorizedProductionMigrate({
    env: baseOk,
    migrationName: "20261111010000_add_personal_note",
    migrationNames: [],
  });
  assert.equal(ok.ok, true);
});

test("VERCEL=1 de env pull local não bloqueia; runtime real sim", () => {
  const localPull = evaluateAuthorizedProductionMigrate({
    env: { ...baseOk, VERCEL: "1", VERCEL_ENV: "production" },
    migrationNames: ["20261111010000_add_personal_note"],
  });
  assert.equal(localPull.ok, true);

  const platform = evaluateAuthorizedProductionMigrate({
    env: { ...baseOk, VERCEL: "1", VERCEL_REGION: "gru1" },
    migrationNames: ["20261111010000_add_personal_note"],
  });
  assert.equal(platform.ok, false);
  if (!platform.ok) assert.match(platform.message, /runtime da plataforma/);
});

test("recusa sem confirmação de operador local", () => {
  const result = evaluateAuthorizedProductionMigrate({
    env: { ...baseOk, PRODUCTION_MIGRATE_LOCAL_OPERATOR: undefined },
    migrationNames: ["20261111010000_add_personal_note"],
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.message, /LOCAL_OPERATOR/);
});

test("recusa rótulo não-production sem contornar para development", () => {
  const result = evaluateAuthorizedProductionMigrate({
    env: { ...baseOk, DATABASE_ENV: "development" },
    migrationNames: ["20261111010000_add_personal_note"],
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.message, /DATABASE_ENV=production/);
});

test("recusa nome de migration divergente", () => {
  const result = evaluateAuthorizedProductionMigrate({
    env: baseOk,
    migrationNames: ["20260101000000_other"],
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.message, /não confere/);
});

test("recusa lista solicitada diferente de PRODUCTION_MIGRATE_NAMES", () => {
  const result = evaluateAuthorizedProductionMigrate({
    env: comPromoOk,
    migrationNames: [COM_PROMO_1_AUTHORIZED_MIGRATIONS[0]],
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.message, /não confere/);
});

test("recusa host físico divergente", () => {
  const result = evaluateAuthorizedProductionMigrate({
    env: {
      ...baseOk,
      POSTGRES_URL: "postgresql://user:secret@elsewhere.example:5432/postgres",
    },
    migrationNames: ["20261111010000_add_personal_note"],
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.message, /Host físico/);
});

test("assertAuthorizedProductionMigrate lança na recusa", () => {
  assert.throws(
    () =>
      assertAuthorizedProductionMigrate({
        env: { ...baseOk, PRODUCTION_MIGRATE_CONFIRM: "no" },
        migrationNames: ["20261111010000_add_personal_note"],
      }),
    /PRODUCTION_MIGRATE_CONFIRM/,
  );
});

test("pendingMatchesAuthorized exige igualdade exata e ordem", () => {
  const authorized = [...COM_PROMO_1_AUTHORIZED_MIGRATIONS];
  assert.equal(pendingMatchesAuthorized(authorized, authorized).ok, true);

  const onlyFirst = pendingMatchesAuthorized(authorized, [authorized[0]]);
  assert.equal(onlyFirst.ok, false);
  if (!onlyFirst.ok) assert.match(onlyFirst.message, /≠|posição/);

  const wrongOrder = pendingMatchesAuthorized(
    [authorized[1], authorized[0]],
    authorized,
  );
  assert.equal(wrongOrder.ok, false);

  const unexpected = pendingMatchesAuthorized(
    [...authorized, "20269999000000_extra"],
    authorized,
  );
  assert.equal(unexpected.ok, false);

  const incorrect = pendingMatchesAuthorized(
    authorized,
    [authorized[0], "20269999000000_wrong"],
  );
  assert.equal(incorrect.ok, false);
});
