/** (11) 98765-4321 de 5511987654321; outros países ficam com + e os dígitos. */
export const formatWhatsapp = (digits: string) => {
  const match = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(digits);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : `+${digits}`;
};

/** Quem vai responder, numa linha. */
export const contactLabel = (contact: PlanContact | null) => {
  if (!contact) return null;
  if (contact.source === "IMPLANTER") return contact.name ? `${contact.name}, que acompanha a sua empresa` : null;
  return contact.name ?? null;
};
