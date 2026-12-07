import { ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";
import { methodClassName } from "./httpIntegrationUtils";

type Props = {
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Modelos prontos (ex.: Zenvia): informa endereço e chave e a integração nasce com os endpoints e as regras para a IA. */
export const DialogHttpIntegrationPreset: FC<Props> = (props) => (
  <Dialog open={props.open} onOpenChange={props.onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <PresetBody {...props} />
    </DialogContent>
  </Dialog>
);

const PresetBody: FC<Props> = ({ clientId, onOpenChange }) => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [baseUrl, setBaseUrl] = useState("");
  const [token, setToken] = useState("");

  const presetsQuery = useQuery({
    queryKey: ["httpIntegrationPresets", clientId],
    queryFn: () => httpIntegrationService.findPresets({ params: { clientId } }),
  });
  const presets = presetsQuery.data ?? [];
  const preset = presets.find((item) => item.key === selected) ?? (presets.length === 1 ? presets[0] : null);

  const create = useMutation({
    mutationFn: httpIntegrationService.createFromPreset,
    onError: requestErrorHandling,
    onSuccess: (integration) => {
      queryClient.invalidateQueries({ queryKey: ["httpIntegrations", clientId] });
      queryClient.invalidateQueries({ queryKey: ["aiAgentTool"] });
      toast.success(`${integration.name} criada. Agora escolha os endpoints em cada agente, em Agentes de IA → Integrações.`);
      onOpenChange(false);
    },
  });

  const submit = () => {
    if (!preset) return;
    if (!/^https?:\/\//i.test(baseUrl.trim())) {
      toast.error("Informe o endereço começando com https://");
      return;
    }
    if (!token.trim()) {
      toast.error(`Informe a ${preset.tokenLabel.toLowerCase()}`);
      return;
    }
    create.mutate({ params: { clientId, preset: preset.key }, body: { baseUrl: baseUrl.trim(), token: token.trim() } });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Modelo pronto</DialogTitle>
        <DialogDescription>
          A integração já vem com os endpoints e as regras para a IA. Depois dá para editar como qualquer outra.
        </DialogDescription>
      </DialogHeader>

      {presetsQuery.isLoading && <LoadingState />}
      {presetsQuery.isError && <ErrorState message="Não foi possível carregar os modelos" onRetry={() => presetsQuery.refetch()} />}

      {presets.length > 1 && (
        <div className="grid gap-2">
          {presets.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`hover:bg-muted rounded-lg border p-3 text-left ${preset?.key === item.key ? "border-primary" : ""}`}
              onClick={() => setSelected(item.key)}
            >
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-muted-foreground text-xs">{item.description}</p>
            </button>
          ))}
        </div>
      )}

      {preset && (
        <div className="space-y-4">
          <div className="space-y-2 rounded-lg border p-3">
            <p className="text-sm font-medium">{preset.name}</p>
            <p className="text-muted-foreground text-xs">{preset.description}</p>
            <ul className="space-y-1">
              {preset.endpoints.map((endpoint) => (
                <li key={endpoint.name} className="flex items-center gap-2 text-sm">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${methodClassName[endpoint.method] ?? ""}`}>
                    {endpoint.method}
                  </span>
                  {endpoint.name}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <Label>Endereço</Label>
            <Input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://" maxLength={500} />
            <p className="text-muted-foreground text-xs">{preset.baseUrlHint}</p>
          </div>
          <div className="space-y-1.5">
            <Label>
              {preset.tokenLabel} <Badge variant="outline">guardada criptografada</Badge>
            </Label>
            <Input type="password" autoComplete="off" value={token} onChange={(event) => setToken(event.target.value)} />
          </div>
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button onClick={submit} disabled={!preset || create.isPending}>
          {create.isPending ? "Criando..." : "Criar integração"}
        </Button>
      </DialogFooter>
    </>
  );
};
