const ALLOWED_QUERY_KEYS = new Set(["modalidade"]);

/** Persiste só path + query allowlist sanitizada. Sem PII/UTM arbitrários. */
export function sanitizeContactSourcePath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().slice(0, 240);
  if (!trimmed.startsWith("/")) return null;

  let url: URL;
  try {
    url = new URL(trimmed, "https://example.invalid");
  } catch {
    return null;
  }

  const path = url.pathname.replace(/\/{2,}/g, "/").slice(0, 180);
  if (!path.startsWith("/")) return null;

  const kept = new URLSearchParams();
  for (const key of ALLOWED_QUERY_KEYS) {
    const value = url.searchParams.get(key);
    if (!value) continue;
    const clean = value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
    if (clean) kept.set(key, clean);
  }

  const query = kept.toString();
  return query ? `${path}?${query}` : path;
}
