"use client";

import { useState } from "react";
import { Check, Link2, Printer } from "lucide-react";

export function ProfileActions() {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  // Copiar a página atual sem parâmetros de campanha, tokens ou âncoras.
  const [url, setUrl] = useState("");

  async function copyLink() {
    const link = window.location.origin + window.location.pathname;
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
    } catch {
      setUrl(link);
      setStatus("manual");
    }
  }

  const style = "inline-flex min-h-11 cursor-pointer items-center gap-2 hover:underline underline-offset-4";

  return (
    <>
      <button type="button" className={style} onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden="true" /> Imprimir ou salvar PDF
      </button>
      <button type="button" className={style} onClick={copyLink} onBlur={() => status === "copied" && setStatus("ready")}>
        {status === "copied" ? <Check className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
        <span aria-live="polite">{status === "copied" ? "Link copiado" : "Copiar link"}</span>
      </button>
      {status === "manual" && (
        <label className="w-full">
          Selecione e copie o endereço do perfil
          <input readOnly value={url} onFocus={(event) => event.target.select()} className="mt-1 block w-full rounded border bg-white p-2 text-ink" />
        </label>
      )}
    </>
  );
}
