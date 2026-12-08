"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { submitLead } from "@/app/actions/submit-lead";
import { leadObjectives } from "@/data/lead-objectives";
import { siteConfig } from "@/data/site-config";
import { ATTRIBUTION_STORAGE_KEY, readStoredAttribution } from "@/lib/attribution";
import { trackEvent, trackGenerateLeadOnce } from "@/lib/analytics";
import { buttonClass } from "@/lib/button-styles";
import { buildWhatsAppUrl } from "@/lib/contact";
import { formatWhatsApp, validateLead, type LeadErrors, type LeadField } from "@/lib/lead";
import { objectiveToServiceName, toServiceAnalyticsName } from "@/lib/service-analytics";
import { THANK_YOU_STORAGE_KEY } from "@/lib/thank-you";
import { cn } from "@/lib/cn";
import type { Service } from "@/types/content";

const VALID_OBJECTIVES = new Set(leadObjectives.map((item) => item.value));

function resolveObjective(preferred?: string | null, fallback?: string | null): string {
  if (preferred && VALID_OBJECTIVES.has(preferred)) return preferred;
  if (fallback && VALID_OBJECTIVES.has(fallback)) return fallback;
  return "";
}

interface FormValues {
  name: string;
  company: string;
  whatsapp: string;
  email: string;
  objective: string;
}

type FormStatus = "idle" | "error";

const EMPTY_VALUES: FormValues = {
  name: "",
  company: "",
  whatsapp: "",
  email: "",
  objective: "",
};

const FORM_START_KEY = "af_form_started";

