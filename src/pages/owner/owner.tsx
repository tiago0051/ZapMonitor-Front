import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ownerService } from "@/services/api/ownerService";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { ClientsTab } from "./components/clientsTab";
import { FinanceTab } from "./components/financeTab";
import { PriceTablesTab } from "./components/priceTablesTab";
import { PlanTemplatesTab } from "./components/planTemplatesTab";
import { ImplantersTab } from "./components/implantersTab";
import { FunnelTemplatesTab } from "./components/funnelTemplatesTab";
import { PeriodFilter } from "./components/periodFilter";
import { formatNumber, periodPresets, toPeriodQuery, type Period } from "./ownerFormat";
import { AgentQualityTab } from "./components/agentQualityTab";

const ownerTabs = ["implanters", "clients", "finance", "prices", "templates", "funnels", "agents"];

export const Owner = () => {
  // Aba, período e filtro ficam na URL: recarregar ou compartilhar o link mantém a mesma visão
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab") ?? "";
  const tab = ownerTabs.includes(requestedTab) ? requestedTab : "implanters";
  const defaultPeriod = useMemo(() => periodPresets[0].build(), []);
  const period: Period = {
    start: searchParams.get("start") ?? defaultPeriod.start,
    end: searchParams.get("end") ?? defaultPeriod.end,
  };
  const implanterFilter = searchParams.get("implanter") ?? "";

  const updateParams = (changes: Record<string, string>) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  const setTab = (value: string) => updateParams({ tab: value });
  const setPeriod = (value: Period) => updateParams({ start: value.start, end: value.end });
  const setImplanterFilter = (value: string) => updateParams({ implanter: value });

  const periodQuery = toPeriodQuery(period);
  // Financeiro, Preços e Modelos têm o próprio recorte de tempo (ou nenhum)
  const usesPeriod = tab === "implanters" || tab === "clients";

  const findImplantersQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["owner", "implanters", periodQuery],
    queryFn: () => ownerService.findImplanters({ queries: periodQuery! }),
    enabled: !!periodQuery,
  });

  const implanters = findImplantersQuery.data?.implanters ?? [];
  const totalClients = implanters.reduce((sum, implanter) => sum + implanter.totalClients, 0);
  const newClients = implanters.reduce((sum, implanter) => sum + implanter.newClients, 0);

  const summary = [
    { label: "Implantadores", value: implanters.length },
    { label: "Tenants com responsável", value: totalClients },
    { label: "Novos tenants no período", value: newClients },
    { label: "Tenants sem responsável", value: findImplantersQuery.data?.clientsWithoutImplanter ?? 0 },
  ];

  const showImplanterClients = (implanterUserId: string) => updateParams({ implanter: implanterUserId, tab: "clients" });

  return (
    <div className="flex flex-col gap-4 overflow-auto p-4 md:p-6">
      <div>
        <h1 className="text-2xl">Tela do dono</h1>
        <p className="text-muted-foreground text-sm">Acompanhe os implantadores, o uso e o resultado financeiro dos tenants.</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="implanters">Implantadores</TabsTrigger>
          <TabsTrigger value="clients">Tenants</TabsTrigger>
          <TabsTrigger value="finance">Financeiro</TabsTrigger>
          <TabsTrigger value="prices">Preços</TabsTrigger>
          <TabsTrigger value="templates">Modelos de plano</TabsTrigger>
          <TabsTrigger value="funnels">Modelos de funil</TabsTrigger>
          <TabsTrigger value="agents">Agentes de IA</TabsTrigger>
        </TabsList>
        {usesPeriod && (
          <div className="flex flex-col gap-4 pt-2">
            <PeriodFilter period={period} onChange={setPeriod} />
            {!periodQuery && <p className="text-destructive text-sm">Escolha um período em que o início seja antes do fim.</p>}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {summary.map((item) => (
                <Card key={item.label} className="gap-1 py-4">
                  <CardHeader className="px-4">
                    <CardDescription>{item.label}</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {findImplantersQuery.isLoading ? "–" : formatNumber(item.value)}
                    </CardTitle>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        )}
        <TabsContent value="implanters" className="pt-2">
          <ImplantersTab query={findImplantersQuery} onShowClients={showImplanterClients} />
        </TabsContent>
        <TabsContent value="finance" className="pt-2">
          <FinanceTab month={searchParams.get("month") ?? undefined} onMonthChange={(month) => updateParams({ month })} />
        </TabsContent>
        <TabsContent value="prices" className="pt-2">
          <PriceTablesTab />
        </TabsContent>
        <TabsContent value="templates" className="pt-2">
          <PlanTemplatesTab />
        </TabsContent>
        <TabsContent value="funnels" className="pt-2">
          <FunnelTemplatesTab />
        </TabsContent>
        <TabsContent value="agents" className="flex flex-col gap-4 pt-2">
          <PeriodFilter period={period} onChange={setPeriod} />
          {periodQuery && <AgentQualityTab period={periodQuery} />}
        </TabsContent>
        <TabsContent value="clients" className="flex flex-col gap-4 pt-2">
          {periodQuery && (
            <ClientsTab
              period={periodQuery}
              implanters={implanters}
              implanterFilter={implanterFilter}
              onImplanterFilterChange={setImplanterFilter}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
