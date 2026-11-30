import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { textareaClassName } from "@/pages/dashboard/offers/offerUtils";
import { proposalService } from "@/services/api/proposalService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Send, Sparkles, Undo2 } from "lucide-react";
import { useEffect, useRef, useState, type FC } from "react";

type Message = {
  role: "USER" | "AI";
  text: string;
  changed?: string[];
  // Como estava antes do ajuste e a versão que o ajuste gerou: o desfazer só vale enquanto nada mudou depois
  undo?: { title: string; sections: ProposalSection[]; version: number };
};

const SUGGESTIONS = [
  "Deixe o texto mais curto",
  "Use um tom mais formal",
  "Inclua o que foi combinado na reunião",
  "Destaque os próximos passos",
];
// Quantas trocas anteriores vão junto para a IA entender o "agora tire isso"
const HISTORY = 8;

/**
 * Conversa com a IA para ajustar o texto antes de gerar o PDF: a pessoa pede ("deixe mais curto") e a IA muda só as seções
 * necessárias. Preços, itens e condições continuam no editor. O último ajuste pode ser desfeito.
 */
export const ProposalAdjustChat: FC<{
  proposal: Proposal;
  disabled: boolean;
  disabledReason?: string;
  onApplied: (updated: Proposal, message?: string) => void;
  onBusyChange: (busy: boolean) => void;
}> = ({ proposal, disabled, disabledReason, onApplied, onBusyChange }) => {
  const { client } = useClientContext();
  const [messages, setMessages] = useState<Message[]>([]);
  const [instruction, setInstruction] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const adjust = useMutation({
    mutationFn: ({ text, history }: { text: string; history: ProposalAdjustTurn[]; before: Pick<Proposal, "title" | "sections"> }) =>
      proposalService.adjustWithAi(client.id, proposal.id, text, history),
    onError: (error, { text }) => {
      // O pedido volta para a caixa para a pessoa tentar de novo
      setMessages((current) => current.slice(0, -1));
      setInstruction(text);
      requestErrorHandling(error);
    },
    onSuccess: (result, { before }) => {
      const changedSomething = result.changed.length > 0;
      setMessages((current) => [
        ...current,
        {
          role: "AI",
          text: result.reply,
          changed: result.changed,
          undo: changedSomething ? { title: before.title, sections: before.sections, version: result.proposal.version } : undefined,
        },
      ]);
      if (changedSomething) onApplied(result.proposal);
    },
  });
  const undo = useMutation({
    mutationFn: (snapshot: NonNullable<Message["undo"]>) =>
      proposalService.update(client.id, proposal.id, { title: snapshot.title, sections: snapshot.sections }),
    onError: requestErrorHandling,
    onSuccess: (updated) => {
      setMessages((current) => [
        ...current.map((message) => ({ ...message, undo: undefined })),
        { role: "AI", text: "Desfiz o último ajuste." },
      ]);
      onApplied(updated, "Ajuste desfeito");
    },
  });

  const pending = adjust.isPending || undo.isPending;
  useEffect(() => onBusyChange(pending), [pending, onBusyChange]);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending]);

  const send = (text: string) => {
    const value = text.trim();
    if (value.length < 3 || pending || disabled) return;
    const history = messages.slice(-HISTORY).map(({ role, text: turn }) => ({ role, text: turn }));
    setMessages((current) => [...current, { role: "USER", text: value }]);
    setInstruction("");
    adjust.mutate({ text: value, history, before: { title: proposal.title, sections: proposal.sections } });
  };

  // Só o ajuste mais recente se desfaz, e só se a proposta não mudou depois dele
  const lastUndoIndex = messages.reduce((last, message, index) => (message.undo ? index : last), -1);
  const canUndo = (index: number) => index === lastUndoIndex && messages[index].undo?.version === proposal.version;

  return (
    <section className="grid gap-2 rounded-lg border p-3" aria-label="Ajustar com a IA">
      <div className="flex items-center gap-2">
        <Sparkles className="text-primary h-4 w-4" />
        <h3 className="text-sm font-medium">Pedir ajustes à IA</h3>
      </div>
      <p className="text-muted-foreground text-xs">
        Diga o que mudar no texto, antes de gerar o PDF. Preços, itens e condições de pagamento você ajusta nos campos acima.
      </p>

      {messages.length > 0 && (
        <div ref={listRef} className="grid max-h-64 gap-2 overflow-y-auto pr-1" aria-live="polite">
          {messages.map((message, index) => (
            <div
              key={index}
              className={cn(
                "max-w-[90%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap",
                message.role === "USER" ? "bg-primary text-primary-foreground justify-self-end" : "bg-muted justify-self-start",
              )}
            >
              {message.text}
              {message.role === "AI" && message.changed && (
                <p className="text-muted-foreground mt-1 text-xs">
                  {message.changed.length ? `Alterado: ${message.changed.join(", ")}` : "Nada foi alterado."}
                </p>
              )}
              {canUndo(index) && (
                <Button size="sm" variant="ghost" className="mt-1 h-7 px-2" disabled={pending} onClick={() => undo.mutate(message.undo!)}>
                  <Undo2 className="h-3.5 w-3.5" />
                  Desfazer
                </Button>
              )}
            </div>
          ))}
          {adjust.isPending && (
            <div className="bg-muted text-muted-foreground flex items-center gap-2 justify-self-start rounded-lg px-3 py-2 text-sm">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Ajustando...
            </div>
          )}
        </div>
      )}

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((suggestion) => (
            <Button
              key={suggestion}
              size="sm"
              variant="outline"
              className="h-7 rounded-full px-2.5 text-xs"
              disabled={disabled || pending}
              onClick={() => send(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      )}

      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send(instruction);
        }}
      >
        <textarea
          id="proposal-adjust"
          aria-label="O que a IA deve ajustar"
          rows={2}
          maxLength={1000}
          className={cn(textareaClassName, "flex-1")}
          placeholder={disabled && disabledReason ? disabledReason : 'Ex.: "deixe o contexto mais curto e cite o início em janeiro"'}
          disabled={disabled || pending}
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(instruction);
            }
          }}
        />
        <Button type="submit" size="icon" aria-label="Enviar pedido" disabled={disabled || pending || instruction.trim().length < 3}>
          {adjust.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </section>
  );
};
