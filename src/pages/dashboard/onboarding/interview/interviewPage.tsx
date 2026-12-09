import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useInterview } from "@/hooks/use-interview";
import { useOnboarding } from "@/hooks/use-onboarding";
import { ArrowLeft, Pencil } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { InterviewForm } from "./interviewForm";
import { InterviewReview } from "./interviewReview";

/**
 * Entrevista do Começar: até 8 perguntas e o "Montar tudo". Depois de montar, a tela vira a revisão (cada parte com
 * aceitar, ajustar ou refazer) e o passo de ligar o atendimento no número.
 */
export const InterviewPage: FC = () => {
  const baseUrl = useBaseUrl();
  const query = useInterview();
  const { canSetup } = useOnboarding({ enabled: false });
  const [isEditing, setIsEditing] = useState(false);
  const interview = query.data;

  if (query.isLoading) return <LoadingState className="py-16" />;
  if (query.isError || !interview)
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <ErrorState message="Não foi possível carregar as perguntas." onRetry={() => query.refetch()} isRetrying={query.isFetching} />
      </div>
    );

  // Ainda não montou (ou nunca rodou): as perguntas; depois, a revisão
  const hasBuilt = !!interview.completedAt && interview.build.status !== "IDLE";
  const showForm = canSetup && (isEditing || !hasBuilt);

  return (
    <div className="mx-auto size-full max-w-3xl overflow-auto px-4 py-6">
      <div className="space-y-5">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to={`${baseUrl}/comecar`}>
            <ArrowLeft className="h-4 w-4" />
            Começar
          </Link>
        </Button>
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Sobre o seu negócio</h1>
            <p className="text-muted-foreground text-sm">
              {showForm
                ? "Responda o que souber. Com isso a IA monta a marca, a oferta, o funil e o atendimento; você revisa tudo depois."
                : "Veja o que foi montado. Aceite, ajuste na tela de cada parte ou peça para refazer."}
            </p>
          </div>
          {!showForm && canSetup && !interview.build.running && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              <Pencil className="h-4 w-4" />
              Editar respostas
            </Button>
          )}
        </header>

        {!interview.modules.ai && (
          <p className="rounded-lg border bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
            A inteligência artificial não está no seu plano ou a cota do mês acabou. Vamos montar o que dá sem ela (horário, funil pelo
            modelo pronto e motivos de perda); o resto você completa depois.
          </p>
        )}

        {showForm ? (
          <InterviewForm
            interview={interview}
            onBuilt={() => setIsEditing(false)}
            onCancel={hasBuilt ? () => setIsEditing(false) : undefined}
          />
        ) : (
          <InterviewReview interview={interview} canSetup={canSetup} />
        )}
      </div>
    </div>
  );
};
