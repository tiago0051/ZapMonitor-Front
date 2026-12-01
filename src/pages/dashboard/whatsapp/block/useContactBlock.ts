import { useClientContext } from "@/context/ClientContext/clientContext";
import { whatsappContactBlockService } from "@/services/api/whatsappContactBlockService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { openContactQueryKey } from "../useOpenContact";

export const blockedContactsQueryKey = (clientId: string) => ["whatsapp", "blocked", clientId];

/** Bloquear e desbloquear uma conversa; a tela se atualiza na hora, sem esperar o socket. */
export const useContactBlock = (contactId: string) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();

  const applyToOpenContact = (block: WhatsappContactBlock) => {
    queryClient.setQueryData<WhatsappContactMessage | undefined>(openContactQueryKey(contactId), (current) =>
      current ? { ...current, blockedAt: block.blockedAt, blockReason: block.blockReason } : current,
    );
    queryClient.invalidateQueries({ queryKey: ["whatsapp", "contacts"] });
    queryClient.invalidateQueries({ queryKey: ["whatsapp", "contactsStats"] });
    queryClient.invalidateQueries({ queryKey: [`contact-${contactId}`] });
    queryClient.invalidateQueries({ queryKey: blockedContactsQueryKey(client.id) });
  };

  const blockMutation = useMutation({
    mutationFn: (reason?: string) => whatsappContactBlockService.block(client.id, contactId, reason),
    onError: requestErrorHandling,
    onSuccess: (block) => {
      applyToOpenContact(block);
      toast.success("Contato bloqueado");
    },
  });

  const unblockMutation = useMutation({
    mutationFn: () => whatsappContactBlockService.unblock(client.id, contactId),
    onError: requestErrorHandling,
    onSuccess: (block) => {
      applyToOpenContact(block);
      toast.success("Contato desbloqueado");
    },
  });

  return {
    canBlock: can("contacts.block"),
    block: blockMutation.mutate,
    unblock: unblockMutation.mutate,
    isPending: blockMutation.isPending || unblockMutation.isPending,
  };
};
