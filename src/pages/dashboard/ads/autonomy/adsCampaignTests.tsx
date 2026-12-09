import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Layers, Loader2, Play, Square } from "lucide-react";
import { useState, type FC } from "react";
import { campaignTestStatusInfo } from "./autonomyUtils";

/**
 * Testes de campanha (fase 6): com um vencedor na escala, o ciclo testa uma variável da estrutura por vez com o mesmo
 * criativo (otimização, público, horário) e roda de tempos em tempos um grupo de controle.
 */
export const AdsCampaignTests: FC<{ account: AdAccount }> = ({ account }) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const params = { clientId: client.id, accountId: account.id };
  const testsKey = ["adAutonomy", "campaignTests", client.id, account.id];
  const [lines, setLines] = useState<string[]>([]);

  const testsQuery = useQuery({ queryKey: testsKey, queryFn: () => adAutonomyService.findCampaignTests({ params }) });
  const run = useMutation({
    mutationFn: () => adAutonomyService.runCampaignTests({ params }),
    onSuccess: (data) => {
      queryClient.setQueryData(testsKey, data.tests);
      setLines(data.lines);
      queryClient.invalidateQueries({ queryKey: ["adChanges"] });
    },
    onError: (error) => requestErrorHandling(error),
  });
  const stop = useMutation({
    mutationFn: (testId: string) => adAutonomyService.stopCampaignTest({ params, testId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: testsKey }),
    onError: (error) => requestErrorHandling(error),
  });

  const tests = testsQuery.data ?? [];

  return (
    <div className="rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-semibold">
            <Layers className="size-4" /> Testes de campanha
          </h3>
          <p className="text-muted-foreground text-sm">
            Com um vencedor na escala, a IA testa uma coisa da campanha por vez, sempre com o mesmo criativo: otimizar por conversa ou por
            compra, público amplo, parecido com quem comprou ou reengajamento, e dia todo ou só no horário de atendimento. A cada 60 dias, um
            grupo de controle confirma que a verba traz venda a mais. Toda segunda começa o próximo.
          </p>
        </div>
        {can("ads.manage") && (
          <Button variant="outline" disabled={run.isPending} onClick={() => run.mutate()}>
            {run.isPending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
            Rodar agora
          </Button>
        )}
      </div>
      {!!lines.length && (
        <ul className="text-muted-foreground mt-3 list-disc space-y-0.5 pl-5 text-sm">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {!tests.length && !testsQuery.isLoading && <p className="text-muted-foreground mt-3 text-sm">Nenhum teste de campanha ainda.</p>}
      <div className="mt-3 flex flex-col gap-2">
        {tests.map((test) => (
          <div key={test.id} className="flex flex-col gap-1 rounded-md border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {test.label}: {test.arms.map((arm) => arm.label).join(" × ")}
              </p>
              <div className="flex items-center gap-2">
                <span className={cn("rounded px-2 py-0.5 text-xs", campaignTestStatusInfo[test.status].className)}>
                  {campaignTestStatusInfo[test.status].label}
                </span>
                {test.status === "RUNNING" && can("ads.approve") && (
                  <Button size="sm" variant="ghost" disabled={stop.isPending} onClick={() => stop.mutate(test.id)}>
                    <Square className="size-3" /> Parar
                  </Button>
                )}
              </div>
            </div>
            <p className="text-muted-foreground">{test.hypothesis}</p>
            <p className="text-xs">
              {format(new Date(test.createdAt), "dd/MM")} a {format(new Date(test.endsAt), "dd/MM")}
              {test.winnerLabel ? ` · Vencedor: ${test.winnerLabel}` : ""}
            </p>
            {test.result && <p className="text-xs">{test.result}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};
