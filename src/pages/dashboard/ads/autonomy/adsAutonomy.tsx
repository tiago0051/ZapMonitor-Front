import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CirclePause, CirclePlay, Loader2, OctagonX, Sparkles } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ChangeCard } from "../adsChanges";
import { formatMoney } from "../adsUtils";
import { crmSelectClassName } from "@/pages/dashboard/crm/crmUtils";
import { autonomyEventLabel, autonomyLevelInfo, mandateFieldLabel, MONEY_FIELDS, parseNumber } from "./autonomyUtils";

type FormState = Record<keyof AdMandateValues, string> & {
  level: AdAutonomyLevel;
  actions: Partial<Record<AdAutonomyAction, AdAutonomyActionMode>>;
};

const toForm = (mandate: AdMandate): FormState => ({
  level: mandate.level,
  actions: Object.fromEntries(mandate.actions.map((item) => [item.action, item.mode])),
  targetCostPerSale: mandate.targetCostPerSale?.toString() ?? "",
  maxCostPerSale: mandate.maxCostPerSale?.toString() ?? "",
  monthlyBudgetCap: mandate.monthlyBudgetCap?.toString() ?? "",
  dailyBudgetCap: mandate.dailyBudgetCap?.toString() ?? "",
  maxDailyChangePercent: mandate.maxDailyChangePercent.toString(),
  maxChangesPerDay: mandate.maxChangesPerDay.toString(),
});

const withValues = (form: FormState, values: AdMandateValues): FormState => ({
  ...form,
  targetCostPerSale: values.targetCostPerSale?.toString() ?? "",
  maxCostPerSale: values.maxCostPerSale?.toString() ?? "",
  monthlyBudgetCap: values.monthlyBudgetCap?.toString() ?? "",
  dailyBudgetCap: values.dailyBudgetCap?.toString() ?? "",
  maxDailyChangePercent: values.maxDailyChangePercent.toString(),
  maxChangesPerDay: values.maxChangesPerDay.toString(),
});

const valueLabel = (field: keyof AdMandateValues, value: number | null, currency: string) =>
  value === null ? "sem teto" : MONEY_FIELDS.includes(field) ? formatMoney(value, currency) : String(value);

/**
 * Mandato do piloto autônomo da conta: nível, metas, tetos e o que a IA pode fazer sozinha. A IA sugere os valores pelo
 * nicho, pelo histórico e pelo CRM e explica cada um; nada vale até o dono salvar.
 */
