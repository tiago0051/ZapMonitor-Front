import { EmptyState } from "@/components/state-message";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { FileJson, History, KeyRound, LayoutTemplate, MoreHorizontal, Pencil, Play, Plug, Plus, Trash2 } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";
import { DialogHttpEndpoint } from "./dialogHttpEndpoint";
import { DialogHttpEndpointTest } from "./dialogHttpEndpointTest";
import { DialogHttpIntegration } from "./dialogHttpIntegration";
import { DialogHttpIntegrationPreset } from "./dialogHttpIntegrationPreset";
import { DialogOpenApiImport } from "./dialogOpenApiImport";
import { authTypeLabel, deliveriesOf, methodClassName } from "./httpIntegrationUtils";
import { SheetHttpIntegrationCalls } from "./sheetHttpIntegrationCalls";

type Pending =
  | { kind: "integration"; integration?: HttpIntegration }
  | { kind: "endpoint"; integration: HttpIntegration; endpoint?: HttpIntegrationEndpoint }
  | { kind: "test"; integration: HttpIntegration; endpoint: HttpIntegrationEndpoint }
  | { kind: "import"; integration?: HttpIntegration }
  | { kind: "preset" }
  | { kind: "calls"; integration: HttpIntegration }
  | { kind: "deleteIntegration"; integration: HttpIntegration }
  | { kind: "deleteEndpoint"; integration: HttpIntegration; endpoint: HttpIntegrationEndpoint };

