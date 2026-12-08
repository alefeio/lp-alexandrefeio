import Link from "next/link";
import { AdminLeadsRefresh } from "@/components/admin/AdminLeadsRefresh";
import { Container } from "@/components/ui/Container";
import { loadContactLeadDashboard } from "@/lib/contact-leads/admin";
import { CONTACT_LEAD_STATUS_LABELS, CONTACT_LEAD_STATUSES } from "@/lib/contact-leads/types";
import { requireAdmin } from "@/lib/auth/session";
import { visitorWhatsAppUrl } from "@/lib/contact";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oportunidades", robots: { index: false, follow: false } };

function formatWhen(value: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Belem",
  }).format(value);
}

const SCOPE_LABELS = {
  commercial: "Comerciais",
  test: "Testes",
  all: "Todos",
} as const;

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdmin();
  if (!session) return null;

  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q : "";
  const status = typeof raw.status === "string" ? raw.status : "";
  const scope =
    raw.escopo === "test" || raw.escopo === "all" || raw.escopo === "commercial"
      ? raw.escopo
      : "commercial";
  const page = typeof raw.pagina === "string" ? Number.parseInt(raw.pagina, 10) : 1;
  const dashboard = await loadContactLeadDashboard({ q, status, scope, page });

  return (
    <Container>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Admin</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">Oportunidades</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
            Contatos do formulário institucional. Separados dos leads privados das landing pages dos alunos.
          </p>
        </div>
        <AdminLeadsRefresh />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Metric label="Novos" value={dashboard.metrics.newCount} />
        <Metric label="Em atendimento" value={dashboard.metrics.inProgress} />
        <Metric label="Propostas" value={dashboard.metrics.proposalSent} />
        <Metric label="Convertidos" value={dashboard.metrics.converted} />
        <Metric
          label="Notificações comerciais com falha"
          value={dashboard.metrics.notifyFail}
          hint="Somente oportunidades comerciais (exclui contatos de teste)."
        />
      </div>

      <form className="mt-8 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]" method="get">
        <input
          className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm"
          name="q"
          defaultValue={dashboard.q}
          placeholder="Buscar nome, empresa, e-mail ou WhatsApp"
        />
        <select className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm" name="status" defaultValue={status}>
          <option value="">Todos os status</option>
          {CONTACT_LEAD_STATUSES.map((item) => (
            <option key={item} value={item}>
              {CONTACT_LEAD_STATUS_LABELS[item]}
            </option>
          ))}
        </select>
        <select className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm" name="escopo" defaultValue={scope}>
          <option value="commercial">Comerciais</option>
          <option value="test">Testes</option>
          <option value="all">Todos</option>
        </select>
        <button className="min-h-11 rounded-lg bg-cta px-4 text-sm font-medium text-cta-foreground" type="submit">
          Filtrar
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">Escopo ativo:</span>
        <span className="rounded-md border border-cta/40 bg-cta/10 px-2 py-1 font-medium text-foreground">
          {SCOPE_LABELS[scope]}
        </span>
        {scope === "commercial" ? (
          <span className="text-muted">Contatos de teste ficam ocultos neste filtro.</span>
        ) : null}
      </div>

      <p className="mt-3 text-xs text-muted">
        {dashboard.total} contato(s) · página {dashboard.page}/{dashboard.pages}
      </p>

      {dashboard.total === 0 ? (
        <div className="mt-6 rounded-xl border border-border bg-surface p-5 text-sm leading-relaxed">
          <p className="font-medium">Nenhum contato neste filtro.</p>
          {scope === "commercial" ? (
            <p className="mt-2 text-muted">
              O escopo padrão é <strong>Comerciais</strong>. Contatos marcados como teste (por exemplo e-mails{" "}
              <code>@example.com</code> ou empresa com “teste”) não aparecem aqui. Troque o escopo para{" "}
              <strong>Testes</strong> ou <strong>Todos</strong> e filtre novamente.
            </p>
          ) : (
            <p className="mt-2 text-muted">Ajuste a busca, o status ou o escopo e filtre novamente.</p>
          )}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-3 pr-4 font-medium">Nome</th>
                <th className="py-3 pr-4 font-medium">Empresa</th>
                <th className="py-3 pr-4 font-medium">Contato</th>
                <th className="py-3 pr-4 font-medium">Modalidade</th>
                <th className="py-3 pr-4 font-medium">Origem</th>
                <th className="py-3 pr-4 font-medium">Data</th>
                <th className="py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {dashboard.leads.map((lead) => {
                const wa = visitorWhatsAppUrl(lead.whatsappDigits);
                return (
                  <tr key={lead.id}>
                    <td className="py-3 pr-4">
                      <Link className="font-medium underline underline-offset-4" href={`/admin/leads/${lead.id}`}>
                        {lead.name}
                      </Link>
                      {lead.isTest ? (
                        <span className="ml-2 rounded border border-border px-1.5 py-0.5 text-[11px] uppercase tracking-wide text-muted">
                          teste
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4">{lead.company}</td>
                    <td className="py-3 pr-4">
                      <div className="grid gap-1">
                        {wa ? (
                          <a className="underline underline-offset-4" href={wa} target="_blank" rel="noopener noreferrer">
                            {lead.whatsapp}
                          </a>
                        ) : (
                          <span>{lead.whatsapp}</span>
                        )}
                        <a className="underline underline-offset-4" href={`mailto:${lead.email}`}>
                          {lead.email}
                        </a>
                      </div>
                    </td>
                    <td className="py-3 pr-4">{lead.modality ?? lead.objectiveLabel}</td>
                    <td className="py-3 pr-4 text-muted">{lead.sourcePath ?? "—"}</td>
                    <td className="py-3 pr-4">{formatWhen(lead.createdAt)}</td>
                    <td className="py-3">{CONTACT_LEAD_STATUS_LABELS[lead.status]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {dashboard.pages > 1 ? (
        <p className="mt-6 flex gap-3 text-sm">
          {dashboard.page > 1 ? (
            <Link
              className="underline underline-offset-4"
              href={`/admin/leads?${new URLSearchParams({
                ...(q ? { q } : {}),
                ...(status ? { status } : {}),
                escopo: scope,
                pagina: String(dashboard.page - 1),
              }).toString()}`}
            >
              Anterior
            </Link>
          ) : null}
          {dashboard.page < dashboard.pages ? (
            <Link
              className="underline underline-offset-4"
              href={`/admin/leads?${new URLSearchParams({
                ...(q ? { q } : {}),
                ...(status ? { status } : {}),
                escopo: scope,
                pagina: String(dashboard.page + 1),
              }).toString()}`}
            >
              Próxima
            </Link>
          ) : null}
        </p>
      ) : null}
    </Container>
  );
}

function Metric({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-2 text-[11px] leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}
