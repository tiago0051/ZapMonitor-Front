import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { approvalsQueryKey, todayQueryKey, useToday } from "@/hooks/use-today";
import { crmService } from "@/services/api/crmService";
import { todayService } from "@/services/api/todayService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  HandCoins,
  Images,
  Inbox,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Target,
  Undo2,
  Users,
} from "lucide-react";
import { type FC, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { crmTextareaClassName, formatCurrency } from "../crm/crmUtils";
import { ApprovalsSection } from "./approvalsSection";

// Opção da lista para escrever um motivo que não está cadastrado
const OTHER_REASON = "other";

// Aprovações agora são decididas na seção "Para aprovar"; os atalhos antigos para as telas das áreas saem da lista
const APPROVAL_ITEM_TYPES: TodayItemType[] = ["AD_CHANGES", "CREATIVE_BANK", "POSTS", "MAESTRO_AGENDA", "MANDATE_REVIEW"];
const APPROVALS_REFRESH_MS = 60 * 1000;

const ICONS: Record<TodayItemType, LucideIcon> = {
  ONBOARDING: Target,
  CONVERSATIONS: MessageCircle,
  QUEUE: Users,
  CLOSE_DEALS: HandCoins,
  AD_CHANGES: Megaphone,
  CREATIVE_BANK: Images,
  POSTS: Images,
  MAESTRO_AGENDA: Sparkles,
  MANDATE_REVIEW: Megaphone,
  DEAL_TASKS: ClipboardList,
  PLANNER_TASKS: CalendarCheck,
  LOST_DEALS: RotateCcw,
};

const ACTION_LABEL: Partial<Record<TodayItemType, string>> = {
  ONBOARDING: "Fazer agora",
  CONVERSATIONS: "Responder",
  QUEUE: "Ver a fila",
  CLOSE_DEALS: "Ver no CRM",
  AD_CHANGES: "Revisar",
  CREATIVE_BANK: "Aprovar",
  POSTS: "Aprovar",
  MAESTRO_AGENDA: "Ver a pauta",
  MANDATE_REVIEW: "Revisar",
  DEAL_TASKS: "Ver tarefas",
  PLANNER_TASKS: "Ver tarefas",
  LOST_DEALS: "Ver no CRM",
};

const RETURN_MESSAGE: Record<TodayReturnToFlowResult["result"], string> = {
  STARTED: "Contato de volta ao atendimento automático.",
  OUTSIDE_WINDOW: "Já passou o prazo de resposta livre do WhatsApp. Abra a conversa e mande um modelo para retomar.",
  NO_FLOW: "O número em que o contato falou não tem fluxo ligado. Abra a conversa para atender.",
  SERVICE_LIMIT: "O limite de atendimentos do plano foi atingido.",
  FLOW_INACTIVE: "O fluxo do número está desligado.",
  NO_CONTACT: "Este negócio não tem conversa no WhatsApp.",
  FAILED: "Não foi possível devolver o contato agora. Tente de novo em instantes.",
};

const daysLabel = (days: number) => (days === 1 ? "1 dia" : `${days} dias`);

/**
 * Tela Hoje (o6): tudo que depende da pessoa agora, de todas as áreas que ela vê, numa lista só. O "fechou?" marca
 * ganho ou perdido aqui mesmo (rota de mover do CRM) e o contato perdido pode voltar ao atendimento automático.
 */
export const TodayPage: FC = () => {
  const { client } = useClientContext();
  const baseUrl = useBaseUrl();
  const queryClient = useQueryClient();

  const todayQuery = useToday();
  const approvalsQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: approvalsQueryKey(client.id),
    queryFn: () => todayService.findApprovals(client.id),
    refetchInterval: APPROVALS_REFRESH_MS,
  });

  // A chave das aprovações começa com a do Hoje: recarrega as duas
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: todayQueryKey(client.id) });
    void queryClient.invalidateQueries({ queryKey: ["crm", "deals"] });
  };

  // Sem a lista de aprovações (erro), os atalhos antigos continuam levando às telas das áreas
  const approvals = approvalsQuery.data?.items ?? [];
  const items = (todayQuery.data?.items ?? []).filter((item) => !approvalsQuery.isSuccess || !APPROVAL_ITEM_TYPES.includes(item.type));

  return (
    <div className="mx-auto size-full max-w-3xl overflow-auto px-4 py-6">
      <div className="space-y-4">
        <header>
          <h1 className="text-2xl font-semibold">Hoje</h1>
          <p className="text-muted-foreground text-sm">
            O que está esperando por você, de todas as áreas, e o que aprovar. Às 19h chega o resumo do dia.
          </p>
        </header>

        {todayQuery.isLoading ? (
          <LoadingState />
        ) : todayQuery.isError ? (
          <ErrorState message="Não foi possível carregar o dia." onRetry={() => todayQuery.refetch()} isRetrying={todayQuery.isFetching} />
        ) : items.length === 0 && approvals.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Nada esperando por você"
            description="Quando chegar conversa, aprovação ou negócio para marcar, aparece aqui."
            action={
              <Button variant="outline" asChild>
                <Link to={baseUrl}>Ir para o início</Link>
              </Button>
            }
          />
        ) : (
          <>
            <ApprovalsSection items={approvals} baseUrl={baseUrl} onChanged={refresh} />
            {items.length > 0 && (
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.type}>
                    <TodayItemCard item={item} baseUrl={baseUrl} onChanged={refresh} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const TodayItemCard: FC<{ item: TodayItem; baseUrl: string; onChanged: () => void }> = ({ item, baseUrl, onChanged }) => {
  const Icon = ICONS[item.type] ?? Inbox;
  const highlight = item.type === "ONBOARDING" || item.type === "CLOSE_DEALS";

  return (
    <div className={`bg-card rounded-xl border p-4 shadow-xs ${highlight ? "border-primary/40" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{item.title}</h2>
          {item.description && <p className="text-muted-foreground text-sm">{item.description}</p>}
        </div>
        <Button asChild size="sm" variant={highlight ? "default" : "outline"} className="shrink-0">
          <Link to={`${baseUrl}/${item.web}`}>
            <span className="hidden sm:inline">{ACTION_LABEL[item.type] ?? "Abrir"}</span>
            <ArrowRight className="h-4 w-4" aria-label={ACTION_LABEL[item.type] ?? "Abrir"} />
          </Link>
        </Button>
      </div>
      {item.action === "MARK_DEAL" && item.deals && (
        <CloseDealsList deals={item.deals} total={item.count} baseUrl={baseUrl} onChanged={onChanged} />
      )}
      {item.action === "RETURN_TO_FLOW" && item.deals && (
        <LostDealsList deals={item.deals} total={item.count} baseUrl={baseUrl} onChanged={onChanged} />
      )}
    </div>
  );
};

const DealLine: FC<{ deal: TodayDeal; detail: string }> = ({ deal, detail }) => (
  <div className="min-w-0 flex-1">
    <p className="truncate text-sm font-medium">{deal.contactName || deal.title}</p>
    <p className="text-muted-foreground truncate text-xs">
      {detail}
      {deal.value ? ` · ${formatCurrency(deal.value)}` : ""}
    </p>
  </div>
);

/** "Fechou?": ganho em um toque; perdido pede o motivo, como no quadro do CRM. */
const CloseDealsList: FC<{ deals: TodayDeal[]; total: number; baseUrl: string; onChanged: () => void }> = ({
  deals,
  total,
  baseUrl,
  onChanged,
}) => {
  const { client } = useClientContext();
  const [losing, setLosing] = useState<TodayDeal | null>(null);
  const [lostReasonId, setLostReasonId] = useState("");
  const [lostReason, setLostReason] = useState("");

  const lostReasonsQuery = useQuery({
    queryKey: ["crm", "lostReasons", client.id],
    queryFn: () => crmService.findAllLostReasons({ params: { clientId: client.id } }),
    enabled: !!losing,
  });
  const activeReasons = (lostReasonsQuery.data ?? []).filter((reason) => reason.active);
  const isWriting = activeReasons.length === 0 || lostReasonId === OTHER_REASON;
  const canConfirmLoss = isWriting ? !!lostReason.trim() : !!lostReasonId;

  const moveDeal = useMutation({ mutationFn: crmService.moveDeal, onError: requestErrorHandling, onSuccess: onChanged });

  const markWon = (deal: TodayDeal) => {
    if (!deal.wonStageId) return;
    moveDeal.mutate(
      { params: { clientId: client.id, dealId: deal.id }, body: { stageId: deal.wonStageId } },
      { onSuccess: () => toast.success("Venda marcada!") },
    );
  };

  const openLoss = (deal: TodayDeal) => {
    setLostReason("");
    setLostReasonId("");
    setLosing(deal);
  };

  const confirmLoss = () => {
    if (!losing?.lostStageId || !canConfirmLoss) return;
    moveDeal.mutate(
      {
        params: { clientId: client.id, dealId: losing.id },
        body: { stageId: losing.lostStageId, ...(isWriting ? { lostReason: lostReason.trim() } : { lostReasonId }) },
      },
      {
        onSuccess: () => {
          setLosing(null);
          toast.success("Negócio marcado como perdido.");
        },
      },
    );
  };

  return (
    <>
      <ul className="mt-3 divide-y border-t">
        {deals.map((deal) => (
          <li key={deal.id} className="flex flex-wrap items-center gap-2 py-2">
            <DealLine deal={deal} detail={`${deal.stageName} · parado há ${daysLabel(deal.days)}`} />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => markWon(deal)} disabled={!deal.wonStageId || moveDeal.isPending}>
                Ganhei
              </Button>
              <Button size="sm" variant="outline" onClick={() => openLoss(deal)} disabled={!deal.lostStageId || moveDeal.isPending}>
                Perdi
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {total > deals.length && (
        <Link to={`${baseUrl}/crm`} className="text-primary mt-1 inline-block text-sm">
          E mais {total - deals.length} no CRM
        </Link>
      )}

      <Dialog open={!!losing} onOpenChange={(open) => !open && setLosing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Marcar como perdido</DialogTitle>
            <DialogDescription>O motivo fica no histórico do negócio e ajuda a entender por que as vendas não fecham.</DialogDescription>
          </DialogHeader>
          {activeReasons.length > 0 && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Motivo da perda</legend>
              <div className="grid max-h-[40dvh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {[...activeReasons, { id: OTHER_REASON, name: "Outro motivo" }].map((reason) => (
                  <label key={reason.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="today-lost-reason"
                      value={reason.id}
                      checked={lostReasonId === reason.id}
                      onChange={() => setLostReasonId(reason.id)}
                      className="accent-primary h-4 w-4"
                    />
                    {reason.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {isWriting && !lostReasonsQuery.isLoading && (
            <div className="grid gap-2">
              <Label htmlFor="today-lost-reason-text">{activeReasons.length > 0 ? "Descreva o motivo" : "Motivo da perda"}</Label>
              <textarea
                id="today-lost-reason-text"
                value={lostReason}
                onChange={(event) => setLostReason(event.target.value)}
                maxLength={500}
                placeholder="Ex.: Fechou com a concorrência"
                className={crmTextareaClassName}
                autoFocus
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLosing(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmLoss} disabled={!canConfirmLoss || moveDeal.isPending}>
              Marcar como perdido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

/** Perdidos da semana: devolver ao atendimento automático do número, ou abrir a conversa quando passou a janela. */
const LostDealsList: FC<{ deals: TodayDeal[]; total: number; baseUrl: string; onChanged: () => void }> = ({
  deals,
  total,
  baseUrl,
  onChanged,
}) => {
  const { client } = useClientContext();
  const [result, setResult] = useState<Record<string, TodayReturnToFlowResult["result"]>>({});

  const returnToFlow = useMutation({
    mutationFn: todayService.returnLostToFlow,
    onError: requestErrorHandling,
    onSuccess: (response, variables) => {
      setResult((current) => ({ ...current, [variables.params.dealId]: response.result }));
      if (response.result === "STARTED") {
        toast.success(RETURN_MESSAGE.STARTED);
        onChanged();
      } else toast.info(RETURN_MESSAGE[response.result]);
    },
  });

  return (
    <>
      <ul className="mt-3 divide-y border-t">
        {deals.map((deal) => {
          const outcome = result[deal.id];
          const chatUrl = deal.whatsappContactId ? `${baseUrl}/whatsapp?contactId=${deal.whatsappContactId}` : null;
          return (
            <li key={deal.id} className="flex flex-wrap items-center gap-2 py-2">
              <DealLine deal={deal} detail={`Perdido há ${daysLabel(deal.days)}${deal.lostReason ? ` · ${deal.lostReason}` : ""}`} />
              <div className="flex gap-2">
                {outcome && outcome !== "STARTED" ? (
                  chatUrl && (
                    <Button size="sm" variant="outline" asChild>
                      <Link to={chatUrl}>Abrir conversa</Link>
                    </Button>
                  )
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => returnToFlow.mutate({ params: { clientId: client.id, dealId: deal.id } })}
                    disabled={returnToFlow.isPending}
                  >
                    <Undo2 className="h-4 w-4" aria-hidden />
                    Devolver ao atendimento
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {total > deals.length && <Badge variant="secondary">E mais {total - deals.length} no CRM</Badge>}
    </>
  );
};
