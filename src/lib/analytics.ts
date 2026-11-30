import { CONSENT_STORAGE_KEY, consentToGoogleSignals, parseConsent, type ConsentState } from "@/lib/consent";
import { persistJourneyEvent } from "@/lib/product-journey/client";
import {
  courseViewAlreadyPersisted,
  courseViewJourneyKey,
  PENDING_COURSE_VIEW_KEY,
  rememberPendingCourseView,
} from "@/lib/product-journey/current-view";
import { isSiteCtaBridgeEvent, isStrategicJourneyEvent } from "@/lib/product-journey/events";
import { journeyPath } from "@/lib/product-journey/paths";

export type AnalyticsEventName =
  | "cta_click"
  | "whatsapp_click"
  | "service_interest"
  | "form_start"
  | "form_submit"
  | "generate_lead"
  | "lesson_started"
  | "lesson_progress"
  | "lesson_completed"
  | "course_view"
  | "course_catalog_view"
  | "course_catalog_click"
  | "course_free_start"
  | "lesson_public_preview_view"
  | "lesson_paywall_view"
  | "course_cta_click"
  | "course_complementary_click"
  | "curriculum_lesson_expand"
  | "home_course_path_click"
  | "course_catalog_path_click"
  | "service_from_course_click"
  | "home_highlight_view"
  | "home_highlight_select"
  | "home_highlight_click"
  | "diagnostic_started"
  | "diagnostic_completed"
  | "checkout_started"
  | "purchase_completed"
  | "auth_cta_click"
  | "sign_up";

export type AuthCtaSource = "lesson_header" | "public_header";
export type AuthCtaAction = "login" | "signup";

export function authCtaParams(source: AuthCtaSource, action: AuthCtaAction): { source: AuthCtaSource; action: AuthCtaAction } {
  return { source, action };
}

export type AnalyticsParams = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | IArguments>;
    gtag?: (...args: unknown[]) => void;
    __afConsentDefaultApplied?: boolean;
  }
}

function getDataLayer(): Array<Record<string, unknown> | IArguments> | null {
  if (typeof window === "undefined") return null;
  window.dataLayer = window.dataLayer ?? [];
  return window.dataLayer;
}

function ensureGtag(): ((...args: unknown[]) => void) | null {
  if (typeof window === "undefined") return null;
  const dataLayer = getDataLayer();
  if (!dataLayer) return null;

  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // Consent Mode expects the Arguments object, not a rest array.
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    };
  }

  return window.gtag;
}

/** Aplica o default denied uma única vez por página. */
export function pushConsentDefaults(): void {
  if (typeof window === "undefined") return;
  if (window.__afConsentDefaultApplied) return;

  const gtag = ensureGtag();
  if (!gtag) return;

  window.__afConsentDefaultApplied = true;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500,
  });
}

export function pushConsentUpdate(consent: ConsentState): void {
  const gtag = ensureGtag();
  if (!gtag) return;

  gtag("consent", "update", consentToGoogleSignals(consent));

  const dataLayer = getDataLayer();
  if (!dataLayer) return;

  dataLayer.push({
    event: "consent_update",
    consent_analytics: consent.analytics === true,
    consent_marketing: consent.marketing === true,
  });
}

function sanitizeParams(params: AnalyticsParams): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return clean;
}

export type JourneyTrackContext = { targetPath?: string };

/**
 * Empurra eventos de negócio no dataLayer.
 * A existência do evento não depende de consentimento.
 * GA4 / Ads / Meta só devem consumir via tags no GTM com Consent Mode.
 * A cópia first-party é best effort e só sai com analytics ligado.
 */
export function trackEvent(event: AnalyticsEventName, params: AnalyticsParams = {}, context?: JourneyTrackContext): void {
  const dataLayer = getDataLayer();
  if (!dataLayer) return;

  const payload = {
    event,
    ...sanitizeParams(params),
  };

  dataLayer.push(payload);

  if (process.env.NODE_ENV === "development") {
    console.info("[analytics]", payload);
  }

  try {
    const consent = parseConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
    if (isStrategicJourneyEvent(event)) {
      if (event === "course_view") {
        const slug = typeof params.course_slug === "string" ? params.course_slug : "";
        const path = window.location.pathname;
        if (!consent?.analytics) {
          if (slug) rememberPendingCourseView(slug, path);
          return;
        }
        if (!slug || courseViewAlreadyPersisted(slug, path)) return;
        window.sessionStorage.setItem(courseViewJourneyKey(slug), path);
        window.sessionStorage.removeItem(PENDING_COURSE_VIEW_KEY);
      } else if (!consent?.analytics) {
        return;
      }
      persistJourneyEvent({
        eventName: event,
        params: payload,
        targetPath: context?.targetPath,
        consentUpdatedAt: consent.updatedAt,
      });
      return;
    }

    if (!isSiteCtaBridgeEvent(event) || !consent?.analytics) return;
    const ctaName =
      typeof params.cta_name === "string"
        ? params.cta_name
        : typeof params.source === "string" && typeof params.action === "string"
          ? `${params.source}_${params.action}`
          : event;
    persistJourneyEvent({
      eventName: "site_cta_click",
      params: { ...payload, cta_name: ctaName },
      targetPath: context?.targetPath ?? (typeof params.target_path === "string" ? journeyPath(params.target_path) : undefined),
      consentUpdatedAt: consent.updatedAt,
    });
  } catch {
    // A cópia first-party é best effort e não pode interromper o clique.
  }
}

export function trackGenerateLeadOnce(submissionId: string, params: AnalyticsParams): boolean {
  if (typeof window === "undefined") return false;

  const storageKey = `af_generate_lead_${submissionId}`;
  if (sessionStorage.getItem(storageKey)) return false;

  trackEvent("generate_lead", params);
  sessionStorage.setItem(storageKey, "1");
  return true;
}
