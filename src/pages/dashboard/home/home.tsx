import { ErrorState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useUserContext } from "@/context/UserContext/userContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useMenuBadges } from "@/hooks/use-menu-badges";
import { useOnboarding } from "@/hooks/use-onboarding";
import { homeService } from "@/services/api/homeService";
import { useQuery } from "@tanstack/react-query";
import { ListChecks } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import { OnboardingCard } from "../onboarding/onboardingCard";
import { stationPosition } from "../onboarding/onboardingContent";
import { DeviceSetupCard } from "./components/deviceSetupCard";
import { MainAreas } from "./components/mainAreas";
import { TodaySection } from "../today/todaySection";

// Fila e conversas mudam o tempo todo; o resto é barato de recontar
const REFRESH_INTERVAL_MS = 60 * 1000;

const greeting = (date: Date) => {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
};

/**
 * Início (junto com o antigo Hoje): app e notificações do aparelho quando falta algo, o passo do Começar enquanto não
 * termina, o que espera pela pessoa (aprovações, conversas, "fechou?", tarefas) e as quatro áreas principais.
 */
export const HomePage: FC = () => {
  const { client } = useClientContext();
  const { user } = useUserContext();
  const baseUrl = useBaseUrl();
  const badges = useMenuBadges();
  const { query: onboardingQuery, canSetup } = useOnboarding();
  const onboarding = onboardingQuery.data;

  const overviewQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["home", "overview", client.id],
    queryFn: () =>
      homeService.findOverview({ params: { clientId: client.id }, queries: { timezoneOffset: new Date().getTimezoneOffset() } }),
    refetchInterval: REFRESH_INTERVAL_MS,
  });

  const firstName = user?.name?.trim().split(/\s+/)[0];
  // Cartão oculto: o atalho fica no cabeçalho até a empresa chegar à rotina
  const position = onboarding ? stationPosition(onboarding) : null;
  const showOnboardingShortcut = canSetup && !!onboarding?.hidden && !onboarding.completedAt && !!position;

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
          {showOnboardingShortcut && (
            <Button variant="ghost" size="sm" asChild>
              <Link to={`${baseUrl}/comecar`}>
                <ListChecks className="h-4 w-4" />
                Começar ({position.done}/{position.total})
              </Link>
            </Button>
          )}
        </header>

        <DeviceSetupCard />

        <OnboardingCard />

        <TodaySection />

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
      </div>
    </div>
  );
};