function fieldClass(invalid: boolean): string {
  return cn(
    "min-h-12 w-full rounded-lg border bg-background px-3 text-base text-foreground transition-[border-color,box-shadow] duration-200 focus-visible:border-cta disabled:cursor-not-allowed disabled:opacity-60",
    invalid ? "border-danger" : "border-border",
  );
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

export function LeadForm({
  selectedService,
  initialObjective,
  submitLabel = siteConfig.ctas.final,
}: {
  selectedService?: Service;
  /** Modalidade pré-selecionada (ex.: query ?modalidade=). Visitante pode alterar. */
  initialObjective?: string | null;
  submitLabel?: string;
}) {
  const searchParams = useSearchParams();
  const modalityFromUrl = searchParams.get("modalidade");
  const resolvedObjective = resolveObjective(modalityFromUrl ?? initialObjective, selectedService?.objectiveId);

  return (
    <LeadFormFields
      key={`${selectedService?.id ?? "contato"}:${resolvedObjective || "none"}`}
      selectedService={selectedService}
      resolvedObjective={resolvedObjective}
      scrollOnMount={Boolean(selectedService?.id || modalityFromUrl || initialObjective)}
      submitLabel={submitLabel}
    />
  );
}

function LeadFormFields({
  selectedService,
  resolvedObjective,
  scrollOnMount,
  submitLabel,
}: {
  selectedService?: Service;
  resolvedObjective: string;
  scrollOnMount: boolean;
  submitLabel: string;
}) {
  const router = useRouter();
  const started = useRef(false);
  const sending = useRef(false);
  const startedAt = useRef(0);
  const submissionId = useRef("");
  const [values, setValues] = useState<FormValues>({
    ...EMPTY_VALUES,
    objective: resolvedObjective,
  });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<FormStatus>("idle");
  const whatsappHref = buildWhatsAppUrl();

  useEffect(() => {
    startedAt.current = Date.now();
    if (!submissionId.current) {
      submissionId.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `legacy-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  useEffect(() => {
    if (!scrollOnMount) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("contato")?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }, [scrollOnMount]);

  function handleStart() {
    if (started.current || sessionStorage.getItem(FORM_START_KEY)) return;
    started.current = true;
    sessionStorage.setItem(FORM_START_KEY, "1");
    trackEvent("form_start", { form_location: "contact_form" });
  }

  function updateField(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus("idle");
  }

  function focusFirstError(nextErrors: LeadErrors) {
    const firstInvalid = (Object.keys(nextErrors) as LeadField[]).find((field) => nextErrors[field]);
    if (firstInvalid) document.getElementById(firstInvalid)?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const nextErrors = validateLead(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    const extra = String(new FormData(event.currentTarget).get("contact_extra") ?? "");
    const attribution = readStoredAttribution(sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY));
    // Modalidade escolhida no formulário tem prioridade sobre o serviço da página.
    const serviceName =
      objectiveToServiceName(values.objective) ?? toServiceAnalyticsName(selectedService?.id) ?? undefined;

    if (!submissionId.current) {
      submissionId.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `legacy-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    }

    sending.current = true;
    setLoading(true);
    setStatus("idle");
    trackEvent("form_submit", {
      form_location: "contact_form",
      ...(serviceName ? { service_name: serviceName } : {}),
      ...(values.objective ? { contact_modality: values.objective } : {}),
    });

    try {
      const result = await submitLead({
        ...values,
        extra,
        startedAt: startedAt.current,
        submissionId: submissionId.current,
        sourcePath: typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : undefined,
        serviceName,
        attribution,
      });

      if (result.ok) {
        // generate_lead só após persistência confirmada; replays não duplicam conversão.
        if (!result.replay) {
          trackGenerateLeadOnce(submissionId.current, {
            ...(serviceName ? { service_name: serviceName } : {}),
            ...(attribution.utm_source || attribution.lead_source
              ? { lead_source: attribution.utm_source ?? attribution.lead_source }
              : {}),
            ...(attribution.utm_medium || attribution.lead_medium
              ? { lead_medium: attribution.utm_medium ?? attribution.lead_medium }
              : {}),
            ...(attribution.utm_campaign ? { lead_campaign: attribution.utm_campaign } : {}),
          });
        }

        sessionStorage.setItem(
          THANK_YOU_STORAGE_KEY,
          JSON.stringify({
            firstName: firstName(values.name),
            confirmationSent: result.confirmation === "sent",
            persisted: true,
          }),
        );

        router.push("/obrigado");
        return;
      }

      if (result.reason === "invalid") {
        setErrors(result.errors);
        focusFirstError(result.errors);
        return;
      }

      setStatus("error");
    } catch {
      setStatus("error");
    } finally {
      sending.current = false;
      setLoading(false);
    }
  }

  return (
    <form
      className="rounded-2xl border border-border bg-surface p-6 text-foreground shadow-[0_24px_60px_-36px_rgba(11,18,32,0.75)] sm:p-8"
      noValidate
      aria-labelledby="contato-titulo"
      aria-busy={loading}
      onFocus={handleStart}
      onSubmit={handleSubmit}
    >
      {selectedService ? (
        <p className="mb-5 text-sm text-muted">
          Oferta selecionada: <span className="font-medium text-foreground">{selectedService.name}</span>
        </p>
      ) : null}

      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor="name" className="block text-sm font-medium">
            Nome
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={80}
            value={values.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "name-erro" : undefined}
            aria-required="true"
            className={cn(fieldClass(Boolean(errors.name)), "mt-2")}
            onChange={(event) => updateField("name", event.target.value)}
          />
          {errors.name ? (
            <p id="name-erro" className="mt-2 text-sm text-danger">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="company" className="block text-sm font-medium">
            Empresa
          </label>
          <input
            id="company"
            name="company"
            type="text"
            autoComplete="organization"
            maxLength={120}
            value={values.company}
            aria-invalid={errors.company ? true : undefined}
            aria-describedby={errors.company ? "company-erro" : undefined}
            aria-required="true"
            className={cn(fieldClass(Boolean(errors.company)), "mt-2")}
            onChange={(event) => updateField("company", event.target.value)}
          />
          {errors.company ? (
            <p id="company-erro" className="mt-2 text-sm text-danger">
              {errors.company}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="whatsapp" className="block text-sm font-medium">
            WhatsApp
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(91) 99999-9999"
            maxLength={32}
            value={values.whatsapp}
            aria-invalid={errors.whatsapp ? true : undefined}
            aria-describedby={errors.whatsapp ? "whatsapp-erro" : undefined}
            aria-required="true"
            className={cn(fieldClass(Boolean(errors.whatsapp)), "mt-2")}
            onChange={(event) => updateField("whatsapp", formatWhatsApp(event.target.value))}
          />
          {errors.whatsapp ? (
            <p id="whatsapp-erro" className="mt-2 text-sm text-danger">
              {errors.whatsapp}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={values.email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-erro" : undefined}
            aria-required="true"
            className={cn(fieldClass(Boolean(errors.email)), "mt-2")}
            onChange={(event) => updateField("email", event.target.value)}
          />
          {errors.email ? (
            <p id="email-erro" className="mt-2 text-sm text-danger">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="objective" className="block text-sm font-medium">
            Principal objetivo
          </label>
          <select
            id="objective"
            name="objective"
            value={values.objective}
            aria-invalid={errors.objective ? true : undefined}
            aria-describedby={errors.objective ? "objective-erro" : undefined}
            aria-required="true"
            className={cn(fieldClass(Boolean(errors.objective)), "mt-2 cursor-pointer")}
            onChange={(event) => updateField("objective", event.target.value)}
          >
            <option value="">Selecione</option>
            {leadObjectives.map((objective) => (
              <option key={objective.value} value={objective.value}>
                {objective.label}
              </option>
            ))}
          </select>
          {errors.objective ? (
            <p id="objective-erro" className="mt-2 text-sm text-danger">
              {errors.objective}
            </p>
          ) : null}
        </div>
      </div>

      <div hidden aria-hidden="true">
        <label htmlFor="contact-extra">Não preencha este campo</label>
        <input id="contact-extra" name="contact_extra" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {status === "error" ? (
        <p className="mt-5 text-sm text-danger" role="alert">
          Não foi possível registrar o contato agora. Seus dados neste formulário foram preservados — tente novamente ou{" "}
          {whatsappHref ? (
            <a href={whatsappHref} className="font-medium underline underline-offset-4" target="_blank" rel="noopener noreferrer">
              fale comigo pelo WhatsApp
            </a>
          ) : (
            "fale comigo pelo WhatsApp"
          )}
          .
        </p>
      ) : null}

      <button type="submit" className={buttonClass("primary", "mt-6 w-full")} disabled={loading}>
        {loading ? "Enviando..." : submitLabel}
      </button>

      <p className="mt-3 text-center text-sm leading-relaxed text-muted">
        Seus dados serão usados para responder ao contato e enviar a confirmação desta solicitação.{" "}
        <Link href="/privacidade" className="underline underline-offset-4">
          Privacidade
        </Link>
      </p>
    </form>
  );
}
