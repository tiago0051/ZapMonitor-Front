type WhatsappContactBlock = {
  // Id da conversa (o mesmo do atendimento)
  id: string;
  phoneNumber: string;
  name: string | null;
  blockedAt: string | null;
  blockReason: string | null;
  blockedBy: { id: string; name: string } | null;
};
