import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import {
  addContactLeadNoteAction,
  retryContactLeadNotificationAction,
  setContactLeadTestFlagAction,
  updateContactLeadStatusAction,
} from "@/lib/contact-leads/actions";
import { getContactLeadDetail } from "@/lib/contact-leads/admin";
import { CONTACT_LEAD_STATUS_LABELS, CONTACT_LEAD_STATUSES } from "@/lib/contact-leads/types";
import { requireAdmin } from "@/lib/auth/session";
import { visitorWhatsAppUrl } from "@/lib/contact";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detalhe da oportunidade", robots: { index: false, follow: false } };

function formatWhen(value: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Belem",
  }).format(value);
}

export default async function AdminLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  if (!session) return null;
  const { id } = await params;
  const lead = await getContactLeadDetail(id);
  if (!lead) notFound();

  const wa = visitorWhatsAppUrl(lead.whatsappDigits);

  return (
    <Container className="max-w-3xl">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Oportunidade</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{lead.name}</h1>
      <p className="mt-2 text-sm text-muted">
        <Link className="underline underline-offset-4" href="/admin/leads">
          Voltar à listagem
        </Link>
      </p>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2">
        <Item label="Empresa" value={lead.company} />
        <Item label="Status" value={CONTACT_LEAD_STATUS_LABELS[lead.status]} />
        <Item label="WhatsApp" value={lead.whatsapp} href={wa ?? undefined} />
        <Item label="E-mail" value={lead.email} href={`mailto:${lead.email}`} />
        <Item label="Objetivo" value={lead.objectiveLabel} />
        <Item label="Modalidade" value={lead.modality ?? "—"} />
        <Item label="Serviço" value={lead.serviceName ?? "—"} />
        <Item label="Origem" value={lead.sourcePath ?? "—"} />
        <Item label="Recebido em" value={formatWhen(lead.createdAt)} />
        <Item label="Teste" value={lead.isTest ? "Sim" : "Não"} />
        <Item
          label="Próximo contato"
          value={lead.nextContactAt ? formatWhen(lead.nextContactAt) : "—"}
        />
        <Item
          label="Proposta"
          value={lead.proposalCents != null ? `R$ ${(lead.proposalCents / 100).toFixed(2)}` : "—"}
        />
      </dl>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-tight">Notificações</h2>
        <ul className="mt-4 grid gap-3 text-sm">
          {lead.notifications.map((row) => {
            const simulated =
              Boolean(row.providerMessageId?.startsWith("mock:")) ||
              Boolean(row.lastError?.startsWith("mock_transport_")) ||
              row.lastError === "email_transport_disabled";
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-3">
                <span>
                  {row.kind}: {row.status}
                  {row.attemptCount > 0 ? ` · ${row.attemptCount} tentativa(s)` : ""}
                  {row.lastError ? ` · ${row.lastError}` : ""}
                  {simulated ? " · sem entrega real" : ""}
                </span>
                {row.status === "FAILED" ? (
                  <form action={retryContactLeadNotificationAction}>
                    <input type="hidden" name="leadId" value={lead.id} />
                    <input type="hidden" name="kind" value={row.kind} />
                    <button className="rounded-lg border border-border px-3 py-1.5 text-xs" type="submit">
                      Retentar {row.kind}
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">
          Retentativa só para FAILED. ACCEPTED e UNKNOWN não são reenviados automaticamente. Simulações e
          transporte desabilitado não são entregas reais.
        </p>
      </section>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-tight">Classificação</h2>
        <form action={setContactLeadTestFlagAction} className="mt-4 flex flex-wrap gap-3">
          <input type="hidden" name="leadId" value={lead.id} />
          <input type="hidden" name="isTest" value={lead.isTest ? "false" : "true"} />
          <button className="rounded-lg border border-border px-4 py-2 text-sm" type="submit">
            {lead.isTest ? "Marcar como comercial" : "Marcar como teste"}
          </button>
        </form>
      </section>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-tight">Atualizar status</h2>
        <form action={updateContactLeadStatusAction} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <input type="hidden" name="leadId" value={lead.id} />
          <select className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm" name="status" defaultValue={lead.status}>
            {CONTACT_LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {CONTACT_LEAD_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          <button className="min-h-11 rounded-lg bg-cta px-4 text-sm font-medium text-cta-foreground" type="submit">
            Salvar status
          </button>
          <input
            className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm sm:col-span-2"
            name="lostReason"
            placeholder="Motivo da perda (se aplicável)"
            defaultValue={lead.lostReason ?? ""}
          />
        </form>
      </section>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-tight">Registrar atendimento</h2>
        <form action={addContactLeadNoteAction} className="mt-4 grid gap-3">
          <input type="hidden" name="leadId" value={lead.id} />
          <textarea
            className="min-h-28 rounded-lg border border-border bg-background px-3 py-2 text-sm"
            name="body"
            required
            placeholder="Observação de atendimento"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm" type="datetime-local" name="nextContactAt" />
            <input
              className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm"
              name="proposalCents"
              inputMode="numeric"
              placeholder="Valor da proposta em centavos (opcional)"
            />
          </div>
          <button className="min-h-11 w-fit rounded-lg bg-cta px-4 text-sm font-medium text-cta-foreground" type="submit">
            Salvar observação
          </button>
        </form>
      </section>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-tight">Histórico</h2>
        <ul className="mt-4 grid gap-3">
          {lead.activities.map((activity) => (
            <li key={activity.id} className="rounded-lg border border-border p-3 text-sm">
              <p className="text-xs text-muted">
                {formatWhen(activity.createdAt)} · {activity.kind}
              </p>
              <p className="mt-2 whitespace-pre-wrap">{activity.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}

function Item({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm">
        {href ? (
          <a className="underline underline-offset-4" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
