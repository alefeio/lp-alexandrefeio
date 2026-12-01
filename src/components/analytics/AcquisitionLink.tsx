"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { acquisitionAnalyticsPayload, type AcquisitionEvent, type AcquisitionPayload } from "@/lib/learning/acquisition-analytics";
import { journeyPath } from "@/lib/product-journey/paths";

export function AcquisitionLink({
  href,
  event,
  payload,
  className,
  children,
  onNavigate,
}: {
  href: string;
  event: AcquisitionEvent;
  payload?: AcquisitionPayload;
  className?: string;
  children: ReactNode;
  /** Disparado no mesmo clique do link (mouse, toque ou teclado), sem depender de span interno. */
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        onNavigate?.();
        trackEvent(event, acquisitionAnalyticsPayload(payload ?? {}), { targetPath: journeyPath(href) });
      }}
    >
      {children}
    </Link>
  );
}
