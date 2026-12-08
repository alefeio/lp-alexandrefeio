"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { trackEvent, type AnalyticsEventName } from "@/lib/analytics";
import { CART_STORAGE_KEY, readStoredCart, writeStoredCart, type StoredCartLine } from "@/lib/commerce/cart";
import { mergeCartLine, type CartProductCover } from "@/lib/commerce/cart-normalize";
import { buttonClass, navigationLinkClass, type ButtonVariant } from "@/lib/button-styles";
import { cn } from "@/lib/cn";

export function AddToCartButton({
  id,
  type,
  label,
  lessonIds = [],
  variant = "primary",
  appearance = "button",
  className = "mt-6",
  analyticsEvent,
  analyticsPayload,
}: {
  id: string;
  type: StoredCartLine["type"];
  label: string;
  /** Aulas cobertas pelo produto — usadas para normalizar o carrinho no cliente. */
  lessonIds?: string[];
  variant?: ButtonVariant;
  /** `text` rebaixa a ação quando já existem primary e secondary no mesmo bloco. */
  appearance?: "button" | "text";
  className?: string;
  /** Evento de interesse comercial (ex.: course_cta_click). Não dispara add_to_cart. */
  analyticsEvent?: AnalyticsEventName;
  analyticsPayload?: Record<string, string | number | boolean | null | undefined>;
}) {
  const router = useRouter();
  const [added, setAdded] = useState(false);

  function add() {
    if (analyticsEvent) {
      trackEvent(analyticsEvent, analyticsPayload);
    }
    const current = readStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
    const cover: CartProductCover = { type, id, lessonIds };
    const next = mergeCartLine(current, cover);
    writeStoredCart(next);
    setAdded(true);
    router.push("/app/carrinho");
  }

  return (
    <button
      className={cn(appearance === "text" ? navigationLinkClass() : buttonClass(variant), className)}
      type="button"
      onClick={add}
    >
      {added ? "No carrinho" : label}
    </button>
  );
}