/** APIs da empresa que os agentes de IA chamam: boleto em PDF, linha digitável, Pix copia e cola e consultas. */
export const HttpIntegrationSettings = () => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<Pending | null>(null);
  const close = () => setPending(null);

  const integrationsQuery = useSuspenseQuery({
    meta: { errorHandledInline: true },
    queryKey: ["httpIntegrations", client.id],
    queryFn: () => httpIntegrationService.findAll({ params: { clientId: client.id } }),
  });
  const integrations = integrationsQuery.data;
  // Diálogos leem a versão mais nova da integração (endpoints recém-criados)
  const fresh = (integration: HttpIntegration) => integrations.find((item) => item.id === integration.id) ?? integration;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["httpIntegrations", client.id] });
    queryClient.invalidateQueries({ queryKey: ["aiAgentTool"] });
  };

  const testLogin = useMutation({
    mutationFn: httpIntegrationService.testLogin,
    onError: requestErrorHandling,
    onSuccess: (data) => {
      invalidate();
      toast.success(`Login funcionou. Token válido até ${format(new Date(data.expiresAt), "dd/MM HH:mm")}`);
    },
  });
  const deleteIntegration = useMutation({
    mutationFn: httpIntegrationService.delete,
    onError: requestErrorHandling,
    onSuccess: () => {
      invalidate();
      close();
      toast.success("Integração apagada");
    },
  });
  const deleteEndpoint = useMutation({
    mutationFn: httpIntegrationService.deleteEndpoint,
    onError: requestErrorHandling,
    onSuccess: () => {
      invalidate();
      close();
      toast.success("Endpoint apagado");
    },
  });

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="flex flex-col items-start gap-3 space-y-0 sm:flex-row sm:justify-between">
          <div>
            <CardTitle>Integrações HTTP</CardTitle>
            <CardDescription>
              Ligue os agentes de IA aos sistemas da empresa. Exemplo: o cliente pede a segunda via no WhatsApp, o agente consulta a API de
              cobrança e o contato recebe o boleto em PDF, a linha digitável e o Pix copia e cola. Depois de cadastrar, escolha os endpoints
              em cada agente, em Agentes de IA → Integrações.
            </CardDescription>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPending({ kind: "preset" })}>
              <LayoutTemplate className="mr-1.5 h-4 w-4" /> Modelo pronto
            </Button>
            <Button variant="outline" onClick={() => setPending({ kind: "import" })}>
              <FileJson className="mr-1.5 h-4 w-4" /> Importar OpenAPI
            </Button>
            <Button onClick={() => setPending({ kind: "integration" })}>
              <Plus className="mr-1.5 h-4 w-4" /> Nova integração
            </Button>
          </div>
        </CardHeader>
        {integrations.length === 0 && (
          <CardContent>
            <EmptyState
              icon={Plug}
              title="Nenhuma integração"
              description="Cadastre a API da empresa à mão, importe o Swagger/OpenAPI dela ou comece por um modelo pronto (ex.: Zenvia)."
            />
          </CardContent>
        )}
      </Card>

      {integrations.map((integration) => (
        <Card key={integration.id}>
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Plug className="h-4 w-4 shrink-0 text-violet-500" />
                <span className="truncate">{integration.name}</span>
              </CardTitle>
              <CardDescription className="truncate font-mono text-xs">{integration.baseUrl}</CardDescription>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="outline">{authTypeLabel[integration.authType]}</Badge>
                {integration.authType === "LOGIN" && integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) > new Date() && (
                  <span className="text-muted-foreground">
                    Token válido até {format(new Date(integration.tokenExpiresAt), "dd/MM HH:mm")}
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPending({ kind: "endpoint", integration })}>
                <Plus className="mr-1 h-4 w-4" /> Endpoint
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Mais ações">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setPending({ kind: "integration", integration })}>
                    <Pencil className="mr-2 h-4 w-4" /> Editar integração
                  </DropdownMenuItem>
                  {integration.authType === "LOGIN" && (
                    <DropdownMenuItem
                      disabled={testLogin.isPending}
                      onClick={() => testLogin.mutate({ params: { clientId: client.id, integrationId: integration.id } })}
                    >
                      <KeyRound className="mr-2 h-4 w-4" /> Testar login
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => setPending({ kind: "import", integration })}>
                    <FileJson className="mr-2 h-4 w-4" /> Importar do OpenAPI
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPending({ kind: "calls", integration })}>
                    <History className="mr-2 h-4 w-4" /> Últimas chamadas
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive" onClick={() => setPending({ kind: "deleteIntegration", integration })}>
                    <Trash2 className="mr-2 h-4 w-4" /> Apagar integração
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {integration.endpoints.length === 0 && (
              <p className="text-muted-foreground text-sm">Nenhum endpoint. Cadastre à mão ou importe do OpenAPI.</p>
            )}
            {integration.endpoints.map((endpoint) => (
              <EndpointRow
                key={endpoint.id}
                endpoint={endpoint}
                onEdit={() => setPending({ kind: "endpoint", integration, endpoint })}
                onTest={() => setPending({ kind: "test", integration, endpoint })}
                onDelete={() => setPending({ kind: "deleteEndpoint", integration, endpoint })}
              />
            ))}
          </CardContent>
        </Card>
      ))}

      <DialogHttpIntegration
        clientId={client.id}
        integration={pending?.kind === "integration" ? pending.integration : undefined}
        open={pending?.kind === "integration"}
        onOpenChange={(open) => !open && close()}
      />
      {pending?.kind === "endpoint" && (
        <DialogHttpEndpoint
          clientId={client.id}
          integration={fresh(pending.integration)}
          endpoint={pending.endpoint}
          open
          onOpenChange={(open) => !open && close()}
        />
      )}
      {pending?.kind === "test" && (
        <DialogHttpEndpointTest
          clientId={client.id}
          integration={fresh(pending.integration)}
          endpoint={pending.endpoint}
          open
          onOpenChange={(open) => !open && close()}
        />
      )}
      <DialogOpenApiImport
        clientId={client.id}
        integration={pending?.kind === "import" && pending.integration ? fresh(pending.integration) : undefined}
        open={pending?.kind === "import"}
        onOpenChange={(open) => !open && close()}
      />
      {pending?.kind === "preset" && <DialogHttpIntegrationPreset clientId={client.id} open onOpenChange={(open) => !open && close()} />}
      {pending?.kind === "calls" && (
        <SheetHttpIntegrationCalls
          clientId={client.id}
          integration={fresh(pending.integration)}
          open
          onOpenChange={(open) => !open && close()}
        />
      )}

      <AlertDialog
        open={pending?.kind === "deleteIntegration" || pending?.kind === "deleteEndpoint"}
        onOpenChange={(open) => !open && close()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.kind === "deleteEndpoint"
                ? `Apagar ${pending.endpoint.name}?`
                : `Apagar ${pending?.kind === "deleteIntegration" ? pending.integration.name : ""}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.kind === "deleteEndpoint"
                ? "Os agentes deixam de chamar este endpoint."
                : "Os endpoints e o registro de chamadas também são apagados, e os agentes deixam de usar esta API."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-white"
              disabled={deleteIntegration.isPending || deleteEndpoint.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (pending?.kind === "deleteEndpoint")
                  deleteEndpoint.mutate({
                    params: { clientId: client.id, integrationId: pending.integration.id, endpointId: pending.endpoint.id },
                  });
                else if (pending?.kind === "deleteIntegration")
                  deleteIntegration.mutate({ params: { clientId: client.id, integrationId: pending.integration.id } });
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const EndpointRow: FC<{ endpoint: HttpIntegrationEndpoint; onEdit: () => void; onTest: () => void; onDelete: () => void }> = ({
  endpoint,
  onEdit,
  onTest,
  onDelete,
}) => {
  const delivers = deliveriesOf(endpoint.outputs);

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-3 ${endpoint.enabled ? "" : "opacity-60"}`}>
      <span className={`mt-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${methodClassName[endpoint.method] ?? ""}`}>
        {endpoint.method}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">{endpoint.name}</p>
          {!endpoint.enabled && <Badge variant="outline">Desligado</Badge>}
          {delivers.map((label) => (
            <Badge key={label} variant="secondary">
              {label}
            </Badge>
          ))}
        </div>
        <p className="text-muted-foreground truncate font-mono text-xs">{endpoint.path}</p>
        <p className="text-muted-foreground line-clamp-2 text-xs">{endpoint.description}</p>
      </div>
      <div className="flex shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Testar" title="Testar" onClick={onTest}>
          <Play className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Editar" title="Editar" onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Apagar" title="Apagar" onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
