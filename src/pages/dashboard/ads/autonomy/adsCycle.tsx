import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { crmSelectClassName } from "@/pages/dashboard/crm/crmUtils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertTriangle, FlaskConical, Loader2, Play, Rocket, Sparkles } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";
import { formatMoney } from "../adsUtils";
import { AdsAgencyRules } from "./adsAgencyRules";
import { AdsCampaignTests } from "./adsCampaignTests";
import {
  cycleOutcomeLabel,
  cycleStageInfo,
  hypothesisSourceLabel,
  hypothesisStatusInfo,
  hypothesisVariableLabel,
  parseNumber,
} from "./autonomyUtils";

const BOARD_STAGES: AdCycleStage[] = ["TESTING", "VALIDATING", "SCALING", "FATIGUED"];

type SetupForm = { templateAdSetMetaId: string; testDailyBudget: string; scaleDailyBudget: string };

/**
 * Ciclo da campanha: a conta ganha uma campanha de testes (um conjunto de verba fixa por criativo) e uma de escala. Os
 * criativos aprovados do banco entram em teste pela lista de hipóteses da semana e os números decidem quem valida,
 * gradua para a escala, cansa e sai. Toda ação passa pelo mandato.
 */
export const AdsCycle: FC<{ account: AdAccount }> = ({ account }) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const params = { clientId: client.id, accountId: account.id };
  const cycleKey = ["adAutonomy", "cycle", client.id, account.id];
  const currency = account.currency;
  const [form, setForm] = useState<SetupForm>({ templateAdSetMetaId: "", testDailyBudget: "30", scaleDailyBudget: "100" });
  const [testBudgetDraft, setTestBudgetDraft] = useState<string | null>(null);
  const [showRetired, setShowRetired] = useState(false);

  const cycleQuery = useQuery({ queryKey: cycleKey, queryFn: () => adAutonomyService.findCycle({ params }) });
  const mandateQuery = useQuery({
    queryKey: ["adAutonomy", "mandate", client.id, account.id],
    queryFn: () => adAutonomyService.findMandate({ params }),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: cycleKey });
    queryClient.invalidateQueries({ queryKey: ["adAutonomy", "diary", client.id, account.id] });
    queryClient.invalidateQueries({ queryKey: ["adChanges"] });
  };
  const onError = (error: unknown) => requestErrorHandling(error);

  const setup = useMutation({
    mutationFn: (body: SetupAdCycleBody) => adAutonomyService.setupCycle({ params, body }),
    onSuccess: () => {
      toast.success("Estrutura montada na Meta: campanha de testes e campanha de escala");
      refresh();
    },
    onError,
  });
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => adAutonomyService.setCycleEnabled({ params, enabled }),
    onSuccess: refresh,
    onError,
  });
  const updateBudget = useMutation({
    mutationFn: (testDailyBudget: number) => adAutonomyService.updateCycle({ params, testDailyBudget }),
    onSuccess: () => {
      setTestBudgetDraft(null);
      toast.success("Verba dos próximos testes atualizada");
      refresh();
    },
    onError,
  });
  const run = useMutation({
    mutationFn: () => adAutonomyService.runCycle({ params }),
    onSuccess: (result) => {
      if (result.lastRunError) toast.error(`O ciclo não andou: ${result.lastRunError}`);
      else toast.success("Ciclo rodado");
      refresh();
    },
    onError,
  });
  const hypotheses = useMutation({
    mutationFn: () => adAutonomyService.proposeHypotheses({ params }),
    onSuccess: (data) => {
      queryClient.setQueryData(cycleKey, data);
      toast.success("Lista de testes da semana atualizada");
    },
    onError,
  });

  if (cycleQuery.isLoading) return <LoadingState label="Carregando o ciclo..." />;
  if (cycleQuery.isError || !cycleQuery.data)
    return <ErrorState message="Não foi possível carregar o ciclo" onRetry={() => cycleQuery.refetch()} />;

  const cycle = cycleQuery.data;
  const mandate = mandateQuery.data;
  const missingMandate = !!mandate && (!mandate.exists || !mandate.maxCostPerSale);

  if (!cycle.setup) {
    const testBudget = parseNumber(form.testDailyBudget);
    const scaleBudget = parseNumber(form.scaleDailyBudget);
    const valid = !!form.templateAdSetMetaId && !!testBudget && !!scaleBudget;
    return (
      <div className="flex max-w-3xl flex-col gap-4">
        <div className="rounded-lg border p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Rocket className="size-4" /> Montar o ciclo da campanha
          </h3>
          <p className="text-muted-foreground mt-1 text-sm">
            A ZScale cria duas campanhas na Meta. Na de <strong>testes</strong>, cada criativo aprovado do banco ganha um conjunto com verba
            fixa pequena. Quem vende dentro do custo máximo passa por validação e vai para a de <strong>escala</strong> com a mesma
            publicação (curtidas e comentários continuam). A escala sobe no máximo 20% a cada 3 dias, sempre dentro do teto do mandato.
          </p>
        </div>

        {missingMandate && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            Defina o custo por venda máximo na aba Mandato antes: é ele que decide quem ganha e quem sai.
          </div>
        )}

        {!cycle.templates.length ? (
          <EmptyState
            title="Nenhum conjunto para servir de modelo"
            description="Sincronize a conta ou crie uma campanha que leve ao WhatsApp."
          />
        ) : (
          <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="cycle-template">Conjunto modelo</Label>
              <select
                id="cycle-template"
                className={crmSelectClassName}
                value={form.templateAdSetMetaId}
                onChange={(event) => setForm({ ...form, templateAdSetMetaId: event.target.value })}
              >
                <option value="">Escolha o conjunto que já funciona</option>
                {cycle.templates.map((template) => (
                  <option key={template.metaId} value={template.metaId}>
                    {template.campaignName} › {template.name}
                    {template.destinationType ? ` (${template.destinationType})` : ""}
                  </option>
                ))}
              </select>
              <p className="text-muted-foreground text-xs">
                Os testes e a escala copiam dele o público, a região, a otimização e o destino (WhatsApp).
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cycle-test-budget">Verba diária de cada teste</Label>
              <Input
                id="cycle-test-budget"
                inputMode="decimal"
                value={form.testDailyBudget}
                onChange={(event) => setForm({ ...form, testDailyBudget: event.target.value })}
              />
              <p className="text-muted-foreground text-xs">Até 4 testes ao mesmo tempo, se couber no teto diário.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cycle-scale-budget">Verba diária inicial da escala</Label>
              <Input
                id="cycle-scale-budget"
                inputMode="decimal"
                value={form.scaleDailyBudget}
                onChange={(event) => setForm({ ...form, scaleDailyBudget: event.target.value })}
              />
              <p className="text-muted-foreground text-xs">Fica pausada até o primeiro vencedor.</p>
            </div>
            <div className="sm:col-span-2">
              <Button
                disabled={!can("ads.approve") || !valid || missingMandate || setup.isPending}
                onClick={() =>
                  setup.mutate({
                    templateAdSetMetaId: form.templateAdSetMetaId,
                    testDailyBudget: testBudget!,
                    scaleDailyBudget: scaleBudget!,
                  })
                }
              >
                {setup.isPending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}
                Montar estrutura na Meta
              </Button>
              {!can("ads.approve") && (
                <p className="text-muted-foreground mt-2 text-xs">Só quem aprova anúncios pode montar a estrutura.</p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  const state = cycle.setup;
  const active = cycle.items.filter((item) => item.stage !== "RETIRED");
  const retired = cycle.items.filter((item) => item.stage === "RETIRED");
  const week = cycle.hypotheses.length ? cycle.hypotheses[0].week : null;
  const weekHypotheses = cycle.hypotheses.filter((hypothesis) => hypothesis.week === week);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <Switch
              id="cycle-enabled"
              checked={state.enabled}
              disabled={!can("ads.approve") || toggle.isPending}
              onCheckedChange={(checked) => toggle.mutate(checked)}
            />
            <Label htmlFor="cycle-enabled" className="font-semibold">
              {state.enabled ? "Ciclo ligado" : "Ciclo desligado"}
            </Label>
          </div>
          <p className="text-muted-foreground text-sm">
            Roda todo dia às 10h.{" "}
            {state.lastRunAt ? `Última rodada: ${format(new Date(state.lastRunAt), "dd/MM HH:mm")}.` : "Ainda não rodou."}
          </p>
          {state.lastRunError ? (
            <p className="text-destructive text-sm">Erro: {state.lastRunError}</p>
          ) : (
            state.lastRunSummary && <p className="text-sm">{state.lastRunSummary}</p>
          )}
          {mandate?.paused && (
            <p className="text-sm text-amber-700 dark:text-amber-300">O piloto está parado: o ciclo não anda até retomar.</p>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor="cycle-test-budget-edit" className="text-xs">
              Verba por teste/dia
            </Label>
            <div className="flex gap-1">
              <Input
                id="cycle-test-budget-edit"
                className="w-24"
                inputMode="decimal"
                disabled={!can("ads.approve")}
                value={testBudgetDraft ?? String(state.testDailyBudget)}
                onChange={(event) => setTestBudgetDraft(event.target.value)}
              />
              {testBudgetDraft !== null && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!parseNumber(testBudgetDraft) || updateBudget.isPending}
                  onClick={() => updateBudget.mutate(parseNumber(testBudgetDraft)!)}
                >
                  Salvar
                </Button>
              )}
            </div>
          </div>
          {can("ads.manage") && (
            <Button variant="outline" disabled={run.isPending || !state.enabled} onClick={() => run.mutate()}>
              {run.isPending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              Rodar agora
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {BOARD_STAGES.map((stage) => {
          const items = active.filter((item) => item.stage === stage);
          return (
            <div key={stage} className="flex flex-col gap-2 rounded-lg border p-3">
              <div>
                <span className={cn("rounded px-2 py-0.5 text-xs font-medium", cycleStageInfo[stage].className)}>
                  {cycleStageInfo[stage].label} ({items.length})
                </span>
                <p className="text-muted-foreground mt-1 text-xs">{cycleStageInfo[stage].description}</p>
              </div>
              {!items.length && <p className="text-muted-foreground text-xs">Nada aqui.</p>}
              {items.map((item) => (
                <CycleCard key={item.id} item={item} currency={currency} />
              ))}
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-semibold">
              <FlaskConical className="size-4" /> Testes da semana{week ? ` (${format(new Date(`${week}T12:00:00`), "dd/MM")})` : ""}
            </h3>
            <p className="text-muted-foreground text-sm">
              Uma variável por teste, vinda do placar de traços, das objeções das conversas, do diário e do maestro. {cycle.untested}{" "}
              criativo(s) aprovado(s) ainda sem teste.
            </p>
          </div>
          {can("ads.manage") && (
            <Button variant="outline" disabled={hypotheses.isPending || !cycle.untested} onClick={() => hypotheses.mutate()}>
              {hypotheses.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              Refazer a lista com a IA
            </Button>
          )}
        </div>
        {!weekHypotheses.length ? (
          <p className="text-muted-foreground mt-3 text-sm">
            {cycle.untested
              ? "Sem lista ainda: a IA monta toda segunda. Até lá, os testes seguem a ordem de aprovação do banco."
              : "Aprove criativos no banco para que entrem em teste."}
          </p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {weekHypotheses.map((hypothesis) => (
              <li key={hypothesis.id} className="flex flex-wrap items-start gap-2 rounded-md border p-2 text-sm">
                <span className="text-muted-foreground w-5 shrink-0">{hypothesis.priority}.</span>
                <div className="min-w-0 flex-1">
                  <p>
                    <strong>{hypothesisVariableLabel[hypothesis.variable]}:</strong> {hypothesis.statement}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Criativo "{hypothesis.bankItemAngle}" · de {hypothesisSourceLabel[hypothesis.source]}
                    {hypothesis.result ? ` · ${hypothesis.result}` : ""}
                  </p>
                </div>
                <span className={cn("rounded px-2 py-0.5 text-xs", hypothesisStatusInfo[hypothesis.status].className)}>
                  {hypothesisStatusInfo[hypothesis.status].label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <AdsAgencyRules account={account} />

      <AdsCampaignTests account={account} />

      {!!retired.length && (
        <div className="rounded-lg border p-4">
          <button type="button" className="text-sm font-semibold" onClick={() => setShowRetired(!showRetired)}>
            {showRetired ? "▾" : "▸"} Fora do ciclo ({retired.length})
          </button>
          {showRetired && (
            <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {retired.map((item) => (
                <CycleCard key={item.id} item={item} currency={currency} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const CycleCard: FC<{ item: AdCycleItem; currency: string }> = ({ item, currency }) => {
  const metrics = item.metrics;
  return (
    <div className="flex flex-col gap-2 rounded-md border p-2">
      <div className="flex gap-2">
        {item.previewUrl ? (
          <img src={item.previewUrl} alt="" className="size-12 shrink-0 rounded object-cover" />
        ) : (
          <div className="bg-muted size-12 shrink-0 rounded" />
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" title={item.label}>
            {item.label}
          </p>
          <p className="text-muted-foreground text-xs">
            Desde {format(new Date(item.launchedAt), "dd/MM")}
            {item.outcome ? ` · ${cycleOutcomeLabel[item.outcome]}` : ""}
          </p>
        </div>
      </div>
      {metrics && (
        <p className="text-xs">
          {formatMoney(metrics.spend, currency)} · {metrics.conversations} conversa(s) · {metrics.qualified} qualificado(s) ·{" "}
          {metrics.sales} venda(s)
          {metrics.sales > 0 && ` · ${formatMoney(metrics.spend / metrics.sales, currency)}/venda`}
        </p>
      )}
      {item.reason && <p className="text-muted-foreground text-xs">{item.reason}</p>}
    </div>
  );
};
