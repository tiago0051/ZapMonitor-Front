import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { onboardingQueryKey } from "@/hooks/use-onboarding";
import { cn } from "@/lib/utils";
import { metaAdsService } from "@/services/api/metaAdsService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, ExternalLink, Loader2, Play, XCircle } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { FIRST_LEAD_CAUSE_CONTENT, FIRST_LEAD_STEP_LABEL } from "./onboardingContent";

const formatAt = (value: string) => format(new Date(value), "dd/MM 'às' HH:mm", { locale: ptBR });

/** Ligar a campanha pausada na hora, pela mesma rota do botão de pausar/ativar dos anúncios. */
const ActivateCampaignButton: FC<{ adAccountId: string; metaId: string; label: string }> = ({ adAccountId, metaId, label }) => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();
  const activate = useMutation({
    mutationFn: () =>
      metaAdsService.setStatus({
        params: { clientId: client.id, accountId: adAccountId },
        body: { level: "campaign", metaId, status: "ACTIVE" },
      }),
    onError: requestErrorHandling,
    onSuccess: (change) => {
      queryClient.invalidateQueries({ queryKey: onboardingQueryKey(client.id) });
      queryClient.invalidateQueries({ queryKey: ["metaAds"] });
      if (change.status === "APPLIED") toast.success("Campanha ligada");
      else toast.error(change.error ?? "A Meta não ligou a campanha", { description: "Veja na aba Mudanças dos anúncios." });
    },
  });

  return (
    <Button size="sm" onClick={() => activate.mutate()} disabled={activate.isPending}>
      {activate.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
      {label}
    </Button>
  );
};

const FixButton: FC<{ fix: FirstLeadFix; label: string }> = ({ fix, label }) => {
  const baseUrl = useBaseUrl();
  if (fix.kind === "ACTIVATE_CAMPAIGN") return <ActivateCampaignButton adAccountId={fix.adAccountId} metaId={fix.metaId} label={label} />;
  if (fix.kind === "EXTERNAL")
    return (
      <Button asChild size="sm" variant="outline">
        <a href={fix.url} target="_blank" rel="noreferrer">
          {label}
          <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </Button>
    );

  return (
    <Button asChild size="sm">
      <Link to={`${baseUrl}/${fix.target}`}>
        {label}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </Button>
  );
};

/**
 * Começo guiado (o5): do anúncio publicado ao primeiro negócio, passo a passo. Passadas 48 horas sem cliente, mostra o
 * que está segurando e o conserto em um toque.
 */
export const FirstLeadTimeline: FC<{ timeline: FirstLeadTimeline }> = ({ timeline }) => {
  const { can } = useClientContext();
  const diagnosis = timeline.diagnosis ?? [];

  return (
    <section aria-labelledby="first-lead-timeline" className="bg-card rounded-xl border p-4 shadow-xs md:p-5">
      <h2 id="first-lead-timeline" className="text-base font-semibold">
        Do anúncio ao primeiro cliente
      </h2>
      <ol className="mt-3 space-y-2.5">
        {timeline.steps.map((step) => (
          <li key={step.step} className="flex items-start gap-3">
            {step.status === "DONE" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            ) : step.status === "PROBLEM" ? (
              <XCircle className="text-destructive mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            ) : (
              <Circle className="text-muted-foreground mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            )}
            <div className="min-w-0 flex-1 text-sm">
              <p className={cn(step.status === "WAITING" && "text-muted-foreground")}>
                {FIRST_LEAD_STEP_LABEL[step.step]}
                <span className="sr-only">
                  {step.status === "DONE" ? " (feito)" : step.status === "PROBLEM" ? " (com problema)" : " (esperando)"}
                </span>
              </p>
              {(step.at || step.detail) && (
                <p className="text-muted-foreground text-xs">{[step.at && formatAt(step.at), step.detail].filter(Boolean).join(" · ")}</p>
              )}
            </div>
          </li>
        ))}
      </ol>

      {timeline.diagnosis === null && !timeline.steps.some((step) => step.step === "DEAL" && step.status === "DONE") && (
        <p className="text-muted-foreground mt-3 text-xs">
          A Meta leva de 24 a 48 horas para revisar e começar a mostrar o anúncio. Se até {formatAt(timeline.diagnosisAt)} nenhum cliente
          chegar, a gente mostra aqui o que está segurando.
        </p>
      )}

      {diagnosis.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden />
            Já passou de 48 horas sem cliente. O que conferir:
          </p>
          <ul className="space-y-2">
            {diagnosis.map((item, index) => {
              const content = FIRST_LEAD_CAUSE_CONTENT[item.cause];
              return (
                <li key={`${item.cause}-${index}`} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-sm font-medium">{content.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {content.description}
                      {item.detail && item.cause === "AD_DISAPPROVED" && <> Motivo da Meta: {item.detail}</>}
                      {item.detail && item.cause === "WHATSAPP_PAYMENT" && <> {item.detail}</>}
                      {item.detail && ["NUMBER_OFF", "NUMBER_WITHOUT_FLOW", "FLOW_STOPPED"].includes(item.cause) && (
                        <> Número: {item.detail}.</>
                      )}
                    </p>
                  </div>
                  {/* Sem a permissão, a pessoa vê o problema mas quem resolve é outra pessoa da empresa */}
                  {can(content.permission) && <FixButton fix={item.fix} label={content.action} />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
};
