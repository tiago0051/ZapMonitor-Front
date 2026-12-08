import { ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { fieldClassName, methodClassName } from "@/pages/dashboard/configuration/httpIntegration/httpIntegrationUtils";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plug } from "lucide-react";
import { useState, type FC } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";

// Funções por agente, no máximo (igual ao servidor)
const MAX_ENDPOINTS = 20;

type Props = { clientId: string; aiAgent: AiAgent };

/** Endpoints das integrações HTTP que o agente pode chamar durante o atendimento. */
export const DialogAiAgentHttpIntegrations: FC<Props> = ({ clientId, aiAgent }) => {
  const [isOpen, setIsOpen] = useState(false);
  const queryKey = ["aiAgentTool", "httpIntegrations", clientId, aiAgent.id];

  const toolQuery = useQuery({
    queryKey,
    queryFn: () => httpIntegrationService.findAgentTool({ params: { clientId, aiAgentId: aiAgent.id } }),
    enabled: isOpen,
  });
  const tool = toolQuery.data;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground h-8 w-8 shrink-0"
          aria-label="Integrações HTTP do agente"
          title="Integrações"
        >
          <Plug className="h-4 w-4" />
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Integrações de {aiAgent.name}</DialogTitle>
          <DialogDescription>
            Escolha o que o agente pode fazer nos sistemas da empresa. Quando um endpoint traz boleto ou Pix, o contato recebe o PDF, a
            linha digitável e o Pix copia e cola em mensagens separadas, logo depois da resposta do agente.
          </DialogDescription>
        </DialogHeader>

        {toolQuery.isLoading && <LoadingState />}
        {toolQuery.isError && <ErrorState message="Não foi possível carregar as integrações" onRetry={() => toolQuery.refetch()} />}
        {/* Monta com o que está salvo; o conteúdo desmonta ao fechar */}
        {tool && <ToolBody clientId={clientId} aiAgent={aiAgent} tool={tool} queryKey={queryKey} onClose={() => setIsOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
};

const ToolBody: FC<Props & { tool: HttpIntegrationTool; queryKey: string[]; onClose: () => void }> = ({
  clientId,
  aiAgent,
  tool,
  queryKey,
  onClose,
}) => {
  const [enabled, setEnabled] = useState(tool.enabled);
  const [endpointIds, setEndpointIds] = useState<string[]>(tool.endpointIds);
  const [fixedArgs, setFixedArgs] = useState<HttpFixedArgs>(tool.fixedArgs ?? {});
  const setFixed = (integrationId: string, name: string, value: string) =>
    setFixedArgs((current) => ({ ...current, [integrationId]: { ...(current[integrationId] ?? {}), [name]: value } }));
  const [, setSearchParams] = useSearchParams();
  const { can } = useClientContext();
  const queryClient = useQueryClient();
  const setIsOpen = (open: boolean) => !open && onClose();

  const save = useMutation({
    mutationFn: httpIntegrationService.saveAgentTool,
    onError: requestErrorHandling,
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKey, saved);
      toast.success(saved.enabled ? "Integrações ligadas no agente" : "Integrações desligadas no agente");
      setIsOpen(false);
    },
  });

  const toggle = (id: string, checked: boolean) => {
    if (checked && endpointIds.length >= MAX_ENDPOINTS) {
      toast.error(`Cada agente usa até ${MAX_ENDPOINTS} endpoints`);
      return;
    }
    setEndpointIds(checked ? [...endpointIds, id] : endpointIds.filter((item) => item !== id));
    if (checked) setEnabled(true);
  };

  const goToIntegrations = () => {
    setIsOpen(false);
    setSearchParams({ tab: "httpIntegrations" });
  };
  const hasEndpoints = tool.integrations.some((integration) => integration.endpoints.length > 0);

  return (
    <>
      {!hasEndpoints && (
        <div className="space-y-2 rounded-lg border p-4 text-sm">
          <p>Nenhuma integração com endpoints cadastrada.</p>
          {can("httpIntegrations.manage") && (
            <Button variant="link" className="h-auto p-0" onClick={goToIntegrations}>
              Cadastrar uma integração HTTP
            </Button>
          )}
        </div>
      )}

      {hasEndpoints && (
        <div className="space-y-4">
          <label className="flex items-center gap-2 rounded-lg border p-3 text-sm font-medium">
            <Checkbox checked={enabled} onCheckedChange={(checked) => setEnabled(checked === true)} />
            Usar integrações HTTP neste agente
          </label>

          <fieldset disabled={!enabled} className="space-y-4 disabled:opacity-60">
            {tool.integrations
              .filter((integration) => integration.endpoints.length > 0)
              .map((integration) => (
                <div key={integration.id} className="space-y-2">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <Plug className="h-4 w-4 text-violet-500" /> {integration.name}
                  </p>
                  {integration.parameters.length > 0 && (
                    <details className="rounded-lg border p-2.5" open={Object.values(fixedArgs[integration.id] ?? {}).some(Boolean)}>
                      <summary className="cursor-pointer text-sm font-medium">Valores fixos neste agente (opcional)</summary>
                      <p className="text-muted-foreground mt-1 text-xs">
                        Preenchido, o valor vale em toda chamada deste agente e a IA não pergunta. Ex.: o evento que este agente vende.
                      </p>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {integration.parameters.map((parameter) => {
                          const value = fixedArgs[integration.id]?.[parameter.name] ?? "";
                          return (
                            <label key={parameter.name} className="space-y-1 text-xs">
                              <span className="font-mono">{parameter.name}</span>
                              {parameter.enum?.length ? (
                                <select
                                  className={fieldClassName}
                                  value={value}
                                  onChange={(event) => setFixed(integration.id, parameter.name, event.target.value)}
                                >
                                  <option value="">A IA escolhe</option>
                                  {parameter.enum.map((option) => (
                                    <option key={option}>{option}</option>
                                  ))}
                                </select>
                              ) : (
                                <Input
                                  value={value}
                                  placeholder={parameter.description}
                                  maxLength={500}
                                  onChange={(event) => setFixed(integration.id, parameter.name, event.target.value)}
                                />
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </details>
                  )}
                  {integration.endpoints.map((endpoint) => (
                    <label key={endpoint.id} className="hover:bg-muted flex cursor-pointer items-start gap-2 rounded-lg border p-2.5">
                      <Checkbox
                        className="mt-0.5"
                        checked={endpointIds.includes(endpoint.id)}
                        onCheckedChange={(checked) => toggle(endpoint.id, checked === true)}
                      />
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${methodClassName[endpoint.method] ?? ""}`}
                      >
                        {endpoint.method}
                      </span>
                      <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                          {endpoint.name}
                          {!endpoint.enabled && <Badge variant="outline">Desligado</Badge>}
                          {endpoint.delivers.map((label) => (
                            <Badge key={label} variant="secondary">
                              {label}
                            </Badge>
                          ))}
                        </span>
                        <span className="text-muted-foreground line-clamp-2 block text-xs">{endpoint.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              ))}
          </fieldset>
          <p className="text-muted-foreground text-xs">
            Na simulação do fluxo, só as consultas (GET) chamam a API de verdade; o resto é descrito sem alterar nada.
          </p>
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={() => setIsOpen(false)}>
          Cancelar
        </Button>
        <Button
          disabled={!hasEndpoints || save.isPending}
          onClick={() => {
            if (enabled && endpointIds.length === 0) {
              toast.error("Escolha pelo menos um endpoint");
              return;
            }
            // Só os preenchidos
            const cleanFixed = Object.fromEntries(
              Object.entries(fixedArgs)
                .map(([id, values]) => [id, Object.fromEntries(Object.entries(values).filter(([, value]) => value.trim()))])
                .filter(([, values]) => Object.keys(values).length > 0),
            );
            save.mutate({ params: { clientId, aiAgentId: aiAgent.id }, body: { enabled, endpointIds, fixedArgs: cleanFixed } });
          }}
        >
          Salvar
        </Button>
      </DialogFooter>
    </>
  );
};
