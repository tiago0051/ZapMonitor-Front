import { ErrorState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useUserContext } from "@/context/UserContext/userContext";
import { useMenuBadges } from "@/hooks/use-menu-badges";
import { homeService } from "@/services/api/homeService";
import { useQuery } from "@tanstack/react-query";
import { ListChecks } from "lucide-react";
import { useState, type FC } from "react";
import { GettingStarted } from "./components/gettingStarted";
import { useGuideSteps, useGuideVisibility } from "./components/gettingStartedSteps";
import { GuideBar } from "./components/guideBar";
import { MainAreas } from "./components/mainAreas";
import { MarketingSteps } from "./components/marketingSteps";

// Fila e conversas mudam o tempo todo; o resto é barato de recontar
const REFRESH_INTERVAL_MS = 60 * 1000;

const greeting = (date: Date) => {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
};

/** Início enxuto: as quatro áreas principais e, para quem configura, o próximo passo numa linha. */
export const HomePage: FC = () => {
  const { client, can } = useClientContext();
  const { user } = useUserContext();
  const badges = useMenuBadges();
  const [guideOpen, setGuideOpen] = useState(false);

  const overviewQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["home", "overview", client.id],
    queryFn: () =>
      homeService.findOverview({ params: { clientId: client.id }, queries: { timezoneOffset: new Date().getTimezoneOffset() } }),
    refetchInterval: REFRESH_INTERVAL_MS,
  });

  const steps = useGuideSteps(overviewQuery.data?.onboarding);
  const { isHidden, setHidden } = useGuideVisibility(client.id, user?.id ?? "");
  const pendingSteps = steps.filter((step) => !step.done).length;
  const marketing = can("ads.view") || can("strategies.view") ? overviewQuery.data?.marketing : null;

  const firstName = user?.name?.trim().split(/\s+/)[0];

  return (
    <div className="mx-auto size-full max-w-6xl overflow-auto px-4 py-6">
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">
              {greeting(new Date())}
              {firstName ? `, ${firstName}` : ""}!
            </h1>
            <p className="text-muted-foreground text-sm">O que você quer fazer agora?</p>
          </div>
          {isHidden && pendingSteps > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setHidden(false)}>
              <ListChecks className="h-4 w-4" />
              Primeiros passos ({steps.length - pendingSteps}/{steps.length})
            </Button>
          )}
        </header>

        {overviewQuery.isError ? (
          <ErrorState
            message="Não foi possível carregar o início."
            onRetry={() => overviewQuery.refetch()}
            isRetrying={overviewQuery.isFetching}
          />
        ) : (
          <MainAreas
            setup={overviewQuery.data?.setup}
            metrics={overviewQuery.data?.metrics}
            badges={badges}
            isLoading={overviewQuery.isLoading}
          />
        )}

        {!isHidden && pendingSteps > 0 && (
          <GuideBar steps={steps} onShowAll={() => setGuideOpen(true)} onHide={() => setHidden(true)} />
        )}
      </div>

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Primeiros passos</DialogTitle>
            <DialogDescription>O que falta para deixar tudo pronto, na ordem que mais ajuda.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <GettingStarted
              steps={steps}
              onHide={() => {
                setGuideOpen(false);
                setHidden(true);
              }}
            />
            <MarketingSteps marketing={marketing} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
