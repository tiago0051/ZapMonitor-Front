import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { httpIntegrationService } from "@/services/api/httpIntegrationService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState, type FC, type ReactNode } from "react";
import { toast } from "sonner";
import { authTypeLabel, fieldClassName, textareaClassName } from "./httpIntegrationUtils";

type Props = {
  clientId: string;
  integration?: HttpIntegration;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Valores vindos do OpenAPI (URL base e autenticação sugerida)
  initial?: Partial<SaveHttpIntegrationBody>;
  onSaved?: (integration: HttpIntegration) => void;
};

const DEFAULT_LOGIN: HttpLoginConfig = {
  url: "/auth/login",
  method: "POST",
  contentType: "JSON",
  body: '{\n  "usuario": "{{usuario}}",\n  "senha": "{{senha}}"\n}',
  tokenPath: "access_token",
  expiresInPath: "expires_in",
  ttlMinutes: 50,
  location: "HEADER",
  name: "Authorization",
  prefix: "Bearer ",
};

const Field: FC<{ label: string; hint?: ReactNode; children: ReactNode; className?: string }> = ({ label, hint, children, className }) => (
  <div className={`space-y-1.5 ${className ?? ""}`}>
    <Label>{label}</Label>
    {children}
    {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
  </div>
);

/** Cria ou edita a integração: URL base, autenticação e headers fixos. Segredo em branco na edição mantém o salvo. */
export const DialogHttpIntegration: FC<Props> = (props) => (
  <Dialog open={props.open} onOpenChange={props.onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
      {/* O conteúdo desmonta ao fechar: cada abertura começa da integração salva */}
      <IntegrationDialogBody {...props} />
    </DialogContent>
  </Dialog>
);

const IntegrationDialogBody: FC<Props> = ({ clientId, integration, onOpenChange, initial, onSaved }) => {
  const queryClient = useQueryClient();
  const source = integration ?? initial;
  const savedConfig = (integration?.authConfig ?? initial?.authConfig ?? {}) as HttpAuthConfig;
  const [name, setName] = useState(source?.name ?? "");
  const [description, setDescription] = useState(source?.description ?? "");
  const [baseUrl, setBaseUrl] = useState(source?.baseUrl ?? "");
  const [authType, setAuthType] = useState<HttpIntegrationAuthType>(source?.authType ?? "NONE");
  // Segredos começam em branco: em branco na edição mantém o salvo
  const [auth, setAuth] = useState<HttpAuthConfig>({
    keyLocation: savedConfig.keyLocation ?? "HEADER",
    keyName: savedConfig.keyName ?? "X-API-Key",
    username: savedConfig.username ?? "",
    keyValue: "",
    token: "",
    password: "",
  });
  const [login, setLogin] = useState<HttpLoginConfig>({ ...DEFAULT_LOGIN, ...(savedConfig.login ?? {}) });
  const [headers, setHeaders] = useState<HttpNameValue[]>(source?.headers ?? []);
  const [timeoutSeconds, setTimeoutSeconds] = useState(source?.timeoutSeconds ?? 20);
  const [aiInstructions, setAiInstructions] = useState(source?.aiInstructions ?? "");
  const secrets = integration?.authConfig.secrets;

  const save = useMutation({
    mutationFn: (body: SaveHttpIntegrationBody) =>
      integration
        ? httpIntegrationService.update({ params: { clientId, integrationId: integration.id }, body })
        : httpIntegrationService.create({ params: { clientId }, body }),
    onError: requestErrorHandling,
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["httpIntegrations", clientId] });
      queryClient.invalidateQueries({ queryKey: ["aiAgentTool"] });
      toast.success(integration ? "Integração salva" : "Integração criada. Agora cadastre os endpoints.");
      onOpenChange(false);
      onSaved?.(saved);
    },
  });

  const submit = () => {
    if (!name.trim() || !baseUrl.trim()) {
      toast.error("Informe o nome e a URL base");
      return;
    }
    const authConfig: HttpAuthConfig =
      authType === "API_KEY"
        ? { keyLocation: auth.keyLocation, keyName: auth.keyName, keyValue: auth.keyValue }
        : authType === "BEARER"
          ? { token: auth.token }
          : authType === "BASIC"
            ? { username: auth.username, password: auth.password }
            : authType === "LOGIN"
              ? { username: auth.username, password: auth.password, login }
              : {};
    save.mutate({
      name: name.trim(),
      description: description.trim() || null,
      baseUrl: baseUrl.trim(),
      authType,
      authConfig,
      headers: headers.filter((header) => header.name.trim()),
      timeoutSeconds,
      aiInstructions: aiInstructions.trim() || null,
    });
  };

  const secretHint = (saved: boolean | undefined) => (saved ? "Salvo. Deixe em branco para manter." : undefined);
  const setLoginField = <K extends keyof HttpLoginConfig>(key: K, value: HttpLoginConfig[K]) =>
    setLogin((current) => ({ ...current, [key]: value }));

  return (
    <>
      <DialogHeader>
        <DialogTitle>{integration ? `Editar ${integration.name}` : "Nova integração HTTP"}</DialogTitle>
        <DialogDescription>
          A API da empresa que os agentes de IA vão chamar (ex.: sistema de cobrança para mandar boleto e Pix). Chaves, tokens e senhas
          ficam criptografados e nunca aparecem de novo na tela.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Sistema de cobrança" maxLength={120} />
          </Field>
          <Field label="Tempo máximo de resposta (segundos)">
            <Input
              type="number"
              min={5}
              max={60}
              value={timeoutSeconds}
              onChange={(event) => setTimeoutSeconds(Number(event.target.value) || 20)}
            />
          </Field>
        </div>
        <Field label="URL base" hint="Os endpoints são somados a ela. Só endereços públicos (http ou https).">
          <Input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.empresa.com.br/v1" />
        </Field>
        <Field label="Descrição (opcional)">
          <Input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} />
        </Field>

        <div className="space-y-3 rounded-lg border p-3">
          <Field label="Autenticação">
            <select
              className={fieldClassName}
              value={authType}
              onChange={(event) => setAuthType(event.target.value as HttpIntegrationAuthType)}
            >
              {(Object.keys(authTypeLabel) as HttpIntegrationAuthType[]).map((type) => (
                <option key={type} value={type}>
                  {authTypeLabel[type]}
                </option>
              ))}
            </select>
          </Field>

          {authType === "API_KEY" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Enviar em">
                <select
                  className={fieldClassName}
                  value={auth.keyLocation}
                  onChange={(event) => setAuth({ ...auth, keyLocation: event.target.value as "HEADER" | "QUERY" })}
                >
                  <option value="HEADER">Header</option>
                  <option value="QUERY">Query</option>
                </select>
              </Field>
              <Field label="Nome">
                <Input value={auth.keyName ?? ""} onChange={(event) => setAuth({ ...auth, keyName: event.target.value })} />
              </Field>
              <Field label="Chave" hint={secretHint(secrets?.keyValue)}>
                <Input
                  type="password"
                  autoComplete="off"
                  value={auth.keyValue ?? ""}
                  onChange={(event) => setAuth({ ...auth, keyValue: event.target.value })}
                />
              </Field>
            </div>
          )}

          {authType === "BEARER" && (
            <Field label="Token" hint={secretHint(secrets?.token) ?? 'Vai como "Authorization: Bearer <token>".'}>
              <Input
                type="password"
                autoComplete="off"
                value={auth.token ?? ""}
                onChange={(event) => setAuth({ ...auth, token: event.target.value })}
              />
            </Field>
          )}

          {(authType === "BASIC" || authType === "LOGIN") && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Usuário">
                <Input
                  autoComplete="off"
                  value={auth.username ?? ""}
                  onChange={(event) => setAuth({ ...auth, username: event.target.value })}
                />
              </Field>
              <Field label="Senha" hint={secretHint(secrets?.password)}>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={auth.password ?? ""}
                  onChange={(event) => setAuth({ ...auth, password: event.target.value })}
                />
              </Field>
            </div>
          )}

          {authType === "LOGIN" && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[110px_1fr_120px]">
                <Field label="Método">
                  <select
                    className={fieldClassName}
                    value={login.method}
                    onChange={(event) => setLoginField("method", event.target.value as HttpLoginConfig["method"])}
                  >
                    <option>POST</option>
                    <option>PUT</option>
                    <option>GET</option>
                  </select>
                </Field>
                <Field label="Endereço do login" hint="Relativo à URL base ou completo.">
                  <Input value={login.url} onChange={(event) => setLoginField("url", event.target.value)} />
                </Field>
                <Field label="Formato">
                  <select
                    className={fieldClassName}
                    value={login.contentType}
                    onChange={(event) => setLoginField("contentType", event.target.value as "JSON" | "FORM")}
                  >
                    <option value="JSON">JSON</option>
                    <option value="FORM">Formulário</option>
                  </select>
                </Field>
              </div>
              {login.method !== "GET" && (
                <Field label="Corpo do login" hint="{{usuario}} e {{senha}} viram os valores acima.">
                  <textarea
                    className={`${textareaClassName} font-mono text-xs`}
                    value={login.body ?? ""}
                    onChange={(event) => setLoginField("body", event.target.value)}
                  />
                </Field>
              )}
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Token na resposta" hint='Ex.: "access_token" ou "data.token".'>
                  <Input value={login.tokenPath} onChange={(event) => setLoginField("tokenPath", event.target.value)} />
                </Field>
                <Field label="Validade na resposta (s)" hint="Opcional.">
                  <Input value={login.expiresInPath ?? ""} onChange={(event) => setLoginField("expiresInPath", event.target.value)} />
                </Field>
                <Field label="Senão, vale por (min)">
                  <Input
                    type="number"
                    min={1}
                    value={login.ttlMinutes ?? ""}
                    onChange={(event) => setLoginField("ttlMinutes", event.target.value ? Number(event.target.value) : null)}
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Enviar o token em">
                  <select
                    className={fieldClassName}
                    value={login.location}
                    onChange={(event) => setLoginField("location", event.target.value as "HEADER" | "QUERY")}
                  >
                    <option value="HEADER">Header</option>
                    <option value="QUERY">Query</option>
                  </select>
                </Field>
                <Field label="Nome">
                  <Input value={login.name} onChange={(event) => setLoginField("name", event.target.value)} />
                </Field>
                <Field label="Antes do token">
                  <Input value={login.prefix} onChange={(event) => setLoginField("prefix", event.target.value)} placeholder="Bearer " />
                </Field>
              </div>
              <p className="text-muted-foreground text-xs">
                O token fica guardado até vencer. Se a API responder 401, o login é feito de novo e a chamada é repetida.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Headers fixos</Label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setHeaders([...headers, { name: "", value: "" }])}>
              <Plus className="mr-1 h-4 w-4" /> Header
            </Button>
          </div>
          {headers.length === 0 && <p className="text-muted-foreground text-xs">Nenhum. Não coloque segredos aqui; use a autenticação.</p>}
          {headers.map((header, index) => (
            <div key={index} className="flex gap-2">
              <Input
                placeholder="Nome"
                value={header.name}
                onChange={(event) => setHeaders(headers.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)))}
              />
              <Input
                placeholder="Valor"
                value={header.value}
                onChange={(event) => setHeaders(headers.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)))}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remover header"
                onClick={() => setHeaders(headers.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Field
          label="Regras para a IA (opcional)"
          hint="Valem para todos os agentes que usam esta integração, somadas às instruções de cada agente. Ex.: confirme o valor antes de gerar o boleto."
        >
          <textarea
            className={`${textareaClassName} min-h-24`}
            value={aiInstructions}
            onChange={(event) => setAiInstructions(event.target.value)}
            maxLength={4000}
          />
        </Field>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button onClick={submit} disabled={save.isPending}>
          Salvar
        </Button>
      </DialogFooter>
    </>
  );
};
