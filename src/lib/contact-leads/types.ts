export const CONTACT_LEAD_STATUSES = [
  "NEW",
  "IN_PROGRESS",
  "QUALIFIED",
  "PROPOSAL_SENT",
  "CONVERTED",
  "LOST",
  "ARCHIVED",
] as const;

export type ContactLeadStatusValue = (typeof CONTACT_LEAD_STATUSES)[number];

export const CONTACT_LEAD_STATUS_LABELS: Record<ContactLeadStatusValue, string> = {
  NEW: "Novo",
  IN_PROGRESS: "Em atendimento",
  QUALIFIED: "Qualificado",
  PROPOSAL_SENT: "Proposta enviada",
  CONVERTED: "Convertido",
  LOST: "Perdido",
  ARCHIVED: "Arquivado",
};

export type ContactNotificationKindValue = "ADMIN" | "CONFIRMATION";
export type ContactNotificationStatusValue = "PENDING" | "PROCESSING" | "ACCEPTED" | "FAILED" | "UNKNOWN";
