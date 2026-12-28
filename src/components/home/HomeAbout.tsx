import Image from "next/image";
import Link from "next/link";
import { navigationLinkClass } from "@/lib/button-styles";
import { Container } from "@/components/ui/Container";
import { ServiceContactLink } from "@/components/ui/ServiceContactLink";
import { publicHomeCopy } from "@/lib/home/public-home";

export function HomeAbout() {
  return (
    <section id="sobre" className="scroll-mt-24 border-y border-border bg-surface py-14 sm:py-20">
      <Container className="grid items-center gap-7 md:grid-cols-[minmax(0,.68fr)_minmax(0,1fr)] md:gap-12">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[19rem] overflow-hidden rounded-2xl bg-[#e9eef8] md:max-w-[22rem]">
          <Image src="/alexandre.jpg" alt="Alexandre Feio" fill sizes="(max-width: 767px) 300px, 352px" className="object-cover object-center"/>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cta">Quem vai cuidar do seu projeto</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{publicHomeCopy.aboutName}</h2>
          <p className="mt-4 text-base leading-relaxed sm:text-lg">{publicHomeCopy.aboutLine}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{publicHomeCopy.aboutSupport}</p>
          <ul className="mt-6 grid gap-3 text-sm leading-relaxed sm:grid-cols-2">
            <li className="border-t border-border pt-3">Desenvolvimento web e sistemas</li>
            <li className="border-t border-border pt-3">Marketing digital e campanhas</li>
            <li className="border-t border-border pt-3">Gestão de produto e experiência do usuário</li>
            <li className="border-t border-border pt-3">Educação e orientação prática</li>
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ServiceContactLink variant="secondary" location="home_about">Falar diretamente comigo</ServiceContactLink>
            <Link href="/portfolio" className={navigationLinkClass()}>Ver meu portfólio</Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
