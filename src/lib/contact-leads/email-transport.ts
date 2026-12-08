/**
 * Controle explícito do transporte de e-mail para notificações comerciais de ContactLead.
 * Produção: ausente → resend (compatível).
 * Local/QA/CI: ausente ou inválido → disabled (fail-safe, mesmo com chave presente).
 */

export type ContactEmailTransportMode = "resend" | "disabled" | "mock";

export type ContactEmailMockOutcome = "accepted" | "failed" | "unknown";

export type ResolvedContactEmailTransport = {
  mode: ContactEmailTransportMode;
  source: "explicit" | "default_production" | "default_non_production" | "invalid_fail_safe";
  reason: string;
};

export function isProductionLikeEmailEnv(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const databaseEnv = (env.DATABASE_ENV ?? "").trim().toLowerCase();
  const vercelEnv = (env.VERCEL_ENV ?? "").trim().toLowerCase();
  return databaseEnv === "production" || vercelEnv === "production";
}

export function resolveContactEmailTransport(
  env: Record<string, string | undefined> = process.env,
): ResolvedContactEmailTransport {
  const raw = (env.CONTACT_EMAIL_TRANSPORT ?? "").trim().toLowerCase();
  if (raw === "resend" || raw === "disabled" || raw === "mock") {
    return {
      mode: raw,
      source: "explicit",
      reason: `CONTACT_EMAIL_TRANSPORT=${raw}`,
    };
  }

  if (raw === "") {
    if (isProductionLikeEmailEnv(env)) {
      return {
        mode: "resend",
        source: "default_production",
        reason: "unset_defaults_to_resend_in_production",
      };
    }
    return {
      mode: "disabled",
      source: "default_non_production",
      reason: "unset_defaults_to_disabled_outside_production",
    };
  }

  return {
    mode: "disabled",
    source: "invalid_fail_safe",
    reason: `invalid_CONTACT_EMAIL_TRANSPORT=${raw}`,
  };
}

export function resolveContactEmailMockOutcome(
  env: Record<string, string | undefined> = process.env,
): ContactEmailMockOutcome {
  const raw = (env.CONTACT_EMAIL_MOCK_RESULT ?? "").trim().toLowerCase();
  if (raw === "failed" || raw === "unknown" || raw === "accepted") return raw;
  return "accepted";
}

/** Identificadores mock jamais imitam formato de mensagem real do provedor. */
export function buildMockProviderMessageId(leadId: string, kind: string, attempt: number): string {
  return `mock:contact-lead/${leadId}/${kind}/${attempt}`;
}

export type ContactLeadResendSendResult = {
  error: { name: string; statusCode: number | null } | null;
  data: { id: string } | null;
};

export type ContactLeadResendClient = {
  emails: {
    send: (
      payload: Record<string, unknown>,
      options?: { idempotencyKey?: string },
    ) => Promise<ContactLeadResendSendResult>;
  };
};

export type ContactLeadResendFactory = (apiKey: string) => ContactLeadResendClient;

let resendFactoryForTests: ContactLeadResendFactory | null = null;

/** Somente testes. Substitui a fábrica do cliente Resend. */
export function setContactLeadResendFactoryForTests(factory: ContactLeadResendFactory | null) {
  resendFactoryForTests = factory;
}

export function getContactLeadResendFactoryForTests(): ContactLeadResendFactory | null {
  return resendFactoryForTests;
}
