import { isBefore } from "date-fns";

/** Diz se o atendente pode responder livremente o contato agora. */
export const canReplyToContact = (contact: WhatsappContactMessage, contactService?: WhatsappContactService) => {
  const isReplyTimeExpired = contact.replyTimeExpiredAt ? isBefore(new Date(contact.replyTimeExpiredAt), new Date()) : false;

  // Bloqueado não recebe nada; a tela já reage ao bloqueio antes de o atendimento ser recarregado
  return { isReplyTimeExpired, canSendMessage: !!contactService?.canBeSentMessage && !isReplyTimeExpired && !contact.blockedAt };
};
