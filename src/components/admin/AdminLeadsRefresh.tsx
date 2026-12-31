"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

function isEditingContext(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("form[data-admin-editing='true']"));
}

export function AdminLeadsRefresh() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hint, setHint] = useState<string | null>(null);
  const inFlight = useRef(false);
  const lastRefreshAt = useRef(0);

  const refresh = useCallback(
    (reason: "focus" | "manual") => {
      if (inFlight.current || isPending) return;
      if (reason === "focus" && isEditingContext(document.activeElement)) return;
      const now = Date.now();
      if (reason === "focus" && now - lastRefreshAt.current < 2_500) return;

      inFlight.current = true;
      lastRefreshAt.current = now;
      if (reason === "manual") setHint("Atualizando…");

      startTransition(() => {
        router.refresh();
        window.setTimeout(() => {
          inFlight.current = false;
          if (reason === "manual") setHint("Lista atualizada.");
        }, 400);
      });
    },
    [isPending, router],
  );

  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === "visible") refresh("focus");
    }
    function onFocus() {
      refresh("focus");
    }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="min-h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground hover:bg-surface disabled:opacity-60"
        onClick={() => refresh("manual")}
        disabled={isPending}
        aria-busy={isPending}
      >
        {isPending ? "Atualizando…" : "Atualizar lista"}
      </button>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
