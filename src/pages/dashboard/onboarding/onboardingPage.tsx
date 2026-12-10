import { ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useOnboarding, useOnboardingVisibility } from "@/hooks/use-onboarding";
import { cn } from "@/lib/utils";
import { ArrowRight, CheckCircle2, ChevronDown, Circle, Eye } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { FirstLeadTimeline } from "./firstLeadTimeline";
import { ITEM_CONTENT, STATION_CONTENT, stationPosition } from "./onboardingContent";
import { OnboardingMissionsSection } from "./onboardingMissions";

const STATUS_LABEL: Record<OnboardingStationStatus, string> = {
  DONE: "Feito",
  CURRENT: "Agora",
  LATER: "Depois",
  SKIPPED: "Fora do seu plano",
};

const ItemRow: FC<{ item: OnboardingItem }> = ({ item }) => {
  const { can } = useClientContext();
  const baseUrl = useBaseUrl();
  const content = ITEM_CONTENT[item.key];
  if (!content) return null;

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      {item.done ? (
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
      ) : (
        <Circle className="text-muted-foreground h-5 w-5 shrink-0" aria-hidden />
      )}
      <span className={cn("min-w-0 flex-1 text-sm", item.done && "text-muted-foreground")}>
        {content.label}
        {item.optional && !item.done && <span className="text-muted-foreground"> (opcional)</span>}
        <span className="sr-only">{item.done ? " (feito)" : " (falta)"}</span>
      </span>
      {/* Sem a permissão, a pessoa vê o que falta mas quem resolve é outra pessoa da empresa */}
      {!item.done && can(content.permission) && (
        <Button asChild size="sm" variant={item.optional ? "outline" : "default"} className="ml-8 sm:ml-0">
          <Link to={`${baseUrl}/${item.target}`}>
            {content.action}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      )}
    </li>
  );
};

const StationRow: FC<{ view: OnboardingStationView; position: number; isOpen: boolean; onToggle: () => void }> = ({
  view,
  position,
  isOpen,
  onToggle,
}) => {
  const content = STATION_CONTENT[view.station];
  const isCurrent = view.status === "CURRENT";
  const isSkipped = view.status === "SKIPPED";
  const missing = view.items.filter((item) => !item.done && !item.optional).length;

  return (
    <li className={cn(isCurrent && "bg-primary/5")}>
      <button
        type="button"
        onClick={onToggle}
        disabled={isSkipped}
        aria-expanded={isOpen}
        className="hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors disabled:cursor-default disabled:hover:bg-transparent md:px-5"
      >
        {view.status === "DONE" ? (
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden />
        ) : (
          <span
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
              isCurrent ? "bg-primary text-primary-foreground border-primary" : "text-muted-foreground",
            )}
            aria-hidden
          >
            {isSkipped ? "–" : position}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm font-medium", isSkipped && "text-muted-foreground")}>{content.title}</span>
          {!isOpen && !isSkipped && view.status !== "DONE" && missing > 0 && (
            <span className="text-muted-foreground block text-xs">{missing === 1 ? "Falta 1 item" : `Faltam ${missing} itens`}</span>
          )}
        </span>
        <Badge variant={isCurrent ? "default" : "secondary"} className="shrink-0">
          {STATUS_LABEL[view.status]}
        </Badge>
        {!isSkipped && (
          <ChevronDown className={cn("text-muted-foreground h-4 w-4 shrink-0 transition-transform", isOpen && "rotate-180")} aria-hidden />
        )}
      </button>
      {isOpen && !isSkipped && (
        <div className="px-4 pb-3 pl-13 md:px-5 md:pl-14">
          <p className="text-muted-foreground text-sm">{content.description}</p>
          <ul className="divide-y">
            {view.items.map((item) => (
              <ItemRow key={item.key} item={item} />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
};

/** Tela Começar: um roteiro só, do cadastro ao primeiro cliente vindo do anúncio, com o passo atual em destaque. */
export const OnboardingPage: FC = () => {
  const { query, canSetup } = useOnboarding();
  const visibility = useOnboardingVisibility();
  const onboarding = query.data;
  // NONE: a pessoa fechou todas; nulo: ainda não escolheu (abre a atual)
  const [openStation, setOpenStation] = useState<OnboardingStationKey | "NONE" | null>(null);

  if (query.isLoading) return <LoadingState className="py-16" />;
  if (query.isError || !onboarding)
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <ErrorState message="Não foi possível carregar o Começar." onRetry={() => query.refetch()} isRetrying={query.isFetching} />
      </div>
    );

  const current = onboarding.stations.find((view) => view.station === onboarding.currentStation);
  const currentContent = STATION_CONTENT[onboarding.currentStation];
  const CurrentIcon = currentContent.icon;
  const { index, total, done } = stationPosition(onboarding);
  // Abre a estação atual até a pessoa escolher outra
  const expanded = openStation ?? onboarding.currentStation;
  // Número de cada estação sem contar as que o plano não tem
  const activeStations = onboarding.stations.filter((view) => view.status !== "SKIPPED").map((view) => view.station);

  return (
    <div className="mx-auto size-full max-w-3xl overflow-auto px-4 py-6">
      <div className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Começar</h1>
            <p className="text-muted-foreground text-sm">
              Do cadastro ao primeiro cliente vindo do anúncio. {done} de {total} etapas feitas.
            </p>
          </div>
          {canSetup && onboarding.hidden && (!onboarding.completedAt || onboarding.missions?.completed === false) && (
            <Button variant="outline" size="sm" onClick={() => visibility.mutate(false)} disabled={visibility.isPending}>
              <Eye className="h-4 w-4" />
              Mostrar no início
            </Button>
          )}
        </header>
        <Progress value={(done / Math.max(total, 1)) * 100} className="h-1.5" aria-label={`${done} de ${total} etapas feitas`} />

        {/* Depois do primeiro cliente, a rotina vira as missões dos 30 dias (o5) */}
        {onboarding.missions && <OnboardingMissionsSection missions={onboarding.missions} />}

        {/* Da publicação ao primeiro cliente: passo a passo e, depois de 48 h, o que está segurando */}
        {onboarding.firstLead && !onboarding.missions && <FirstLeadTimeline timeline={onboarding.firstLead} />}

        {current && !onboarding.missions && (
          <section aria-labelledby="current-station" className="bg-card border-primary/40 rounded-xl border p-4 shadow-xs md:p-5">
            <div className="flex items-start gap-3">
              <span className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <CurrentIcon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-primary text-xs font-medium">
                  {onboarding.currentStation === "ROUTINE" ? "Você chegou lá" : `Agora · passo ${index + 1} de ${total}`}
                </p>
                <h2 id="current-station" className="text-lg font-semibold">
                  {currentContent.title}
                </h2>
                <p className="text-muted-foreground text-sm">{currentContent.description}</p>
              </div>
            </div>
            <ul className="mt-2 divide-y">
              {current.items.map((item) => (
                <ItemRow key={item.key} item={item} />
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Todas as etapas" className="bg-card overflow-hidden rounded-xl border shadow-xs">
          <ol className="divide-y">
            {onboarding.stations.map((view) => (
              <StationRow
                key={view.station}
                view={view}
                position={activeStations.indexOf(view.station) + 1}
                isOpen={expanded === view.station}
                onToggle={() => setOpenStation(expanded === view.station ? "NONE" : view.station)}
              />
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
};
