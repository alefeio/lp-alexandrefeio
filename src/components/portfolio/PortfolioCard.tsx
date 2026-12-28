import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { PortfolioProject } from "@/data/portfolio";
import { navigationLinkClass } from "@/lib/button-styles";

export function PortfolioCard({ project, featured = false }: { project: PortfolioProject; featured?: boolean }) {
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_16px_35px_-30px_rgba(15,23,42,.35)]" data-project={project.id}>
      <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-[#eef2f8]">
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          sizes="(max-width: 639px) 94vw, (max-width: 1023px) 48vw, 33vw"
          className="object-contain p-2 sm:p-3"
        />
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-cta">{project.type}</p>
          {project.status ? <span className="rounded-full bg-surface px-2.5 py-1 text-[0.7rem] font-semibold text-muted">{project.status}</span> : null}
        </div>
        <h3 className="mt-3 text-xl font-semibold leading-tight tracking-tight">{project.name}</h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{project.description}</p>
        {!featured ? <>
          <ul aria-label="Principais recursos" className="mt-4 flex flex-wrap gap-2">
            {project.highlights.map(item => <li key={item} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium">{item}</li>)}
          </ul>
          {project.note ? <p className="mt-4 text-xs leading-relaxed text-muted">{project.note}</p> : null}
        </> : null}
        <div className="mt-5 border-t border-border pt-2">
          {project.href ? <a href={project.href} target="_blank" rel="noopener noreferrer" className={navigationLinkClass("default", "gap-2")} aria-label={`Visitar projeto ${project.name} (abre em nova aba)`}>
            Visitar projeto <ArrowUpRight className="size-4 shrink-0" aria-hidden />
          </a> : <p className="py-3 text-sm font-medium text-muted">Demonstração ainda não disponível</p>}
          <p className="break-all text-xs text-muted">{project.domain}</p>
        </div>
      </div>
    </article>
  );
}
