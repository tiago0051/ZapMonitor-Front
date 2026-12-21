import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { approvalsQueryKey } from "@/hooks/use-today";
import { AssistantChat } from "@/pages/dashboard/assistant/components/assistantChat";
import { todayService } from "@/services/api/todayService";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useState, type FC } from "react";
import { Link, useLocation } from "react-router";

const MAESTRO_STARTERS = [
  "Como foi a semana? Estamos no ritmo do objetivo?",
  "Qual gestor está puxando o resultado para baixo e por quê?",
  "O que você faria agora para vender mais?",
  "Foque a próxima semana em reativar quem já comprou",
];

/**
 * Conversa com o maestro: o mesmo motor do assistente, com a tela do maestro como contexto (o servidor troca as
 * instruções e abre as ferramentas da agência). Mudanças viram plano para aprovação, como no assistente.
 */
export const MaestroChat: FC<{ variant: "aside" | "sheet" }> = ({ variant }) => {
  const { pathname } = useLocation();
  // undefined abre a conversa mais recente
  const [conversationId, setConversationId] = useState<string | null | undefined>(undefined);
  const [open, setOpen] = useState(false);

  const chat = (
    <AssistantChat
      variant="panel"
      conversationId={conversationId}
      onConversationChange={setConversationId}
      page={pathname}
      starters={MAESTRO_STARTERS}
      emptyTitle="Converse com o maestro"
      emptyDescription="Pergunte como estão os resultados ou dê uma direção. O que mudar vira um plano que só roda depois de aprovado no Início."
      className="h-full"
    />
  );

  if (variant === "aside") return chat;

  return (
    <>
      <Button className="fixed right-4 bottom-4 z-20 shadow-lg lg:hidden" onClick={() => setOpen(true)}>
        <MessageCircle className="h-4 w-4" />
        Conversar com o maestro
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="h-dvh w-full gap-0 p-0 sm:max-w-xl">
          <SheetHeader className="border-b py-3 pr-12">
            <SheetTitle>Maestro</SheetTitle>
            <SheetDescription className="text-xs">Nada muda sem a sua aprovação.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 p-2 sm:p-3">{chat}</div>
        </SheetContent>
      </Sheet>
    </>
  );
};

/** Quantas aprovações esperam a pessoa: elas ficam no Início, em "Para aprovar". */
export const MaestroApprovalsLink: FC = () => {
  const { client } = useClientContext();
  const baseUrl = useBaseUrl();
  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey: approvalsQueryKey(client.id),
    queryFn: () => todayService.findApprovals(client.id),
    refetchInterval: 60 * 1000,
  });
  const count = query.data?.items.length ?? 0;
  if (count === 0) return null;

  return (
    <Link
      to={baseUrl}
      className="border-primary/40 bg-primary/5 hover:bg-primary/10 flex items-center gap-2 rounded-lg border p-3 text-sm transition-colors"
    >
      <CheckCircle2 className="text-primary h-4 w-4 shrink-0" />
      <span className="flex-1">
        {count === 1 ? "1 item espera" : `${count} itens esperam`} a sua aprovação no Início, em “Para aprovar”.
      </span>
      <span className="text-primary font-medium">Abrir</span>
    </Link>
  );
};
