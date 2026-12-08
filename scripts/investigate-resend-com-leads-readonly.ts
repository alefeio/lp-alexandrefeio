/**
 * Gate C — investigação somente leitura do Resend.
 * PII completo vai para diretório FORA do repositório.
 * Relatório público (docs) deve usar apenas agregados.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

type ListedEmail = {
  id: string;
  created_at?: string;
  last_event?: string;
  to?: string[];
  from?: string;
  subject?: string;
};

type DetailedEmail = ListedEmail & {
  html?: string | null;
  text?: string | null;
  reply_to?: string[];
};

type Class =
  | "formulario_comercial_admin"
  | "confirmacao_visitante"
  | "compra"
  | "cadastro_auth"
  | "teste"
  | "outra"
  | "indeterminada";

function classify(subject: string, from: string, to: string[]): Class {
  const s = subject.toLowerCase();
  const blob = `${subject} ${from} ${to.join(" ")}`.toLowerCase();
  if (s.includes("novo contato pelo site")) return "formulario_comercial_admin";
  if (s.includes("recebi seu contato")) return "confirmacao_visitante";
  if (s.includes("compra") || s.includes("pedido") || s.includes("pagamento")) return "compra";
  if (s.includes("verificar") || s.includes("senha") || s.includes("confirma") && s.includes("conta")) {
    return "cadastro_auth";
  }
  if (blob.includes("teste") || blob.includes("example.com") || blob.includes("+test")) return "teste";
  if (s.includes("contato")) return "indeterminada";
  return "outra";
}

function redactEmail(value: string | undefined): string {
  if (!value) return "(ausente)";
  const [user, domain] = value.split("@");
  if (!domain) return "(inválido)";
  const u = user.length <= 2 ? "*" : `${user.slice(0, 1)}***${user.slice(-1)}`;
  return `${u}@${domain}`;
}

function extractCommercialHints(detail: DetailedEmail): {
  complete: boolean;
  partial: boolean;
  fields: string[];
} {
  const text = `${detail.text ?? ""}\n${detail.html ?? ""}`;
  const fields: string[] = [];
  if (/nome/i.test(text)) fields.push("nome");
  if (/empresa/i.test(text)) fields.push("empresa");
  if (/whatsapp|wa\.me/i.test(text)) fields.push("whatsapp");
  if (/e-?mail/i.test(text)) fields.push("email");
  if (/objetivo|interesse|modalidade/i.test(text)) fields.push("objetivo");
  const complete = ["nome", "empresa", "whatsapp", "email"].every((item) => fields.includes(item));
  return { complete, partial: fields.length > 0 && !complete, fields };
}

async function listAll(apiKey: string): Promise<ListedEmail[]> {
  const out: ListedEmail[] = [];
  let after: string | undefined;
  for (let page = 0; page < 20; page += 1) {
    const url = new URL("https://api.resend.com/emails");
    url.searchParams.set("limit", "100");
    if (after) url.searchParams.set("after", after);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } });
    const body = (await res.json()) as { data?: ListedEmail[]; object?: string };
    if (!res.ok) throw new Error(`list_http_${res.status}`);
    const batch = body.data ?? [];
    out.push(...batch);
    if (batch.length < 100) break;
    after = batch[batch.length - 1]?.id;
    if (!after) break;
  }
  return out;
}

async function getOne(apiKey: string, id: string): Promise<DetailedEmail | null> {
  const res = await fetch(`https://api.resend.com/emails/${id}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (res.status === 403 || res.status === 401) {
    return null;
  }
  if (!res.ok) throw new Error(`get_http_${res.status}`);
  return (await res.json()) as DetailedEmail;
}

async function main() {
  const apiKey = process.env.RESEND_API_KEY ?? "";
  const from = process.env.CONTACT_FROM_EMAIL ?? "";
  const to = process.env.CONTACT_TO_EMAIL ?? "";
  if (!apiKey) {
    console.log(JSON.stringify({ ok: false, blocker: "missing_RESEND_API_KEY" }));
    process.exit(1);
  }

  const privateDir = join("C:\\AleFeio\\Projetos\\AleFeio\\Projetos\\private-local", "com-leads-resend");
  mkdirSync(privateDir, { recursive: true });

  const listed = await listAll(apiKey);
  const rows = [];
  let contentBlocked = 0;
  let commercialAdmin = 0;
  let confirmation = 0;
  let completeRecoverable = 0;
  let partialRecoverable = 0;
  let tests = 0;
  let unrelated = 0;

  for (const item of listed) {
    const detail = await getOne(apiKey, item.id);
    if (!detail) {
      contentBlocked += 1;
      rows.push({
        id: item.id,
        created_at: item.created_at ?? null,
        last_event: item.last_event ?? null,
        class: "indeterminada",
        blocker: "get_email_forbidden_or_unavailable",
      });
      continue;
    }

    const subject = detail.subject ?? "";
    const recipients = detail.to ?? [];
    const klass = classify(subject, detail.from ?? "", recipients);
    const hints = extractCommercialHints(detail);
    if (klass === "formulario_comercial_admin") {
      commercialAdmin += 1;
      if (hints.complete) completeRecoverable += 1;
      else if (hints.partial) partialRecoverable += 1;
    } else if (klass === "confirmacao_visitante") confirmation += 1;
    else if (klass === "teste") tests += 1;
    else unrelated += 1;

    rows.push({
      id: detail.id,
      created_at: detail.created_at ?? null,
      last_event: detail.last_event ?? null,
      class: klass,
      subject_fingerprint: subject.slice(0, 48),
      from_domain: (detail.from ?? "").split("@")[1]?.replace(/>$/, "") ?? null,
      to_redacted: recipients.map(redactEmail),
      recoverable_fields: hints.fields,
      complete: hints.complete,
      partial: hints.partial,
      // Conteúdo bruto só no arquivo privado.
      _private: {
        subject,
        from: detail.from,
        to: recipients,
        text: detail.text ?? null,
        html: detail.html ?? null,
      },
    });
  }

  const privatePayload = {
    generatedAt: new Date().toISOString(),
    keyPrefix: apiKey.slice(0, 3),
    keyLength: apiKey.length,
    contactFromConfigured: Boolean(from),
    contactToConfigured: Boolean(to),
    note: "Chave local pode não ser a mesma conta de Production. Validar no painel Resend Production.",
    examined: listed.length,
    contentBlocked,
    commercialAdmin,
    confirmation,
    completeRecoverable,
    partialRecoverable,
    tests,
    unrelated,
    rows,
  };

  const privateFile = join(privateDir, `resend-dry-run-${Date.now()}.json`);
  writeFileSync(privateFile, JSON.stringify(privatePayload, null, 2), { encoding: "utf8", mode: 0o600 });

  const publicSummary = {
    ok: true,
    examined: listed.length,
    contentBlocked,
    commercialAdminIdentified: commercialAdmin,
    visitorConfirmationsIdentified: confirmation,
    completeRecoverableContacts: completeRecoverable,
    partialRecoverableContacts: partialRecoverable,
    testsIdentified: tests,
    unrelatedOrOther: unrelated,
    privateArtifactDir: dirname(privateFile),
    privateArtifactName: privateFile.split(/[/\\]/).pop(),
    productionKeyUnverified: true,
  };

  console.log(JSON.stringify(publicSummary, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Error" }));
  process.exit(1);
});
