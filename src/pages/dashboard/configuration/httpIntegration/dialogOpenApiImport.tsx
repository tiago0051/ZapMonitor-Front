import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, FileText, Sparkles } from "lucide-react";
import { useMemo, useState, type FC } from "react";
import { toast } from "sonner";
import { DialogHttpIntegration } from "./dialogHttpIntegration";
import { EndpointForm } from "./endpointForm";
import { authTypeLabel, deliveriesOf, methodClassName, textareaClassName } from "./httpIntegrationUtils";

// O corpo da requisição tem limite de 2 MB
const MAX_SPEC_CHARS = 1_900_000;
const MAX_OPERATIONS = 30;

type Props = {
  clientId: string;
  // Sem integração, cria uma a partir do OpenAPI antes de importar
  integration?: HttpIntegration;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Draft = { include: boolean; expanded: boolean; value: SaveHttpEndpointBody };

/** Importa endpoints de um OpenAPI/Swagger: escolhe as operações e a IA completa nomes, parâmetros e o que vai ao contato. */
export const DialogOpenApiImport: FC<Props> = (props) => (
  <Dialog open={props.open} onOpenChange={props.onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
      {/* O conteúdo desmonta ao fechar: cada abertura começa do primeiro passo */}
      <OpenApiImportBody {...props} />
    </DialogContent>
  </Dialog>
);

const OpenApiImportBody: FC<Props> = ({ clientId, integration: initialIntegration, onOpenChange }) => {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<"source" | "choose" | "review">("source");
  const [mode, setMode] = useState<"file" | "url">("file");
  const [spec, setSpec] = useState("");
  const [fileName, setFileName] = useState("");
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<OpenApiPreview | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [goal, setGoal] = useState("Mandar ao cliente a segunda via do boleto em PDF, a linha digitável e o Pix copia e cola");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [aiUsed, setAiUsed] = useState(false);
  const [integration, setIntegration] = useState<HttpIntegration | undefined>(initialIntegration);
  const [isCreatingIntegration, setIsCreatingIntegration] = useState(false);

  const source: OpenApiSource = mode === "file" ? { spec } : { url: url.trim() };

  const read = useMutation({
    mutationFn: () => httpIntegrationService.previewOpenApi({ params: { clientId }, body: source }),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      if (!data.operations.length) {
        toast.error("O OpenAPI não tem operações");
        return;
      }
      setPreview(data);
      setStep("choose");
    },
  });

  const suggest = useMutation({
    mutationFn: (target: HttpIntegration) =>
      httpIntegrationService.suggestEndpoints({
        params: { clientId, integrationId: target.id },
        body: { ...source, operations: selected, goal: goal.trim() || undefined },
      }),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      setDrafts(data.endpoints.map((value) => ({ include: true, expanded: false, value })));
      setAiUsed(data.aiUsed);
      setStep("review");
    },
  });

  const create = useMutation({
    mutationFn: () =>
      httpIntegrationService.createEndpoints({
        params: { clientId, integrationId: integration!.id },
        body: { endpoints: drafts.filter((draft) => draft.include).map((draft) => draft.value) },
      }),
    onError: requestErrorHandling,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["httpIntegrations", clientId] });
      queryClient.invalidateQueries({ queryKey: ["aiAgentTool"] });
      toast.success(`${created.length} endpoint(s) criado(s). Teste cada um antes de ligar no agente.`);
      onOpenChange(false);
    },
  });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    if (text.length > MAX_SPEC_CHARS) {
      toast.error("Arquivo grande demais (até 1,9 MB). Use o link do OpenAPI.");
      return;
    }
    setSpec(text);
    setFileName(file.name);
  };

  const operations = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (preview?.operations ?? []).filter(
      (operation) =>
        !term || `${operation.method} ${operation.path} ${operation.summary} ${operation.tags.join(" ")}`.toLowerCase().includes(term),
    );
  }, [preview, search]);

  const toggle = (id: string, checked: boolean) => {
    if (checked && selected.length >= MAX_OPERATIONS) {
      toast.error(`Escolha até ${MAX_OPERATIONS} operações por vez`);
      return;
    }
    setSelected(checked ? [...selected, id] : selected.filter((item) => item !== id));
  };

  const continueToReview = () => {
    if (!selected.length) {
      toast.error("Escolha pelo menos uma operação");
      return;
    }
    if (integration) suggest.mutate(integration);
    else setIsCreatingIntegration(true);
  };

  const security = preview?.security[0];
  // Objeto estável: o formulário da integração reinicia quando ele muda
  const integrationInitial = useMemo<Partial<SaveHttpIntegrationBody> | undefined>(
    () =>
      preview
        ? {
            name: preview.title,
            baseUrl: preview.baseUrl ?? "",
            authType: security?.authType ?? "NONE",
            authConfig: security?.authType === "API_KEY" ? { keyLocation: security.keyLocation, keyName: security.keyName } : {},
            headers: [],
          }
        : undefined,
    [preview, security],
  );
  const included = drafts.filter((draft) => draft.include).length;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Importar OpenAPI{integration ? ` em ${integration.name}` : ""}</DialogTitle>
        <DialogDescription>
          Envie o Swagger/OpenAPI da API (JSON ou YAML), escolha as operações e a IA prepara cada endpoint: quando usar, parâmetros e onde
          estão o PDF do boleto, a linha digitável e o Pix. Você revisa antes de criar.
        </DialogDescription>
      </DialogHeader>

      {step === "source" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button type="button" variant={mode === "file" ? "default" : "outline"} size="sm" onClick={() => setMode("file")}>
              Arquivo
            </Button>
            <Button type="button" variant={mode === "url" ? "default" : "outline"} size="sm" onClick={() => setMode("url")}>
              Link
            </Button>
          </div>
          {mode === "file" ? (
            <div className="space-y-2">
              <Input
                type="file"
                accept=".json,.yaml,.yml,application/json,text/yaml"
                onChange={(event) => onFile(event.target.files?.[0])}
              />
              {fileName && (
                <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                  <FileText className="h-4 w-4" /> {fileName}
                </p>
              )}
              <details>
                <summary className="text-muted-foreground cursor-pointer text-xs">Ou cole o conteúdo</summary>
                <textarea
                  className={`${textareaClassName} mt-2 min-h-40 font-mono text-xs`}
                  value={spec}
                  onChange={(event) => {
                    setSpec(event.target.value.slice(0, MAX_SPEC_CHARS));
                    setFileName("");
                  }}
                />
              </details>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Link público do OpenAPI</Label>
              <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://api.empresa.com/swagger.json" />
            </div>
          )}
        </div>
      )}

      {step === "choose" && preview && (
        <div className="space-y-4">
          <div className="rounded-lg border p-3 text-sm">
            <p className="font-medium">
              {preview.title} {preview.version && <span className="text-muted-foreground">v{preview.version}</span>}
            </p>
            <p className="text-muted-foreground">URL base: {preview.baseUrl ?? "não informada no arquivo"}</p>
            {security && (
              <p className="text-muted-foreground">
                Autenticação indicada: {authTypeLabel[security.authType]}
                {security.keyName ? ` (${security.keyName})` : ""}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>O que a IA vai fazer com essa API</Label>
            <Input value={goal} onChange={(event) => setGoal(event.target.value)} maxLength={1000} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>
                Operações ({selected.length} de até {MAX_OPERATIONS})
              </Label>
              <Input
                className="max-w-60"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar boleto, pix..."
              />
            </div>
            <div className="max-h-80 space-y-1 overflow-y-auto rounded-lg border p-2">
              {operations.map((operation) => (
                <label key={operation.id} className="hover:bg-muted flex cursor-pointer items-start gap-2 rounded-md p-1.5 text-sm">
                  <Checkbox
                    checked={selected.includes(operation.id)}
                    onCheckedChange={(checked) => toggle(operation.id, checked === true)}
                  />
                  <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${methodClassName[operation.method] ?? ""}`}>
                    {operation.method}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-mono text-xs break-all">{operation.path}</span>
                    {operation.summary && <span className="text-muted-foreground block text-xs">{operation.summary}</span>}
                  </span>
                  {operation.respondsPdf && <Badge variant="outline">PDF</Badge>}
                </label>
              ))}
              {operations.length === 0 && <p className="text-muted-foreground p-2 text-sm">Nenhuma operação encontrada.</p>}
            </div>
          </div>
        </div>
      )}

      {step === "review" && (
        <div className="space-y-3">
          <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <Sparkles className="h-4 w-4 text-violet-500" />
            {aiUsed
              ? "A IA preparou os endpoints. Confira principalmente o que vai para o contato."
              : "A IA não está disponível agora: os endpoints vieram do próprio OpenAPI. Complete as descrições."}
          </p>
          {drafts.map((draft, index) => {
            const delivers = deliveriesOf(draft.value.outputs);
            const update = (changes: Partial<Draft>) => setDrafts(drafts.map((item, i) => (i === index ? { ...item, ...changes } : item)));
            return (
              <div key={index} className="rounded-lg border">
                <div className="flex items-center gap-2 p-2">
                  <Checkbox checked={draft.include} onCheckedChange={(checked) => update({ include: checked === true })} />
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() => update({ expanded: !draft.expanded })}
                  >
                    {draft.expanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${methodClassName[draft.value.method] ?? ""}`}
                    >
                      {draft.value.method}
                    </span>
                    <span className="truncate text-sm font-medium">{draft.value.name}</span>
                  </button>
                  {delivers.map((label) => (
                    <Badge key={label} variant="secondary" className="hidden sm:inline-flex">
                      {label}
                    </Badge>
                  ))}
                </div>
                {draft.expanded && (
                  <div className="border-t p-3">
                    <EndpointForm value={draft.value} onChange={(value) => update({ value })} baseUrl={integration?.baseUrl} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <DialogFooter>
        {step !== "source" && (
          <Button variant="outline" onClick={() => setStep(step === "review" ? "choose" : "source")}>
            Voltar
          </Button>
        )}
        {step === "source" && (
          <Button onClick={() => read.mutate()} disabled={read.isPending || (mode === "file" ? !spec.trim() : !url.trim())}>
            {read.isPending ? "Lendo..." : "Ler OpenAPI"}
          </Button>
        )}
        {step === "choose" && (
          <Button onClick={continueToReview} disabled={suggest.isPending || !selected.length}>
            {suggest.isPending ? "A IA está preparando..." : integration ? "Preparar endpoints" : "Criar a integração e continuar"}
          </Button>
        )}
        {step === "review" && (
          <Button onClick={() => create.mutate()} disabled={create.isPending || !included}>
            Criar {included} endpoint(s)
          </Button>
        )}
      </DialogFooter>

      <DialogHttpIntegration
        clientId={clientId}
        open={isCreatingIntegration}
        onOpenChange={setIsCreatingIntegration}
        initial={integrationInitial}
        onSaved={(created) => {
          setIntegration(created);
          suggest.mutate(created);
        }}
      />
    </>
  );
};
