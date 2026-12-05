import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { stageOwnerLabel } from "@/pages/dashboard/crm/crmUtils";
import { funnelMoldService } from "@/services/api/funnelMoldService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Lightbulb, Loader2, RefreshCw, Stethoscope, X } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";

type SheetFunnelReviewProps = { clientId: string; pipeline: Pipeline };

const percent = (value: number | null) => (value === null ? "—" : `${Math.round(value * 100)}%`);

/** Revisão do funil com os dados: conversão por etapa, gargalo, IA x equipe, motivos de perda e sugestões aplicáveis (d-05). */
export const SheetFunnelReview: FC<SheetFunnelReviewProps> = ({ clientId, pipeline }) => {
  const { can } = useClientContext();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const canManage = can("crm.manage");
  const queryKey = ["crm", "funnelReviews", clientId, pipeline.id];

  const reviewsQuery = useQuery({
    queryKey,
    queryFn: () => funnelMoldService.findReviews({ params: { clientId, pipelineId: pipeline.id } }),
    enabled: isOpen,
  });

  const setLatest = (review: PipelineReview) =>
    queryClient.setQueryData<PipelineReview[]>(queryKey, (current) => [review, ...(current ?? []).filter((item) => item.id !== review.id)]);

  const runReview = useMutation({
    mutationFn: () => funnelMoldService.review({ params: { clientId, pipelineId: pipeline.id } }),
    onError: requestErrorHandling,
    onSuccess: setLatest,
  });
  const apply = useMutation({
    mutationFn: (params: { reviewId: string; suggestionId: string }) =>
      funnelMoldService.applySuggestion({ params: { clientId, ...params } }),
    onError: requestErrorHandling,
    onSuccess: (review) => {
      setLatest(review);
      queryClient.invalidateQueries({ queryKey: ["crm", "pipelines", clientId] });
      toast.success("Sugestão aplicada no funil");
    },
  });
  const dismiss = useMutation({
    mutationFn: (params: { reviewId: string; suggestionId: string }) =>
      funnelMoldService.dismissSuggestion({ params: { clientId, ...params } }),
    onError: requestErrorHandling,
    onSuccess: setLatest,
  });

  const review = reviewsQuery.data?.[0] ?? null;
  const metrics = review?.metrics;
  const openSuggestions = review?.suggestions.filter((suggestion) => suggestion.status === "OPEN") ?? [];
  const doneSuggestions = review?.suggestions.filter((suggestion) => suggestion.status !== "OPEN") ?? [];
  const busySuggestion = apply.isPending || dismiss.isPending;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Stethoscope className="h-4 w-4" />
          Revisar
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Revisão do funil {pipeline.name}</SheetTitle>
          <SheetDescription>
            Como os negócios passaram pelas etapas nos últimos 90 dias. As sugestões só mudam o funil quando você aplica.
          </SheetDescription>
        </SheetHeader>

        <div className="grid gap-4 px-4 pb-6">
          {canManage && (
            <Button className="justify-self-start" disabled={runReview.isPending} onClick={() => runReview.mutate()}>
              {runReview.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {runReview.isPending ? "Revisando..." : review ? "Revisar de novo" : "Revisar agora"}
            </Button>
          )}

          {reviewsQuery.isLoading && <LoadingState />}
          {reviewsQuery.isError && <ErrorState message="Não foi possível carregar a revisão" onRetry={() => reviewsQuery.refetch()} />}
          {reviewsQuery.isSuccess && !review && (
            <EmptyState
              title="Nenhuma revisão ainda"
              description={
                canManage
                  ? "Revise para ver onde os negócios param e o que ajustar."
                  : "Peça a quem gerencia o CRM para revisar este funil."
              }
            />
          )}

          {review && metrics && (
            <>
              <p className="text-muted-foreground text-xs">Revisado em {new Date(review.createdAt).toLocaleString("pt-BR")}</p>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ["Criados", metrics.created],
                    ["Ganhos", metrics.won],
                    ["Perdidos", metrics.lost],
                    ["Taxa de ganho", percent(metrics.winRate)],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="rounded-lg border p-2">
                    <p className="text-muted-foreground text-xs">{label}</p>
                    <p className="text-lg font-semibold">{value}</p>
                  </div>
                ))}
              </div>

              {metrics.segment && (
                <p className="text-muted-foreground text-xs">
                  Empresas do mesmo segmento ({metrics.segment.clients}) ganham em média {percent(metrics.segment.medianWinRate)} dos
                  negócios.
                </p>
              )}

              {review.summary && <p className="bg-muted/40 rounded-lg p-3 text-sm">{review.summary}</p>}

              <div className="grid gap-1">
                <p className="text-sm font-medium">Etapas</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-muted-foreground text-left">
                      <tr>
                        <th className="py-1 pr-2 font-normal">Etapa</th>
                        <th className="py-1 pr-2 font-normal">Entraram</th>
                        <th className="py-1 pr-2 font-normal">Avançaram</th>
                        <th className="py-1 pr-2 font-normal">Perdidos</th>
                        <th className="py-1 pr-2 font-normal">Parados</th>
                        <th className="py-1 font-normal">Dias</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.stages
                        .filter((stage) => stage.type === "OPEN")
                        .map((stage) => (
                          <tr
                            key={stage.stageId}
                            className={`border-t ${stage.stageId === metrics.bottleneckStageId ? "bg-destructive/5" : ""}`}
                          >
                            <td className="py-1.5 pr-2">
                              <span className="font-medium">{stage.name}</span>
                              <span className="text-muted-foreground block">{stageOwnerLabel[stage.owner]}</span>
                              {stage.stageId === metrics.bottleneckStageId && (
                                <Badge variant="destructive" className="mt-0.5">
                                  Gargalo
                                </Badge>
                              )}
                            </td>
                            <td className="py-1.5 pr-2">{stage.entered}</td>
                            <td className="py-1.5 pr-2">
                              {stage.advanced} <span className="text-muted-foreground">({percent(stage.conversion)})</span>
                            </td>
                            <td className="py-1.5 pr-2">{stage.lost}</td>
                            <td className="py-1.5 pr-2">
                              {stage.stuck}/{stage.open}
                            </td>
                            <td className="py-1.5">{stage.avgDays ?? "—"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {metrics.ai && (
                <div className="grid gap-1 rounded-lg border p-3 text-xs">
                  <p className="text-sm font-medium">IA x equipe</p>
                  <p>
                    A IA passou {metrics.ai.handedOff} negócios para a equipe ({percent(metrics.ai.handoffRate)} dos criados) e perdeu{" "}
                    {metrics.ai.lostInAiStages} nas etapas dela.
                  </p>
                  <p>
                    Dos passados, a equipe ganhou {metrics.ai.wonAfterHandoff} ({percent(metrics.ai.handoffWinRate)}) e perdeu{" "}
                    {metrics.ai.lostInTeamStages} nas etapas dela.
                  </p>
                </div>
              )}

              {metrics.topLostReasons.length > 0 && (
                <div className="grid gap-1">
                  <p className="text-sm font-medium">Principais motivos de perda</p>
                  <ul className="text-xs">
                    {metrics.topLostReasons.map((item) => (
                      <li key={`${item.reason}-${item.stageName}`} className="flex justify-between border-t py-1">
                        <span>
                          {item.reason}
                          {item.stageName && <span className="text-muted-foreground"> · mais em {item.stageName}</span>}
                        </span>
                        <span>{item.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-2">
                <p className="text-sm font-medium">Sugestões</p>
                {openSuggestions.length === 0 && <p className="text-muted-foreground text-xs">Nenhuma sugestão em aberto.</p>}
                {openSuggestions.map((suggestion) => (
                  <div key={suggestion.id} className="grid gap-2 rounded-lg border p-3">
                    <p className="flex items-start gap-2 text-sm font-medium">
                      <Lightbulb className="text-primary mt-0.5 h-4 w-4 shrink-0" />
                      {suggestion.title}
                    </p>
                    <p className="text-muted-foreground text-xs">{suggestion.reason}</p>
                    {canManage && (
                      <div className="flex gap-2">
                        {suggestion.kind !== "ADVICE" && (
                          <Button
                            size="sm"
                            disabled={busySuggestion}
                            onClick={() => apply.mutate({ reviewId: review.id, suggestionId: suggestion.id })}
                          >
                            <Check className="h-4 w-4" />
                            Aplicar
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busySuggestion}
                          onClick={() => dismiss.mutate({ reviewId: review.id, suggestionId: suggestion.id })}
                        >
                          <X className="h-4 w-4" />
                          {suggestion.kind === "ADVICE" ? "Entendi" : "Descartar"}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
                {doneSuggestions.length > 0 && (
                  <ul className="text-muted-foreground text-xs">
                    {doneSuggestions.map((suggestion) => (
                      <li key={suggestion.id}>
                        {suggestion.status === "APPLIED" ? "Aplicada" : "Descartada"}: {suggestion.title}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
