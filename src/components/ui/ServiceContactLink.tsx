"use client";

import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { ContactLink } from "@/components/ui/ContactLink";
import { trackEvent } from "@/lib/analytics";
import type { ButtonVariant } from "@/lib/button-styles";

/** Conversa direta no canal oficial. Interesse e clique não significam lead confirmado. */
export function ServiceContactLink({
  location,
  children = "Conversar no WhatsApp",
  variant = "primary",
  className,
  serviceName,
  hero = false,
}: {
  location: string;
  children?: ReactNode;
  variant?: ButtonVariant;
  className?: string;
  serviceName?: string;
  hero?: boolean;
}) {
  return (
    <ContactLink
      location={location}
      channel="whatsapp"
      variant={variant}
      className={className}
      onClick={() => {
        if (serviceName) trackEvent("service_interest", { service_name: serviceName });
        if (hero) trackEvent("home_highlight_click", {
          highlight_id: "servicos", highlight_position: "1", cta_name: "hero_servicos_whatsapp",
        });
      }}
    >
      <MessageCircle className="mr-2 size-4 shrink-0" aria-hidden />
      {children}
    </ContactLink>
  );
}
