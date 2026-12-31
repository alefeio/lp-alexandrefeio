import { getPrisma } from "@/lib/db/prisma";
import type { PreparedLead } from "@/lib/lead";
import { contactLeadContentHash, isLikelyTestContact } from "@/lib/contact-leads/fingerprint";
import { sanitizeContactSourcePath } from "@/lib/contact-leads/source-path";

export type PersistContactLeadInput = {
  submissionId: string;
  lead: PreparedLead;
  objective: string;
  serviceName?: string | null;
  sourcePath?: string | null;
};

export type PersistContactLeadResult =
  | { ok: true; leadId: string; created: boolean; replay: boolean }
  | { ok: false; reason: "conflict" };

export async function persistContactLead(input: PersistContactLeadInput): Promise<PersistContactLeadResult> {
  const prisma = getPrisma();
  const contentHash = contactLeadContentHash(input.lead);
  const submissionId = input.submissionId.trim().slice(0, 80);
  if (!submissionId) return { ok: false, reason: "conflict" };

  const existing = await prisma.contactLead.findUnique({ where: { submissionId } });
  if (existing) {
    if (existing.contentHash !== contentHash) return { ok: false, reason: "conflict" };
    return { ok: true, leadId: existing.id, created: false, replay: true };
  }

  const modality =
    input.objective === "aplicar-orientacao" || input.objective === "delegar-implantacao"
      ? input.objective
      : null;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const lead = await tx.contactLead.create({
        data: {
          submissionId,
          contentHash,
          name: input.lead.name,
          company: input.lead.company,
          whatsapp: input.lead.whatsapp,
          whatsappDigits: input.lead.digits,
          email: input.lead.email,
          objective: input.objective,
          objectiveLabel: input.lead.interest,
          modality,
          serviceName: input.serviceName ?? null,
          sourcePath: sanitizeContactSourcePath(input.sourcePath),
          attribution: input.lead.attribution as object,
          isTest: isLikelyTestContact({
            email: input.lead.email,
            name: input.lead.name,
            company: input.lead.company,
          }),
          notifications: {
            create: [{ kind: "ADMIN" }, { kind: "CONFIRMATION" }],
          },
          activities: {
            create: {
              kind: "CREATED",
              body: "Contato recebido pelo formulário institucional.",
            },
          },
        },
      });
      return lead;
    });

    return { ok: true, leadId: created.id, created: true, replay: false };
  } catch (error) {
    // Corrida: outra requisição criou o mesmo submissionId.
    const raced = await prisma.contactLead.findUnique({ where: { submissionId } });
    if (raced && raced.contentHash === contentHash) {
      return { ok: true, leadId: raced.id, created: false, replay: true };
    }
    if (raced) return { ok: false, reason: "conflict" };
    throw error;
  }
}
