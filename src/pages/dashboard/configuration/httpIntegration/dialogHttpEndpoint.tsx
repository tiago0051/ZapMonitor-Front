import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FC } from "react";
import { toast } from "sonner";
import { EndpointForm } from "./endpointForm";
import { EMPTY_ENDPOINT, endpointToBody } from "./httpIntegrationUtils";

type Props = {
  clientId: string;
  integration: HttpIntegration;
  endpoint?: HttpIntegrationEndpoint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const DialogHttpEndpoint: FC<Props> = (props) => (
  <Dialog open={props.open} onOpenChange={props.onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
      {/* O conteúdo desmonta ao fechar: cada abertura começa do endpoint salvo */}
      <EndpointDialogBody {...props} />
    </DialogContent>
  </Dialog>
);

const EndpointDialogBody: FC<Props> = ({ clientId, integration, endpoint, onOpenChange }) => {
  const queryClient = useQueryClient();
  const [value, setValue] = useState<SaveHttpEndpointBody>(() => (endpoint ? endpointToBody(endpoint) : EMPTY_ENDPOINT));

  const save = useMutation({
    mutationFn: (body: SaveHttpEndpointBody) =>
      endpoint
        ? httpIntegrationService.updateEndpoint({ params: { clientId, integrationId: integration.id, endpointId: endpoint.id }, body })
        : httpIntegrationService.createEndpoint({ params: { clientId, integrationId: integration.id }, body }),
    onError: requestErrorHandling,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["httpIntegrations", clientId] });
      queryClient.invalidateQueries({ queryKey: ["aiAgentTool"] });
      toast.success(endpoint ? "Endpoint salvo" : "Endpoint criado. Teste antes de ligar no agente.");
      onOpenChange(false);
    },
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{endpoint ? `Editar ${endpoint.name}` : `Novo endpoint em ${integration.name}`}</DialogTitle>
        <DialogDescription>Cada endpoint vira uma ação que o agente de IA pode fazer durante o atendimento.</DialogDescription>
      </DialogHeader>

      <EndpointForm value={value} onChange={setValue} baseUrl={integration.baseUrl} />

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button onClick={() => save.mutate(value)} disabled={save.isPending}>
          Salvar
        </Button>
      </DialogFooter>
    </>
  );
};
