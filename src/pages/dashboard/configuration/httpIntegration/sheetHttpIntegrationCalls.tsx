import { ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, XCircle } from "lucide-react";
import type { FC } from "react";

type Props = {
  clientId: string;
  integration: HttpIntegration;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const sourceLabel: Record<HttpIntegrationCall["source"], string> = { AGENT: "Agente", TEST: "Teste", SIMULATION: "Simulação" };
const deliveryLabel: Record<string, string> = { DOCUMENT: "PDF", DIGITABLE_LINE: "Linha digitável", PIX: "Pix" };

/** Últimas chamadas da integração (agente, teste e simulação), sem segredos. */
export const SheetHttpIntegrationCalls: FC<Props> = ({ clientId, integration, open, onOpenChange }) => {
  const callsQuery = useQuery({
    queryKey: ["httpIntegrationCalls", clientId, integration.id],
    queryFn: () => httpIntegrationService.findCalls({ params: { clientId, integrationId: integration.id } }),
    enabled: open,
  });
  const endpointName = (id: string | null) => integration.endpoints.find((endpoint) => endpoint.id === id)?.name ?? "Endpoint apagado";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Chamadas de {integration.name}</SheetTitle>
          <SheetDescription>As 50 mais recentes. Ficam guardadas as últimas 200.</SheetDescription>
        </SheetHeader>

        <div className="space-y-2 px-4 pb-4">
          {callsQuery.isLoading && <LoadingState />}
          {callsQuery.isError && <ErrorState message="Não foi possível carregar as chamadas" onRetry={() => callsQuery.refetch()} />}
          {callsQuery.data?.length === 0 && <p className="text-muted-foreground text-sm">Nenhuma chamada ainda.</p>}
          {callsQuery.data?.map((call) => (
            <details key={call.id} className="rounded-lg border p-2 text-sm">
              <summary className="flex cursor-pointer list-none items-center gap-2">
                {call.success ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="text-destructive h-4 w-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate font-medium">{endpointName(call.endpointId)}</span>
                <Badge variant="outline">{sourceLabel[call.source]}</Badge>
                <span className="text-muted-foreground text-xs">{format(new Date(call.createdAt), "dd/MM HH:mm")}</span>
              </summary>
              <div className="mt-2 space-y-2">
                <p className="text-muted-foreground font-mono text-xs break-all">
                  {call.method} {call.url} · {call.status ?? "sem resposta"} · {call.durationMs} ms
                </p>
                {call.error && <p className="text-destructive text-xs">{call.error}</p>}
                {!!call.deliveries?.length && (
                  <p className="text-xs">
                    Enviado ao contato: {call.deliveries.map((delivery) => deliveryLabel[delivery.kind] ?? delivery.kind).join(", ")}
                  </p>
                )}
                {call.requestBody && (
                  <pre className="bg-muted max-h-32 overflow-auto rounded p-2 text-xs whitespace-pre-wrap">{call.requestBody}</pre>
                )}
                {call.responseBody && (
                  <pre className="bg-muted max-h-48 overflow-auto rounded p-2 text-xs whitespace-pre-wrap">{call.responseBody}</pre>
                )}
              </div>
            </details>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};
