import { createHash } from "node:crypto";
import { getPrisma } from "@/lib/db/prisma";

const NAMESPACE = "contact_form";
const WINDOW_SECONDS = 600;
const MAX_PER_WINDOW = 8;

function windowBucket(nowMs: number): number {
  return Math.floor(nowMs / (WINDOW_SECONDS * 1000));
}

function hashKey(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

/** Rate limit por e-mail + WhatsApp normalizados. Sem IP em claro. */
export async function consumeContactLeadRateLimit(input: {
  email: string;
  digits: string;
  now?: number;
}): Promise<{ allowed: boolean }> {
  const now = input.now ?? Date.now();
  const bucket = windowBucket(now);
  const hashedKey = hashKey(`${input.email}|${input.digits}`);
  const id = `${NAMESPACE}:${hashedKey.slice(0, 24)}:${bucket}`;
  const expiresAt = new Date((bucket + 2) * WINDOW_SECONDS * 1000);
  const prisma = getPrisma();

  const row = await prisma.contactLeadRateLimitBucket.upsert({
    where: { namespace_hashedKey_windowBucket: { namespace: NAMESPACE, hashedKey, windowBucket: bucket } },
    create: { id, namespace: NAMESPACE, hashedKey, windowBucket: bucket, count: 1, expiresAt },
    update: { count: { increment: 1 }, expiresAt },
  });

  return { allowed: row.count <= MAX_PER_WINDOW };
}
