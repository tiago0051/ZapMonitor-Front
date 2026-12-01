import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useState, type FC } from "react";

// Mesmo limite da coluna no back
export const BLOCK_REASON_MAX_LENGTH = 500;

type BlockContactDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contactName: string;
  onConfirm: (reason?: string) => void;
};

const textareaClassName =
  "border-input bg-background focus-visible:ring-ring w-full resize-y rounded-md border px-3 py-2 text-base focus-visible:ring-1 focus-visible:outline-none md:text-sm";

/** Conteúdo montado só enquanto está aberto: cada abertura começa sem motivo. */
const BlockContactForm: FC<Omit<BlockContactDialogProps, "open" | "onOpenChange">> = ({ contactName, onConfirm }) => {
  const [reason, setReason] = useState("");
  const confirm = () => onConfirm(reason.trim() || undefined);

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Bloquear {contactName}?</AlertDialogTitle>
        <AlertDialogDescription asChild>
          <div className="grid gap-2">
            <p>Enquanto estiver bloqueado:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>o que ele mandar é descartado, sem abrir atendimento, passar pelo fluxo ou pela IA;</li>
              <li>ligações dele são recusadas;</li>
              <li>nada sai para ele: mensagens, modelos, campanhas, follow-ups e lembretes.</li>
            </ul>
            <p>O atendimento aberto é encerrado agora. O histórico da conversa continua aqui e dá para desbloquear quando quiser.</p>
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="grid gap-2">
        <Label htmlFor="block-contact-reason">Motivo (opcional, só a equipe vê)</Label>
        <textarea
          id="block-contact-reason"
          rows={2}
          maxLength={BLOCK_REASON_MAX_LENGTH}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              confirm();
            }
          }}
          placeholder="Ex.: spam, ofensas, número errado"
          className={textareaClassName}
        />
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction className={cn(buttonVariants({ variant: "destructive" }))} onClick={confirm}>
          Bloquear
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
};

/** Confirmação do bloqueio, explicando o que muda, com motivo opcional. */
export const BlockContactDialog: FC<BlockContactDialogProps> = ({ open, onOpenChange, contactName, onConfirm }) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <BlockContactForm
        contactName={contactName}
        onConfirm={(reason) => {
          onConfirm(reason);
          onOpenChange(false);
        }}
      />
    </AlertDialogContent>
  </AlertDialog>
);
