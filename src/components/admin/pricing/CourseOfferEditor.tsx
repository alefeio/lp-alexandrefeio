"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CourseOfferPrice } from "@/components/commerce/CourseOfferPrice";
import { fieldClass } from "@/components/editorial/fields";
import { updateCourseOfferAction } from "@/lib/admin/pricing-actions";
import { courseOfferPresentation, validateCourseOfferWrite } from "@/lib/commerce/course-price";
import { formatCentsToBrl, parseBrlToCents } from "@/lib/commerce/money";
import { buttonClass } from "@/lib/button-styles";

function draftCents(value: number | null): string {
  if (value == null) return "";
  const whole = Math.floor(value / 100);
  const fraction = String(value % 100).padStart(2, "0");
  return `${whole},${fraction}`;
}

export function CourseOfferEditor({
  courseId,
  title,
  commerceStatus,
  updatedAt,
  bundlePriceCents,
  promotionalPriceCents,
  promotionEnabled,
  onDraft,
}: {
  courseId: string;
  title: string;
  commerceStatus: "NOT_FOR_SALE" | "AVAILABLE";
  updatedAt: string;
  bundlePriceCents: number | null;
  promotionalPriceCents: number | null;
  promotionEnabled: boolean;
  onDraft: (draft: {
    course?: number | null;
    promotionalPriceCents?: number | null;
    promotionEnabled?: boolean;
  }) => void;
}) {
  const router = useRouter();
  const onDraftRef = useRef(onDraft);
  const [normal, setNormal] = useState(draftCents(bundlePriceCents));
  const [promo, setPromo] = useState(draftCents(promotionalPriceCents));
  const [enabled, setEnabled] = useState(promotionEnabled);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    onDraftRef.current = onDraft;
  }, [onDraft]);

  const preview = useMemo(() => {
    const normalParsed = parseBrlToCents(normal.trim() || "0");
    const promoParsed = promo.trim() ? parseBrlToCents(promo) : ({ ok: true as const, cents: null as number | null });
    if (!normalParsed.ok) return { ok: false as const, message: normalParsed.message };
    if (!promoParsed.ok) return { ok: false as const, message: promoParsed.message };
    const validation = validateCourseOfferWrite({
      normalCents: normalParsed.cents,
      promotionalCents: promoParsed.cents,
      promotionEnabled: enabled,
    });
    if (!validation.ok) return { ok: false as const, message: validation.message };
    const presentation = courseOfferPresentation({
      bundlePriceCents: normalParsed.cents,
      promotionalPriceCents: promoParsed.cents,
      promotionEnabled: enabled,
    });
    const changed =
      normalParsed.cents !== bundlePriceCents ||
      promoParsed.cents !== promotionalPriceCents ||
      enabled !== promotionEnabled;
    return { ok: true as const, presentation, changed, normalCents: normalParsed.cents, promoCents: promoParsed.cents };
  }, [normal, promo, enabled, bundlePriceCents, promotionalPriceCents, promotionEnabled]);

  useEffect(() => {
    if (!preview.ok) {
      onDraftRef.current({});
      return;
    }
    onDraftRef.current({
      course: preview.normalCents,
      promotionalPriceCents: preview.promoCents,
      promotionEnabled: enabled,
    });
  }, [preview, enabled]);

  const publishedEffective = courseOfferPresentation({
    bundlePriceCents,
    promotionalPriceCents,
    promotionEnabled,
  });
  const needsConfirm =
    commerceStatus === "AVAILABLE" &&
    preview.ok &&
    preview.changed &&
    publishedEffective.effectiveCents !== preview.presentation.effectiveCents;
  const canSave = !pending && preview.ok && preview.changed && (!needsConfirm || confirm);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || !preview.ok) return;
    setPending(true);
    setMessage(null);
    try {
      const form = new FormData(event.currentTarget);
      if (enabled) form.set("promotionEnabled", "1");
      if (confirm) form.set("confirmAvailable", "1");
      const result = await updateCourseOfferAction(form);
      setMessage(result.message);
      if (result.ok) {
        setConfirm(false);
        router.refresh();
      }
    } catch {
      setMessage("Não foi possível salvar a oferta. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-4 border-t border-border pt-4" onSubmit={onSubmit}>
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="updatedAt" value={updatedAt} />
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted">
        Publicado efetivo: <CourseOfferPrice offer={publishedEffective} size="sm" showSavings={false} />
        {" · "}
        {commerceStatus === "AVAILABLE" ? "À venda" : "Fora de venda"}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs text-muted">Preço normal (R$)</span>
          <input
            className={`${fieldClass} mt-1`}
            name="normalAmountBrl"
            inputMode="decimal"
            autoComplete="off"
            value={normal}
            disabled={pending}
            onChange={(event) => {
              setNormal(event.target.value);
              setConfirm(false);
              setMessage(null);
            }}
          />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Preço promocional (R$)</span>
          <input
            className={`${fieldClass} mt-1`}
            name="promotionalAmountBrl"
            inputMode="decimal"
            autoComplete="off"
            placeholder="opcional"
            value={promo}
            disabled={pending}
            onChange={(event) => {
              setPromo(event.target.value);
              setConfirm(false);
              setMessage(null);
            }}
          />
        </label>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input
          className="mt-1"
          type="checkbox"
          checked={enabled}
          disabled={pending}
          onChange={(event) => {
            setEnabled(event.target.checked);
            setConfirm(false);
            setMessage(null);
          }}
        />
        <span>Ativar promoção agora. Desmarcar preserva o valor promocional cadastrado.</span>
      </label>
      {preview.ok ? (
        <div className="space-y-2 rounded-lg border border-border px-3 py-3 text-sm">
          <p className="text-xs uppercase tracking-wide text-muted">Prévia pública</p>
          <CourseOfferPrice offer={preview.presentation} />
          <p>
            Preço efetivo vigente: <strong>{formatCentsToBrl(preview.presentation.effectiveCents)}</strong>
            {preview.presentation.promotionActive && preview.presentation.percentOff != null
              ? ` · ${Math.round(preview.presentation.percentOff)}% off · economia ${formatCentsToBrl(preview.presentation.savingsCents)}`
              : ""}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted">{preview.message}</p>
      )}
      {needsConfirm ? (
        <label className="flex items-start gap-2 text-sm">
          <input className="mt-1" type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          <span>
            Confirmo alterar o preço efetivo de um curso AVAILABLE de {formatCentsToBrl(publishedEffective.effectiveCents)}{" "}
            para {preview.ok ? formatCentsToBrl(preview.presentation.effectiveCents) : "—"}. Pedidos já criados preservam o
            snapshot.
          </span>
        </label>
      ) : null}
      {message ? (
        <p className="text-sm" role="status">
          {message}
        </p>
      ) : null}
      <button className={buttonClass("primary")} type="submit" disabled={!canSave}>
        {pending ? "Salvando..." : "Salvar oferta do curso"}
      </button>
    </form>
  );
}
