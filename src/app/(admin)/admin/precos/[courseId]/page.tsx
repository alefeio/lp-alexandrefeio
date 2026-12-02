import Link from "next/link";
import { notFound } from "next/navigation";
import { PricingDesk } from "@/components/admin/pricing/PricingDesk";
import { Container } from "@/components/ui/Container";
import { loadCoursePriceOfferHistory, loadPricingCourseDesk } from "@/lib/admin/pricing";
import { requireAdmin } from "@/lib/auth/session";
import { formatCentsToBrl } from "@/lib/commerce/money";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ courseId: string }> };

export default async function AdminPricingCoursePage({ params }: PageProps) {
  const session = await requireAdmin();
  if (!session) return null;
  const { courseId } = await params;
  const desk = await loadPricingCourseDesk(courseId);
  if (!desk) notFound();
  const history = await loadCoursePriceOfferHistory(courseId);

  return (
    <Container className="max-w-3xl">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Comercial</p>
      <p className="mt-3 text-sm">
        <Link className="underline underline-offset-4" href="/admin/precos">
          Preços
        </Link>
        {" · "}
        <Link className="underline underline-offset-4" href={`/admin/cursos/${desk.id}`}>
          Editor do curso
        </Link>
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{desk.title}</h1>
      <p className="mt-3 text-sm text-muted">
        Edite preço normal e promocional do curso. Pedidos já criados não mudam. Status de venda só muda nas ações de
        disponibilizar/retirar venda.
      </p>
      <PricingDesk desk={desk} />
      <section className="mt-12 border-t border-border pt-8">
        <h2 className="text-xl font-semibold">Histórico de oferta do curso</h2>
        <p className="mt-2 text-sm text-muted">
          Alterações de preço normal, promocional e ativação. Efetivo atual:{" "}
          {formatCentsToBrl(desk.effectivePriceCents)}.
        </p>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Nenhuma alteração de oferta registrada ainda.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((row) => (
              <li key={row.id} className="border-t border-border pt-3 text-sm">
                <p className="font-medium">
                  {new Date(row.createdAt).toLocaleString("pt-BR")}
                  {row.actorName ? ` · ${row.actorName}` : ""}
                  {row.actorEmailMasked ? ` · ${row.actorEmailMasked}` : ""}
                </p>
                <p className="mt-1 break-all text-muted">{row.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
