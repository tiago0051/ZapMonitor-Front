import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useOnboarding, useOnboardingVisibility } from "@/hooks/use-onboarding";
import { cn } from "@/lib/utils";
import { ArrowRight, Target, X } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import { ITEM_CONTENT, STATION_CONTENT, stationPosition } from "./onboardingContent";

/**
 * Cartão compacto do Começar: a estação atual e o que falta nela, com um atalho para a tela inteira.
 * Some quando a empresa chega à rotina, quando alguém oculta, ou para quem não configura nada.
 */
export const OnboardingCard: FC<{ className?: string }> = ({ className }) => {
  const baseUrl = useBaseUrl();
  const { query, canSetup } = useOnboarding();
  const visibility = useOnboardingVisibility();
  const onboarding = query.data;

  if (!canSetup || !onboarding || onboarding.hidden) return null;

  // o5: depois do primeiro cliente, o cartão mostra a missão da vez até as missões acabarem
  const missions = onboarding.missions;
  if (missions && !missions.completed && missions.featured) {
    const mission = ITEM_CONTENT[missions.featured];
    const missionsDone = missions.items.filter((item) => item.done).length;
    return (
      <section
        aria-label="Missões dos primeiros 30 dias"
        className={cn("bg-card flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 shadow-xs", className)}
      >
        <Target className="text-primary h-5 w-5 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <span className="font-medium">
              Missão {missionsDone + 1} de {missions.items.length}:
            </span>{" "}
            {mission?.label}
          </p>
          <Progress value={(missionsDone / Math.max(missions.items.length, 1)) * 100} className="mt-1.5 h-1 max-w-40" aria-hidden />
        </div>
        <div className="flex items-center gap-1">
          <Button asChild size="sm">
            <Link to={`${baseUrl}/comecar`}>
              Ver missões
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="text-muted-foreground size-8"
            onClick={() => visibility.mutate(true)}
            disabled={visibility.isPending}
            aria-label="Ocultar as missões do início"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </section>
    );
  }
  if (onboarding.completedAt) return null;

  const current = onboarding.stations.find((view) => view.station === onboarding.currentStation);
  const content = STATION_CONTENT[onboarding.currentStation];
  const nextItem = current?.items.find((item) => !item.done && !item.optional) ?? current?.items.find((item) => !item.done);
  const { index, total, done } = stationPosition(onboarding);
  const Icon = content.icon;

  return (
    <section
      aria-label="Começar"
      className={cn("bg-card flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 shadow-xs", className)}
    >
      <Icon className="text-primary h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-medium">
            Começar · passo {index + 1} de {total}:
          </span>{" "}
          {content.title}
        </p>
        {nextItem && ITEM_CONTENT[nextItem.key] && (
          <p className="text-muted-foreground truncate text-xs">Falta: {ITEM_CONTENT[nextItem.key].label}</p>
        )}
        <Progress value={(done / Math.max(total, 1)) * 100} className="mt-1.5 h-1 max-w-40" aria-hidden />
      </div>
      <div className="flex items-center gap-1">
        <Button asChild size="sm">
          <Link to={`${baseUrl}/comecar`}>
            Continuar
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="text-muted-foreground size-8"
          onClick={() => visibility.mutate(true)}
          disabled={visibility.isPending}
          aria-label="Ocultar o Começar do início"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
};
