import { aboutContent } from "@/data/home";
import { siteConfig } from "@/data/site-config";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export function AboutSection() {
  return (
    <Section id="sobre" titleId="sobre-titulo">
      <Container className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-cta">{aboutContent.eyebrow}</p>
        <h2 id="sobre-titulo" className="mt-3 text-[1.85rem] font-semibold leading-[1.15] tracking-tight sm:text-4xl">
          {aboutContent.title}
        </h2>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{aboutContent.description}</p>
        <p className="mt-6 text-sm font-medium text-foreground sm:text-base">
          {siteConfig.name}
          <span className="font-normal text-muted"> · {siteConfig.location.short}</span>
        </p>
      </Container>
    </Section>
  );
}
