import { createHash } from "node:crypto";
import type { PreparedLead } from "@/lib/lead";

export function contactLeadContentHash(lead: PreparedLead): string {
  return createHash("sha256")
    .update([lead.name, lead.company, lead.digits, lead.email, lead.interest].join("\n"), "utf8")
    .digest("hex");
}

export function isLikelyTestContact(input: { email: string; name: string; company: string }): boolean {
  const email = input.email.toLowerCase();
  if (email.endsWith("@example.com") || email.endsWith(".test") || email.includes("+test@")) return true;
  const blob = `${input.name} ${input.company}`.toLowerCase();
  return /\b(teste|test lead|qa contact)\b/.test(blob);
}

export function sanitizeNotificationError(error: { name?: string; statusCode?: number | null } | string | null): string | null {
  if (!error) return null;
  if (typeof error === "string") return error.slice(0, 180);
  const name = (error.name ?? "Error").slice(0, 80);
  const code = error.statusCode == null ? "" : `:${error.statusCode}`;
  return `${name}${code}`.slice(0, 180);
}
