import type { NavItem } from "@/types/content";

export const navigation: readonly NavItem[] = [
  { href: "/#servicos", label: "Serviços" },
  { href: "/#projetos", label: "Projetos" },
  { href: "/#sobre", label: "Sobre" },
  { href: "/cursos", label: "Cursos" },
  { href: "/blog", label: "Blog" },
];

export const footerNavigation: readonly NavItem[] = [
  ...navigation,
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/trafego-pago", label: "Gestão de tráfego" },
  { href: "/#contato", label: "Contato" },
];
