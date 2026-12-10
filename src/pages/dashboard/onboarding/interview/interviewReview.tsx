import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useInterviewMutation } from "@/hooks/use-interview";
import { cn } from "@/lib/utils";
import { interviewService } from "@/services/api/interviewService";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Circle, Loader2, MinusCircle, RotateCcw } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import { PART_CONTENT, SKIP_REASON_LABEL, STATUS_LABEL } from "./interviewContent";
import { SalesFlowLive } from "./salesFlowLive";

const StatusIcon: FC<{ status: InterviewPartStatus }> = ({ status }) => {
  if (status === "DONE") return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />;
  if (status === "FAILED") return <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden />;
  if (status === "SKIPPED") return <MinusCircle className="text-muted-foreground h-5 w-5 shrink-0" aria-hidden />;
  if (status === "RUNNING") return <Loader2 className="text-primary h-5 w-5 shrink-0 animate-spin" aria-hidden />;
  return <Circle className="text-muted-foreground h-5 w-5 shrink-0" aria-hidden />;
};

// Pular por falta de resposta, plano ou dependência não tem o que refazer sozinho
const canRedo = (result: InterviewPartResult) =>
  result.status === "DONE" || result.status === "FAILED" || (result.status === "SKIPPED" && result.skipReason === "AI");

type Props = { interview: ClientInterview; canSetup: boolean };

/** O que o "Montar tudo" fez, parte por parte: aceitar, ajustar na tela própria ou refazer. */
export const InterviewReview: FC<Props> = ({ interview, canSetup }) => {
  const { can } = useClientContext();
  const baseUrl = useBaseUrl();
  const { parts, running } = interview.build;
  const finished = parts.filter((part) => part.status !== "PENDING" && part.status !== "RUNNING").length;

  const build = useInterviewMutation((clientId, partsToRedo: InterviewPart[] | null) =>
    interviewService.build({ params: { clientId }, body: partsToRedo ? { parts: partsToRedo } : {} }),
  );
  const accept = useInterviewMutation((clientId, part: InterviewPart) => interviewService.acceptPart({ params: { clientId, part } }));
  const hasPending = parts.some((part) => part.status === "FAILED" || part.status === "PENDING");

  return (
    <div className="space-y-4">
      {running ? (
        <section className="bg-card rounded-xl border p-4 shadow-xs md:p-5" aria-live="polite">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Loader2 className="text-primary h-4 w-4 animate-spin" />
            Montando tudo para você ({finished} de {parts.length})
          </p>
          <p className="text-muted-foreground text-sm">Leva alguns minutos. Pode sair desta tela: a montagem continua.</p>
          <Progress value={(finished / parts.length) * 100} className="mt-3 h-1.5" aria-label={`${finished} de ${parts.length} partes`} />
        </section>
      ) : (
        hasPending &&
        canSetup && (
          <section className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
            <p className="min-w-0 flex-1 text-sm">Algumas partes não ficaram prontas. Você pode tentar de novo só o que faltou.</p>
            <Button size="sm" onClick={() => build.mutate(null)} disabled={build.isPending}>
              {build.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              Tentar o que faltou
            </Button>
          </section>
        )
      )}

      {!running && <SalesFlowLive interview={interview} />}

      <ul className="bg-card divide-y overflow-hidden rounded-xl border shadow-xs">
        {parts.map((result) => {
          const content = PART_CONTENT[result.part];
          const Icon = content.icon;
          const message = result.status === "SKIPPED" && result.skipReason ? SKIP_REASON_LABEL[result.skipReason] : result.message;
          return (
            <li key={result.part} className="flex gap-3 p-4">
              <StatusIcon status={result.status} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Icon className="text-muted-foreground h-4 w-4" aria-hidden />
                  <span className="text-sm font-medium">{content.title}</span>
                  <Badge variant={result.status === "FAILED" ? "destructive" : "secondary"}>{STATUS_LABEL[result.status]}</Badge>
                  {result.acceptedAt && (
                    <Badge variant="outline" className="text-emerald-700 dark:text-emerald-400">
                      Aceito
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-xs">{content.description}</p>
                {message && <p className={cn("text-sm", result.status === "FAILED" && "text-amber-700 dark:text-amber-400")}>{message}</p>}
                {!running && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {result.status === "DONE" && !result.acceptedAt && canSetup && (
                      <Button size="sm" onClick={() => accept.mutate(result.part)} disabled={accept.isPending}>
                        <Check className="h-4 w-4" />
                        Aceitar
                      </Button>
                    )}
                    {result.status === "DONE" && can(content.permission) && (
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`${baseUrl}/${content.target(result.refs)}`}>
                          {content.action}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    )}
                    {canRedo(result) && canSetup && (
                      <Button size="sm" variant="ghost" onClick={() => build.mutate([result.part])} disabled={build.isPending}>
                        <RotateCcw className="h-4 w-4" />
                        {result.status === "DONE" ? "Refazer" : "Tentar de novo"}
                      </Button>
                    )}
                  </div>
                )}
                {result.part === "FUNNEL" && result.status === "DONE" && !running && (
                  <p className="text-muted-foreground text-xs">Refazer cria um funil novo; o anterior continua na lista de funis.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
