import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, Eye, Flag, Loader2, Play } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";
import { formatMoney } from "../adsUtils";
import { percentLabel, shadowManagerLabel, shadowOutcomeInfo } from "./autonomyUtils";

type Filter = "all" | "open" | "evaluated";

/**
 * Modo sombra: o piloto decide todo dia o que faria na conta, sem aplicar. Uma semana depois cada decisão é comparada
 * com o que o gestor fez e julgada pelo resultado; o placar por ação mostra o que já dá para liberar.
 */
export const AdsShadow: FC<{ account: AdAccount }> = ({ account }) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const params = { clientId: client.id, accountId: account.id };
  const shadowKey = ["adAutonomy", "shadow", client.id, account.id];
  const [filter, setFilter] = useState<Filter>("all");

  const shadowQuery = useQuery({ queryKey: shadowKey, queryFn: () => adAutonomyService.findShadow({ params }) });
  const onSuccess = (data: AdShadow) => {
    queryClient.setQueryData(shadowKey, data);
    queryClient.invalidateQueries({ queryKey: ["adAutonomy", "mandate", client.id, account.id] });
    queryClient.invalidateQueries({ queryKey: ["adAutonomy", "diary", client.id, account.id] });
  };
  const onError = (error: unknown) => requestErrorHandling(error);
  const start = useMutation({
    mutationFn: () => adAutonomyService.startShadow({ params }),
    onSuccess: (data) => {
      onSuccess(data);
      toast.success("Modo sombra iniciado");
    },
    onError,
  });
  const end = useMutation({
    mutationFn: () => adAutonomyService.endShadow({ params }),
    onSuccess: (data) => {
      onSuccess(data);
      toast.success("Modo sombra encerrado: a autonomia segue o mandato");
    },
    onError,
  });
  const run = useMutation({ mutationFn: () => adAutonomyService.runShadow({ params }), onSuccess, onError });

  if (shadowQuery.isLoading) return <LoadingState label="Carregando o modo sombra..." />;
  if (shadowQuery.isError || !shadowQuery.data)
    return <ErrorState message="Não foi possível carregar o modo sombra" onRetry={() => shadowQuery.refetch()} />;

  const shadow = shadowQuery.data;
  const readiness = shadow.readiness;
  const decisions = shadow.decisions.filter((decision) =>
    filter === "open" ? decision.status === "OPEN" : filter === "evaluated" ? decision.status === "EVALUATED" : true,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4">
        <div className="flex max-w-2xl min-w-0 flex-col gap-1">
          <h3 className="flex items-center gap-2 font-semibold">
            <Eye className="size-4" />
            {shadow.active ? "Modo sombra rodando" : shadow.endedAt ? "Modo sombra encerrado" : "Modo sombra"}
          </h3>
          <p className="text-muted-foreground text-sm">
            O piloto decide todo dia o que faria na conta (pausar, trocar criativo, mover e mudar verba, criar testes) sem mexer em nada.
            Uma semana depois, cada decisão é comparada com o que você fez e com o resultado.
          </p>
          {shadow.cleanAccount && (
            <p className="text-sm">
              Conta nova: quem decide é o próprio ciclo da primeira campanha. Cada sugestão dele espera a sua aprovação e, uma semana
              depois, é julgada pelo resultado (custo por venda contra o máximo do mandato e contra a semana anterior).
            </p>
          )}
          {shadow.active && shadow.startedAt && (
            <p className="text-sm">
              Desde {format(new Date(shadow.startedAt), "dd/MM")} ({readiness?.days ?? 0} dia(s)).{" "}
              {shadow.lastRunAt
                ? `Última rodada ${format(new Date(shadow.lastRunAt), "dd/MM HH:mm")}: ${shadow.lastRunSummary ?? ""}`
                : "Roda todo dia às 10h30."}
            </p>
          )}
          {!shadow.active && shadow.endedAt && (
            <p className="text-sm">
              Encerrado em {format(new Date(shadow.endedAt), "dd/MM")}
              {shadow.endedByUserName ? ` por ${shadow.endedByUserName}` : ""}.
            </p>
          )}
          {shadow.required && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              A conta não tem histórico próprio: a IA só aplica mudanças sozinha depois que a sombra fechar o placar.
            </p>
          )}
          {shadow.active && readiness && (
            <div className="mt-1 text-sm">
              {readiness.ready ? (
                <p className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-4" /> Placar fechado: já dá para encerrar a sombra.
                </p>
              ) : (
                <ul className="text-muted-foreground list-disc pl-5">
                  {readiness.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {shadow.active && can("ads.manage") && (
            <Button variant="outline" disabled={run.isPending} onClick={() => run.mutate()}>
              {run.isPending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              Rodar agora
            </Button>
          )}
          {shadow.active && can("ads.approve") && (
            <Button disabled={!readiness?.canEnd || end.isPending} onClick={() => end.mutate()}>
              {end.isPending ? <Loader2 className="size-4 animate-spin" /> : <Flag className="size-4" />}
              Encerrar sombra
            </Button>
          )}
          {!shadow.active && can("ads.approve") && (
            <Button
              variant={shadow.endedAt ? "outline" : "default"}
              disabled={!shadow.canStart || start.isPending}
              onClick={() => start.mutate()}
            >
              {start.isPending ? <Loader2 className="size-4 animate-spin" /> : <Eye className="size-4" />}
              {shadow.endedAt ? "Rodar a sombra de novo" : "Começar o modo sombra"}
            </Button>
          )}
        </div>
        {!shadow.active && !shadow.canStart && (
          <p className="text-muted-foreground w-full text-xs">Defina o custo por venda máximo na aba Mandato para começar.</p>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
            <tr>
              <th className="p-2 font-medium">Ação</th>
              <th className="p-2 text-right font-medium">Decisões</th>
              <th className="p-2 text-right font-medium">Julgadas</th>
              <th className="p-2 text-right font-medium">Acerto</th>
              <th className="p-2 text-right font-medium">Igual ao gestor</th>
              <th className="p-2 font-medium">Liberação</th>
            </tr>
          </thead>
          <tbody>
            {[...shadow.scoreboard, shadow.total].map((row) => (
              <tr key={row.label} className={cn("border-t", row.label === "Total" && "font-semibold")}>
                <td className="p-2">{row.label}</td>
                <td className="p-2 text-right">{row.decisions}</td>
                <td className="p-2 text-right">
                  {row.judged} ({row.right} certa(s), {row.wrong} errada(s))
                </td>
                <td className="p-2 text-right">{percentLabel(row.hitRate)}</td>
                <td className="p-2 text-right">
                  {percentLabel(row.agreementRate)}
                  {row.compared ? ` de ${row.compared}` : ""}
                </td>
                <td className="p-2 text-xs">
                  {row.label === "Total"
                    ? ""
                    : row.action === "CREATE_TESTS"
                      ? "Sem julgamento"
                      : row.eligible
                        ? "Pode liberar"
                        : "Juntando dados"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-muted-foreground border-t p-2 text-xs">
          Uma ação pode ser liberada para a IA aplicar sozinha com 8 decisões julgadas e 70% de acerto. Decisões sem gasto depois (por
          exemplo, porque você pausou) contam na comparação com o gestor, mas não no acerto.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "Todas"],
              ["open", "Esperando a semana"],
              ["evaluated", "Julgadas"],
            ] as [Filter, string][]
          ).map(([id, label]) => (
            <Button key={id} size="sm" variant={filter === id ? "default" : "outline"} onClick={() => setFilter(id)}>
              {label}
            </Button>
          ))}
        </div>
        {!decisions.length && <p className="text-muted-foreground text-sm">Nenhuma decisão aqui ainda.</p>}
        {decisions.map((decision) => (
          <ShadowCard
            key={decision.id}
            decision={decision}
            label={shadow.scoreboard.find((row) => row.action === decision.action)?.label}
            currency={account.currency}
          />
        ))}
      </div>
    </div>
  );
};

const budgetChange = (decision: AdShadowDecision, currency: string) => {
  const before = decision.before.dailyBudget;
  const after = decision.after.dailyBudget;
  return typeof before === "number" && typeof after === "number"
    ? `${formatMoney(before, currency)} → ${formatMoney(after, currency)} por dia`
    : null;
};

const ShadowCard: FC<{ decision: AdShadowDecision; label?: string; currency: string }> = ({ decision, label, currency }) => {
  const budget = budgetChange(decision, currency);
  return (
    <div className="flex flex-col gap-1 rounded-md border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          {label ?? decision.action} · {decision.targetName}
        </p>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">{format(new Date(decision.decidedAt), "dd/MM HH:mm")}</span>
          {decision.outcome ? (
            <span className={cn("rounded px-2 py-0.5", shadowOutcomeInfo[decision.outcome].className)}>
              {shadowOutcomeInfo[decision.outcome].label}
            </span>
          ) : (
            <span className="bg-muted text-muted-foreground rounded px-2 py-0.5">
              {decision.status === "NOT_EVALUABLE" ? "Só registro" : `Julga em ${format(new Date(decision.evaluateAt), "dd/MM")}`}
            </span>
          )}
        </div>
      </div>
      {budget && <p className="text-xs">{budget}</p>}
      <p className="text-muted-foreground">{decision.reason}</p>
      {decision.source === "CYCLE"
        ? decision.managerDetail && <p className="text-xs">{decision.managerDetail}</p>
        : decision.managerAction && (
            <p className="text-xs">
              <strong>{shadowManagerLabel[decision.managerAction]}:</strong> {decision.managerDetail}
            </p>
          )}
      {decision.outcomeDetail && <p className="text-xs">{decision.outcomeDetail}</p>}
    </div>
  );
};
