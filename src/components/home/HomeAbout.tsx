import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { publicHomeCopy } from "@/lib/home/public-home";

export function HomeAbout() {
  return (
    <section id="sobre" className="scroll-mt-24 border-t border-border py-16">
      <Container className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">Plataforma</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{publicHomeCopy.aboutName}</h2>
        <p className="mt-4 text-base leading-relaxed sm:text-lg">{publicHomeCopy.aboutLine}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{publicHomeCopy.aboutSupport}</p>
        <ul className="mt-8 grid gap-3 text-sm leading-relaxed text-muted sm:grid-cols-2">
          <li className="border-t border-border pt-3">Educação aplicada a tráfego, páginas e mensuração</li>
          <li className="border-t border-border pt-3">Soluções digitais para pequenos negócios</li>
          <li className="border-t border-border pt-3">Gestão de produto e desenvolvimento de software</li>
          <li className="border-t border-border pt-3">Implantação com conta e aprovação do cliente</li>
        </ul>
        <Link href="/sobre" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-cta hover:underline">
          Conheça minha trajetória e meus projetos <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Container>
    </section>
  );
}
