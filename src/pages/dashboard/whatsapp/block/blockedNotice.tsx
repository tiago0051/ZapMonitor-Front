import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Ban } from "lucide-react";
import type { FC } from "react";
import { useContactBlock } from "./useContactBlock";

/** No lugar da caixa de mensagem: a conversa está bloqueada, por quê e o atalho para desbloquear. */
export const BlockedNotice: FC<{ contact: WhatsappContactMessage }> = ({ contact }) => {
  const { canBlock, unblock, isPending } = useContactBlock(contact.id);

  return (
    <div className="border-destructive/30 bg-destructive/5 flex flex-col gap-2 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2 text-sm">
        <Ban className="text-destructive mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-foreground font-medium">
            Contato bloqueado{contact.blockedAt ? ` em ${format(new Date(contact.blockedAt), "dd/MM/yyyy")}` : ""}
          </p>
          <p className="text-muted-foreground text-xs">
            {contact.blockReason ? `Motivo: ${contact.blockReason}. ` : ""}O que ele manda é descartado e nada é enviado para ele.
          </p>
        </div>
      </div>
      {canBlock && (
        <Button variant="outline" size="sm" className="flex-shrink-0" disabled={isPending} onClick={() => unblock()}>
          Desbloquear
        </Button>
      )}
    </div>
  );
};
