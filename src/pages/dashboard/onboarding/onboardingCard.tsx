import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useOnboarding, useOnboardingVisibility } from "@/hooks/use-onboarding";
import { cn } from "@/lib/utils";
import { ArrowRight, X } from "lucide-react";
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

  if (!canSetup || !onboarding || onboarding.hidden || onboarding.completedAt) return null;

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