export const AdsAutonomy: FC<{ account: AdAccount }> = ({ account }) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const params = { clientId: client.id, accountId: account.id };
  const mandateKey = ["adAutonomy", "mandate", client.id, account.id];
  const mandateQuery = useQuery({ queryKey: mandateKey, queryFn: () => adAutonomyService.findMandate({ params }) });
  const diaryQuery = useQuery({
    queryKey: ["adAutonomy", "diary", client.id, account.id],
    queryFn: () => adAutonomyService.findDiary({ params }),
  });
  // Rascunho do formulário; até mexer, vale o mandato salvo
  const [draft, setForm] = useState<FormState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [newSuggestion, setSuggestion] = useState<AdMandateSuggestion | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const [confirmPauseAll, setConfirmPauseAll] = useState(false);
  const mandate = mandateQuery.data;
  const form = draft ?? (mandate ? toForm(mandate) : null);
  const suggestion = newSuggestion ?? mandate?.suggestion ?? null;

  const onMandate = (message: string) => (data: AdMandate) => {
    queryClient.setQueryData(mandateKey, data);
    queryClient.invalidateQueries({ queryKey: ["adAutonomy", "diary", client.id, account.id] });
    setForm(toForm(data));
    toast.success(message);
  };
  const save = useMutation({
    mutationFn: (acceptTerms: boolean) => {
      const values = form!;
      return adAutonomyService.saveMandate({
        params,
        body: {
          level: values.level,
          actions: values.actions,
          targetCostPerSale: parseNumber(values.targetCostPerSale),
          maxCostPerSale: parseNumber(values.maxCostPerSale),
          monthlyBudgetCap: parseNumber(values.monthlyBudgetCap),
          dailyBudgetCap: parseNumber(values.dailyBudgetCap),
          maxDailyChangePercent: parseNumber(values.maxDailyChangePercent) ?? 20,
          maxChangesPerDay: parseNumber(values.maxChangesPerDay) ?? 10,
          acceptTerms,
        },
      });
    },
    onError: requestErrorHandling,
    onSuccess: (data) => {
      setTermsOpen(false);
      onMandate("Mandato salvo")(data);
    },
  });
  const suggest = useMutation({
    mutationFn: () =>
      adAutonomyService.suggest({
        params,
        body: Object.fromEntries(
          Object.entries(answers)
            .map(([key, value]) => [key, parseNumber(value)])
            .filter(([, value]) => value !== null),
        ),
      }),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      setSuggestion(data);
      queryClient.invalidateQueries({ queryKey: ["adAutonomy", "diary", client.id, account.id] });
    },
  });
  const pause = useMutation({
    mutationFn: () => adAutonomyService.pause({ params }),
    onError: requestErrorHandling,
    onSuccess: onMandate("Piloto parado nesta conta"),
  });
  const resume = useMutation({
    mutationFn: () => adAutonomyService.resume({ params }),
    onError: requestErrorHandling,
    onSuccess: onMandate("Piloto retomado"),
  });
  const pauseAll = useMutation({
    mutationFn: () => adAutonomyService.pauseAll({ params: { clientId: client.id } }),
    onError: requestErrorHandling,
    onSuccess: ({ accounts }) => {
      setConfirmPauseAll(false);
      queryClient.invalidateQueries({ queryKey: ["adAutonomy"] });
      queryClient.invalidateQueries({ queryKey: ["tenantAutonomy", client.id] });
      toast.success(`Piloto parado em ${accounts} conta(s)`);
    },
  });
  const acceptReview = useMutation({
    mutationFn: () => adAutonomyService.acceptReview({ params }),
    onError: requestErrorHandling,
    onSuccess: onMandate("Ajuste do mês aplicado ao mandato"),
  });
  const dismissReview = useMutation({
    mutationFn: () => adAutonomyService.dismissReview({ params }),
    onError: requestErrorHandling,
    onSuccess: onMandate("Revisão dispensada"),
  });

  if (account.platform !== "META") return <p className="text-muted-foreground text-sm">O piloto autônomo funciona nas contas da Meta.</p>;
  if (mandateQuery.isLoading) return <LoadingState />;
  if (mandateQuery.isError || !mandate || !form)
    return <ErrorState message="Não foi possível carregar o mandato." onRetry={() => mandateQuery.refetch()} />;

  const editable = can("ads.approve");
  const currency = account.currency;
  const needsTerms = !mandate.tenantManaged && form.level !== "ASSISTED" && !mandate.termsAccepted;
  const submit = () => (needsTerms ? (setTermsChecked(false), setTermsOpen(true)) : save.mutate(false));
  const setField = (field: keyof AdMandateValues, value: string) => setForm({ ...form, [field]: value });
  const explanations = new Map((suggestion?.explanations ?? []).map((item) => [item.field, item.why]));

  return (
    <div className="max-w-4xl space-y-6">
      {/* Situação e botões de parada */}
      <section
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-lg border p-3",
          mandate.paused && "border-destructive/50 bg-destructive/5",
        )}
      >
        <div className="mr-auto min-w-0">
          <p className="font-semibold">
            {mandate.paused ? "Piloto parado" : `Nível ${autonomyLevelInfo[mandate.level].label}`}
            {!mandate.exists && " (mandato ainda não definido)"}
          </p>
          <p className="text-muted-foreground text-sm">
            {mandate.paused
              ? `${mandate.pausedAutomatically ? "Parada automática" : "Parado"}${mandate.pausedAt ? ` em ${format(new Date(mandate.pausedAt), "dd/MM HH:mm")}` : ""}${mandate.pausedReason ? `: ${mandate.pausedReason}` : ""}. Nada é aplicado sem aprovação.`
              : autonomyLevelInfo[mandate.level].description}
          </p>
        </div>
        {editable &&
          (mandate.paused ? (
            <Button size="sm" disabled={resume.isPending} onClick={() => resume.mutate()}>
              <CirclePlay className="h-4 w-4" /> Retomar
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled={pause.isPending} onClick={() => pause.mutate()}>
              <CirclePause className="h-4 w-4" /> Parar nesta conta
            </Button>
          ))}
        {editable &&
          (confirmPauseAll ? (
            <span className="flex items-center gap-2">
              <span className="text-xs">
                Parar o piloto em todas as contas{mandate.tenantManaged && " e desligar o mandato da empresa"}?
              </span>
              <Button size="sm" variant="destructive" disabled={pauseAll.isPending} onClick={() => pauseAll.mutate()}>
                Parar tudo
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmPauseAll(false)}>
                Cancelar
              </Button>
            </span>
          ) : (
            <Button size="sm" variant="destructive" onClick={() => setConfirmPauseAll(true)}>
              <OctagonX className="h-4 w-4" /> Parar tudo
            </Button>
          ))}
      </section>

      {/* Revisão mensal proposta pela IA */}
      {mandate.review && (
        <section className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
          <div>
            <p className="font-semibold">Revisão do mandato ({mandate.review.month})</p>
            <p className="text-sm">{mandate.review.summary}</p>
            <p className="text-muted-foreground text-xs">
              No mês: gasto {formatMoney(mandate.review.result.spend, currency)}, {mandate.review.result.sales} venda(s), custo por venda{" "}
              {formatMoney(mandate.review.result.costPerSale, currency)}.
            </p>
          </div>
          <ul className="space-y-1 text-sm">
            {(Object.keys(mandateFieldLabel) as (keyof AdMandateValues)[])
              .filter((field) => mandate.review!.values[field] !== mandate[field])
              .map((field) => (
                <li key={field}>
                  <span className="font-medium">{mandateFieldLabel[field]}:</span> {valueLabel(field, mandate[field], currency)} →{" "}
                  {valueLabel(field, mandate.review!.values[field], currency)}
                  {mandate.review!.explanations.find((item) => item.field === field) && (
                    <span className="text-muted-foreground">
                      {" "}
                      — {mandate.review!.explanations.find((item) => item.field === field)!.why}
                    </span>
                  )}
                </li>
              ))}
          </ul>
          {editable && (
            <div className="flex gap-2">
              <Button size="sm" disabled={acceptReview.isPending} onClick={() => acceptReview.mutate()}>
                Aceitar ajuste
              </Button>
              <Button size="sm" variant="outline" disabled={dismissReview.isPending} onClick={() => dismissReview.mutate()}>
                Manter como está
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Sugestão da IA */}
      <section className="space-y-3 rounded-lg border p-3">
        <div className="flex flex-wrap items-start gap-3">
          <div className="mr-auto min-w-0">
            <h2 className="font-semibold">Sugestão da IA</h2>
            <p className="text-muted-foreground text-sm">
              A IA olha o nicho da empresa, o histórico desta conta e o CRM, e sugere metas e tetos explicando cada valor. Nada é salvo até
              você salvar.
            </p>
          </div>
          {can("ads.manage") && (
            <Button size="sm" variant="outline" disabled={suggest.isPending} onClick={() => suggest.mutate()}>
              {suggest.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {suggestion ? "Sugerir de novo" : "Pedir sugestão"}
            </Button>
          )}
        </div>
        {suggestion && suggestion.questions.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {suggestion.questions.map((question) => (
              <div key={question.key} className="grid gap-1">
                <Label htmlFor={`answer-${question.key}`} className="text-xs">
                  {question.question}
                </Label>
                <Input
                  id={`answer-${question.key}`}
                  inputMode="decimal"
                  value={answers[question.key] ?? ""}
                  onChange={(event) => setAnswers({ ...answers, [question.key]: event.target.value })}
                />
                <span className="text-muted-foreground text-[11px]">{question.help}</span>
              </div>
            ))}
          </div>
        )}
        {suggestion && (
          <div className="space-y-2 text-sm">
            <p>{suggestion.summary}</p>
            {!suggestion.hasOwnHistory && (
              <p className="text-muted-foreground text-xs">
                Sem vendas suficientes nesta conta: a IA usou a faixa do nicho e ficou conservadora.
              </p>
            )}
            {suggestion.sources.length > 0 && <p className="text-muted-foreground text-xs">Fontes: {suggestion.sources.join(" · ")}</p>}
            {editable && (
              <Button size="sm" variant="secondary" onClick={() => setForm(withValues(form, suggestion.values))}>
                Usar estes valores no formulário
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Formulário do mandato */}
      <section className="space-y-4 rounded-lg border p-3">
        <h2 className="font-semibold">Mandato</h2>
        {mandate.tenantManaged && (
          <p className="bg-muted/40 rounded-md border p-2 text-sm">
            O mandato autônomo da empresa está ligado: nível e ações valem para todas as contas. Aqui você define as metas e os tetos desta
            conta.{" "}
            <Link className="text-primary underline" to={`/dashboard/client/${client.id}/configuration?tab=autonomy`}>
              Ver mandato da empresa
            </Link>
          </p>
        )}
        <div role="radiogroup" aria-label="Nível de autonomia" className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(autonomyLevelInfo) as AdAutonomyLevel[]).map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={form.level === level}
              disabled={!editable || mandate.tenantManaged}
              onClick={() => setForm({ ...form, level })}
              className={cn(
                "rounded-md border p-2 text-left text-sm transition-colors",
                form.level === level ? "border-primary bg-primary/5" : "hover:bg-muted",
              )}
            >
              <span className="font-medium">{autonomyLevelInfo[level].label}</span>
              <span className="text-muted-foreground block text-xs">{autonomyLevelInfo[level].description}</span>
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(mandateFieldLabel) as (keyof AdMandateValues)[]).map((field) => (
            <div key={field} className="grid gap-1">
              <Label htmlFor={`mandate-${field}`} className="text-xs">
                {mandateFieldLabel[field]}
                {MONEY_FIELDS.includes(field) && ` (${currency})`}
              </Label>
              <Input
                id={`mandate-${field}`}
                inputMode="decimal"
                disabled={!editable}
                value={form[field]}
                placeholder={MONEY_FIELDS.includes(field) ? "sem teto" : undefined}
                onChange={(event) => setField(field, event.target.value)}
              />
              {explanations.get(field) && <span className="text-muted-foreground text-[11px]">IA: {explanations.get(field)}</span>}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">O que a IA pode fazer sozinha</p>
          {mandate.actions.map((item) => (
            <div key={item.action} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="min-w-0 flex-1">
                {item.label}
                <span className="text-muted-foreground block text-xs">
                  Degrau {item.step} ·{" "}
                  {item.unlocked ? (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      liberada{item.unlockedAt ? ` em ${format(new Date(item.unlockedAt), "dd/MM")}` : ""}
                    </span>
                  ) : (
                    <span>{item.unlockDetail}</span>
                  )}
                </span>
              </span>
              <select
                aria-label={item.label}
                disabled={!editable || mandate.tenantManaged || form.level === "ASSISTED"}
                value={form.level === "ASSISTED" ? "APPROVAL" : (form.actions[item.action] ?? item.mode)}
                onChange={(event) =>
                  setForm({ ...form, actions: { ...form.actions, [item.action]: event.target.value as AdAutonomyActionMode } })
                }
                className={cn(crmSelectClassName, "w-44")}
              >
                <option value="APPROVAL">Pedir aprovação</option>
                <option value="AUTO">Fazer sozinha</option>
              </select>
            </div>
          ))}
          {form.level === "ASSISTED" ? (
            <p className="text-muted-foreground text-xs">No Assistido, tudo pede aprovação.</p>
          ) : (
            <p className="text-muted-foreground text-xs">
              "Fazer sozinha" só vale para a ação já liberada pelo placar do modo sombra; até lá ela pede aprovação.
            </p>
          )}
        </div>

        {mandate.termsAccepted && mandate.acceptedAt && (
          <p className="text-muted-foreground text-xs">
            Termo aceito em {format(new Date(mandate.acceptedAt), "dd/MM/yyyy")}
            {mandate.acceptedByName && ` por ${mandate.acceptedByName}`}.
          </p>
        )}
        {editable && (
          <Button disabled={save.isPending} onClick={submit}>
            Salvar mandato
          </Button>
        )}
      </section>

      {/* Diário */}
      <section className="space-y-3">
        <h2 className="font-semibold">Diário do piloto</h2>
        {diaryQuery.isLoading && <LoadingState />}
        {(() => {
          const summary = diaryQuery.data?.events.find((event) => event.kind === "DAILY_SUMMARY");
          if (!summary) return null;
          return (
            <div className="bg-muted/40 rounded-lg border p-3 text-sm">
              <p className="font-medium">Resumo do dia · {format(new Date(summary.createdAt), "dd/MM HH:mm")}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {summary.message.split("\n").map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          );
        })()}
        {diaryQuery.data && diaryQuery.data.changes.length === 0 && diaryQuery.data.events.length === 0 && (
          <p className="text-muted-foreground text-sm">Nada aconteceu ainda nos últimos 60 dias.</p>
        )}
        {diaryQuery.data && diaryQuery.data.changes.length > 0 && (
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">Mudanças que a IA aplicou sozinha (dá para desfazer):</p>
            {diaryQuery.data.changes.map((change) => (
              <ChangeCard key={change.id} change={change} currency={currency} />
            ))}
          </div>
        )}
        {diaryQuery.data && diaryQuery.data.events.length > 0 && (
          <ol className="space-y-1 text-sm">
            {diaryQuery.data.events.map((event) => (
              <li key={event.id} className="flex gap-2">
                <span className="text-muted-foreground w-24 shrink-0 text-xs tabular-nums">
                  {format(new Date(event.createdAt), "dd/MM HH:mm")}
                </span>
                <span className="min-w-0">
                  <span className="font-medium">{autonomyEventLabel[event.kind] ?? event.kind}:</span> {event.message}
                  {event.userName && <span className="text-muted-foreground"> · {event.userName}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Termo de autonomia</DialogTitle>
            <DialogDescription>Para a IA agir sozinha nesta conta, leia e aceite.</DialogDescription>
          </DialogHeader>
          <p className="text-sm whitespace-pre-line">{mandate.termsText}</p>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={termsChecked} onCheckedChange={(checked) => setTermsChecked(checked === true)} />
            Li e aceito
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTermsOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={!termsChecked || save.isPending} onClick={() => save.mutate(true)}>
              Aceitar e salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
