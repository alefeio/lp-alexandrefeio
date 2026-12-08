/**
 * LOCAL-ADMIN-UAT-PREP — valida isolamento e garante admin local (somente commerce_qa).
 * Não toca Production. Não envia e-mail.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  assertIsolatedCommerceLiveConnection,
  evaluateIsolatedCommerceDatabaseLive,
} from "../src/lib/db/urls";

loadEnv({ path: ".env.commerce-isolated.local", override: true });

const ADMIN_EMAIL = "com-audit-admin@example.com";
const ADMIN_PASSWORD = "Homolog-Audit-1.2!";
const CREDENTIALS_DIR = "C:\\AleFeio\\Projetos\\AleFeio\\Projetos\\private-local\\com-leads-homolog";
const CREDENTIALS_FILE = join(CREDENTIALS_DIR, "credenciais-locais.txt");

async function main() {
  process.env.DATABASE_ENV = "test";
  process.env.MERCADO_PAGO_ENV = "test";
  process.env.CONTACT_EMAIL_TRANSPORT = "disabled";
  delete process.env.VERCEL_ENV;
  delete process.env.RESEND_API_KEY;
  delete process.env.CONTACT_TO_EMAIL;
  delete process.env.CONTACT_FROM_EMAIL;
  delete process.env.CONTACT_REPLY_TO_EMAIL;
  delete process.env.CONTACT_EMAIL_MOCK_RESULT;

  const evaluated = evaluateIsolatedCommerceDatabaseLive(process.env);
  if (!evaluated.ok) {
    console.log(JSON.stringify({ ok: false, stage: "isolation_eval", message: evaluated.message }, null, 2));
    process.exit(2);
  }

  const probed = await assertIsolatedCommerceLiveConnection(process.env);
  if (probed.live.database !== "commerce_qa") {
    console.log(JSON.stringify({ ok: false, stage: "wrong_database", live: probed.live }, null, 2));
    process.exit(2);
  }

  const g = globalThis as unknown as { prisma?: unknown };
  delete g.prisma;
  const { getPrisma } = await import("../src/lib/db/prisma");
  const prisma = getPrisma();

  const existing = await prisma.user.findFirst({
    where: { email: ADMIN_EMAIL },
    select: { id: true, email: true, role: true, name: true },
  });

  const { hashPassword } = await import("better-auth/crypto");
  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  let accountAction: "REUSED" | "CREATED" | "RECOVERED" = "REUSED";

  if (!existing) {
    accountAction = "CREATED";
    const id = "com-audit-homolog-admin";
    await prisma.user.create({
      data: {
        id,
        name: "Admin Homolog",
        email: ADMIN_EMAIL,
        emailVerified: true,
        role: "ADMIN",
        isTestAccount: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    await prisma.account.create({
      data: {
        id: `${id}-credential`,
        accountId: id,
        providerId: "credential",
        userId: id,
        password: passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  } else {
    if (existing.role !== "ADMIN") {
      await prisma.user.update({ where: { id: existing.id }, data: { role: "ADMIN", emailVerified: true } });
      accountAction = "RECOVERED";
    }
    const account = await prisma.account.findFirst({
      where: { userId: existing.id, providerId: "credential" },
    });
    if (!account) {
      accountAction = "RECOVERED";
      await prisma.account.create({
        data: {
          id: `${existing.id}-credential`,
          accountId: existing.id,
          providerId: "credential",
          userId: existing.id,
          password: passwordHash,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
    } else {
      // Garante senha homolog conhecida sem alterar o fluxo de auth.
      await prisma.account.update({
        where: { id: account.id },
        data: { password: passwordHash, updatedAt: new Date() },
      });
      if (accountAction === "REUSED") accountAction = "REUSED";
    }
    await prisma.user.update({
      where: { id: existing.id },
      data: { emailVerified: true, updatedAt: new Date() },
    });
  }

  const leadCount = await prisma.contactLead.count();
  let syntheticLeadId: string | null = null;
  if (leadCount === 0) {
    const { submitLead } = await import("../src/app/actions/submit-lead");
    const submissionId = crypto.randomUUID();
    const result = await submitLead({
      name: "Maria Homolog",
      company: "Loja Norte Homolog",
      whatsapp: "(91) 98888-7011",
      email: "maria.homolog@loja-norte.com.br",
      objective: "delegar-implantacao",
      extra: "",
      startedAt: Date.now() - 5_000,
      submissionId,
      sourcePath: "/trafego-pago?modalidade=delegar-implantacao",
    });
    if (result.ok) syntheticLeadId = result.leadId;
  }

  mkdirSync(CREDENTIALS_DIR, { recursive: true });
  const body = [
    "COM-LEADS-1.2 — homologação local isolada (commerce_qa / :3011)",
    "NÃO usar em Production. NÃO versionar este arquivo.",
    "",
    "LOGIN: http://127.0.0.1:3011/entrar?next=%2Fadmin%2Fleads",
    "ADMIN: http://127.0.0.1:3011/admin/leads",
    "",
    `E-mail: ${ADMIN_EMAIL}`,
    `Senha: ${ADMIN_PASSWORD}`,
    "",
    "Transporte de e-mail: CONTACT_EMAIL_TRANSPORT=disabled",
    "Subir servidor: npm run com-leads:uat:start",
    "Escopo padrão da listagem: Comerciais (use Testes/Todos para @example.com).",
    "",
    "Abrir no Explorer:",
    CREDENTIALS_FILE,
    "",
    `Gerado em: ${new Date().toISOString()}`,
    `Ação da conta: ${accountAction}`,
  ].join("\n");
  writeFileSync(CREDENTIALS_FILE, body, { encoding: "utf8", mode: 0o600 });

  const admin = await prisma.user.findFirst({
    where: { email: ADMIN_EMAIL },
    select: { id: true, role: true, emailVerified: true },
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        accountAction,
        admin: { id: admin?.id, role: admin?.role, emailVerified: admin?.emailVerified },
        leadCount: await prisma.contactLead.count(),
        syntheticLeadId,
        credentialsFile: CREDENTIALS_FILE,
        isolation: {
          host: probed.declared.host,
          port: probed.declared.port,
          database: probed.live.database,
          productionHostMatch: false,
          valueHash12: probed.declared.valueHash12,
        },
        realEmailDisabled: true,
        contactEmailTransport: process.env.CONTACT_EMAIL_TRANSPORT,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Error" }));
  process.exit(1);
});
