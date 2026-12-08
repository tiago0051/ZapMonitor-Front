import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileText, QrCode, Receipt, XCircle } from "lucide-react";
import { useState, type FC } from "react";
import { locationLabel } from "./httpIntegrationUtils";

type Props = {
  clientId: string;
  integration: HttpIntegration;
  endpoint: HttpIntegrationEndpoint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const deliveryIcon = { DOCUMENT: FileText, DIGITABLE_LINE: Receipt, PIX: QrCode };
const deliveryLabel = { DOCUMENT: "PDF", DIGITABLE_LINE: "Linha digitável", PIX: "Pix copia e cola" };

/** Chama o endpoint de verdade com valores de exemplo: mostra o que a IA leria e o que iria para o contato. */
export const DialogHttpEndpointTest: FC<Props> = (props) => (
  <Dialog open={props.open} onOpenChange={props.onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
      <EndpointTestBody {...props} />
    </DialogContent>
  </Dialog>
);

const EndpointTestBody: FC<Props> = ({ clientId, integration, endpoint, onOpenChange }) => {
  const queryClient = useQueryClient();
  const [args, setArgs] = useState<Record<string, string>>({});
  const [contact, setContact] = useState<HttpTestContact>({});

  const test = useMutation({
    mutationFn: httpIntegrationService.testEndpoint,
    onError: requestErrorHandling,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["httpIntegrationCalls", clientId, integration.id] }),
  });
  const result = test.data;
  const usesContact =
    !!endpoint.settings?.requiresContact ||
    /\{\{\s*(contato\.)?(telefone|telefone_digitos|nome|primeiro_nome|documento|email|contato_id)\s*\}\}/i.test(
      JSON.stringify([endpoint.path, endpoint.fixedQuery, endpoint.fixedHeaders, endpoint.bodyTemplate, integration.headers]),
    );

  const run = () =>
    test.mutate({
      params: { clientId, integrationId: integration.id, endpointId: endpoint.id },
      body: { args: Object.fromEntries(Object.entries(args).filter(([, value]) => value !== "")), contact },
    });

  return (
    <>
      <DialogHeader>
        <DialogTitle>Testar {endpoint.name}</DialogTitle>
        <DialogDescription>
          A chamada é feita de verdade na API{endpoint.method !== "GET" ? " e pode alterar dados" : ""}. Nada é enviado a nenhum contato.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {endpoint.parameters.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {endpoint.parameters.map((parameter) => (
              <div key={parameter.name} className="space-y-1.5">
                <Label>
                  {parameter.name}
                  {parameter.required ? " *" : ""}{" "}
                  <span className="text-muted-foreground text-xs font-normal">({locationLabel[parameter.location]})</span>
                </Label>
                <Input
                  value={args[parameter.name] ?? ""}
                  onChange={(event) => setArgs({ ...args, [parameter.name]: event.target.value })}
                  placeholder={
                    parameter.type === "ARRAY" || parameter.type === "OBJECT"
                      ? `JSON: ${parameter.type === "ARRAY" ? "[...]" : "{...}"}`
                      : parameter.enum?.length
                        ? parameter.enum.join(" | ")
                        : parameter.description
                  }
                />
              </div>
            ))}
          </div>
        )}

        {usesContact && (
          <div className="space-y-2 rounded-lg border p-3">
            <Label>Contato de exemplo</Label>
            <div className="grid gap-2 sm:grid-cols-4">
              {(["nome", "telefone", "documento", "email"] as const).map((key) => (
                <Input
                  key={key}
                  placeholder={key}
                  value={contact[key] ?? ""}
                  onChange={(event) => setContact({ ...contact, [key]: event.target.value })}
                />
              ))}
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {result.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <XCircle className="text-destructive h-5 w-5" />}
              <Badge variant="outline">{result.status ?? "sem resposta"}</Badge>
              <span className="text-muted-foreground">{result.durationMs} ms</span>
              <span className="text-muted-foreground truncate font-mono text-xs">
                {result.request.method} {result.request.url}
              </span>
            </div>
            {result.error && <p className="text-destructive text-sm">{result.error}</p>}

            {result.deliveries.length > 0 && (
              <div className="space-y-2 rounded-lg border border-emerald-200 p-3 dark:border-emerald-900">
                <Label>Iria para o contato</Label>
                {result.deliveries.map((delivery, index) => {
                  const Icon = deliveryIcon[delivery.kind];
                  return (
                    <div key={index} className="flex items-start gap-2 text-sm">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="min-w-0">
                        <p className="font-medium">{deliveryLabel[delivery.kind]}</p>
                        <p className="text-muted-foreground font-mono text-xs break-all">
                          {delivery.kind === "DOCUMENT"
                            ? `${delivery.fileName} · ${Math.max(1, Math.round((delivery.size ?? 0) / 1024))} KB`
                            : delivery.text}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {result.aiData !== null && result.aiData !== undefined && (
              <div className="space-y-1.5">
                <Label>O que a IA lê</Label>
                <pre className="bg-muted max-h-48 overflow-auto rounded-md p-2 text-xs">{JSON.stringify(result.aiData, null, 2)}</pre>
              </div>
            )}
            {result.responsePreview && (
              <details>
                <summary className="cursor-pointer text-sm font-medium">Resposta da API</summary>
                <pre className="bg-muted mt-2 max-h-64 overflow-auto rounded-md p-2 text-xs whitespace-pre-wrap">
                  {result.responsePreview}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Fechar
        </Button>
        <Button onClick={run} disabled={test.isPending}>
          {test.isPending ? "Chamando..." : "Testar agora"}
        </Button>
      </DialogFooter>
    </>
  );
};
