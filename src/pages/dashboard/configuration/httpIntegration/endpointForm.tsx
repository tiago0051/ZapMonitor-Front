import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Plus, Trash2 } from "lucide-react";
import { useState, type FC, type ReactNode } from "react";
import {
  CONTACT_VARIABLES,
  fieldClassName,
  HTTP_METHODS,
  linesToMap,
  locationLabel,
  mapToLines,
  pdfSourceLabel,
  textareaClassName,
  typeLabel,
} from "./httpIntegrationUtils";

const Field: FC<{ label: string; hint?: ReactNode; children: ReactNode; className?: string }> = ({ label, hint, children, className }) => (
  <div className={`space-y-1.5 ${className ?? ""}`}>
    <Label>{label}</Label>
    {children}
    {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
  </div>
);

type ParameterExtra = { enumText: string; schemaText: string; schemaError: boolean };

const toExtra = (parameter: HttpEndpointParameter): ParameterExtra => ({
  enumText: (parameter.enum ?? []).join(", "),
  schemaText: parameter.schema ? JSON.stringify(parameter.schema, null, 2) : "",
  schemaError: false,
});

const isStructured = (type: HttpParameterType) => type === "ARRAY" || type === "OBJECT";

const SCHEMA_PLACEHOLDER = `{
  "type": "ARRAY",
  "items": {
    "type": "OBJECT",
    "properties": {
      "productId": { "type": "STRING", "description": "Id do produto" },
      "quantity": { "type": "INTEGER" }
    },
    "required": ["productId", "quantity"]
  }
}`;

type Props = {
  value: SaveHttpEndpointBody;
  onChange: (value: SaveHttpEndpointBody) => void;
  baseUrl?: string;
};

/** Campos do endpoint: o que a IA chama, os parâmetros que ela preenche e o que vai direto ao contato. */
export const EndpointForm: FC<Props> = ({ value, onChange, baseUrl }) => {
  const [queryText, setQueryText] = useState(() => mapToLines(value.fixedQuery));
  const [headersText, setHeadersText] = useState(() => mapToLines(value.fixedHeaders));
  const [aiFieldsText, setAiFieldsText] = useState(() => (value.outputs.aiFields ?? []).join(", "));
  // Texto dos valores aceitos e do formato de cada parâmetro (mesma ordem dos parâmetros)
  const [extras, setExtras] = useState<ParameterExtra[]>(() => value.parameters.map(toExtra));
  const setExtra = (index: number, changes: Partial<ParameterExtra>) =>
    setExtras((current) => current.map((extra, i) => (i === index ? { ...extra, ...changes } : extra)));
  const setSettings = (changes: Partial<HttpEndpointSettings>) => set({ settings: { ...(value.settings ?? {}), ...changes } });
  const set = (changes: Partial<SaveHttpEndpointBody>) => onChange({ ...value, ...changes });
  const setOutputs = (changes: Partial<HttpEndpointOutputs>) => set({ outputs: { ...value.outputs, ...changes } });
  const setParameter = (index: number, changes: Partial<HttpEndpointParameter>) =>
    set({ parameters: value.parameters.map((parameter, i) => (i === index ? { ...parameter, ...changes } : parameter)) });
  const pdf = value.outputs.pdf;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome">
          <Input
            value={value.name}
            onChange={(event) => set({ name: event.target.value })}
            placeholder="Segunda via do boleto"
            maxLength={120}
          />
        </Field>
        <Field label="Nome técnico (opcional)" hint="A função que a IA chama vira api_<nome>. Em branco, é gerado pelo nome.">
          <Input
            value={value.key ?? ""}
            onChange={(event) => set({ key: event.target.value })}
            placeholder="segunda_via_boleto"
            maxLength={40}
          />
        </Field>
      </div>

      <Field
        label="Quando a IA deve usar"
        hint="Diga quando chamar e o que pedir ao contato antes. Ex.: quando o cliente pedir a 2ª via; peça o CPF."
      >
        <textarea
          className={textareaClassName}
          value={value.description}
          onChange={(event) => set({ description: event.target.value })}
          maxLength={1000}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
        <Field label="Método">
          <select className={fieldClassName} value={value.method} onChange={(event) => set({ method: event.target.value })}>
            {HTTP_METHODS.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </select>
        </Field>
        <Field
          label="Caminho"
          hint={
            baseUrl
              ? `${baseUrl.replace(/\/+$/, "")}${value.path.startsWith("/") ? "" : "/"}${value.path}`
              : "Use {parametro} para valores no caminho."
          }
        >
          <Input value={value.path} onChange={(event) => set({ path: event.target.value })} placeholder="/clientes/{cpf}/boletos" />
        </Field>
      </div>

      <div className="space-y-2 rounded-lg border p-3">
        <div className="flex items-center justify-between">
          <div>
            <Label>Parâmetros que a IA preenche</Label>
            <p className="text-muted-foreground text-xs">
              A IA pede ao contato o que faltar antes de chamar. Use letras, números e _ nos nomes.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              set({ parameters: [...value.parameters, { name: "", location: "QUERY", type: "STRING", description: "", required: true }] });
              setExtras((current) => [...current, { enumText: "", schemaText: "", schemaError: false }]);
            }}
          >
            <Plus className="mr-1 h-4 w-4" /> Parâmetro
          </Button>
        </div>
        {value.parameters.length === 0 && <p className="text-muted-foreground text-xs">Nenhum parâmetro.</p>}
        {value.parameters.map((parameter, index) => (
          <div key={index} className="grid gap-2 rounded-md border p-2 sm:grid-cols-[1fr_110px_100px_auto_auto]">
            <Input placeholder="cpf" value={parameter.name} onChange={(event) => setParameter(index, { name: event.target.value })} />
            <select
              className={fieldClassName}
              value={parameter.location}
              onChange={(event) => setParameter(index, { location: event.target.value as HttpParameterLocation })}
            >
              {(Object.keys(locationLabel) as HttpParameterLocation[]).map((location) => (
                <option key={location} value={location}>
                  {locationLabel[location]}
                </option>
              ))}
            </select>
            <select
              className={fieldClassName}
              value={parameter.type}
              onChange={(event) => {
                const type = event.target.value as HttpParameterType;
                // Valores aceitos só em texto; formato só em lista/objeto
                setParameter(index, {
                  type,
                  enum: type === "STRING" ? parameter.enum : null,
                  schema: isStructured(type) ? parameter.schema : null,
                });
              }}
            >
              {(Object.keys(typeLabel) as HttpParameterType[]).map((type) => (
                <option key={type} value={type}>
                  {typeLabel[type]}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-sm">
              <Checkbox checked={parameter.required} onCheckedChange={(checked) => setParameter(index, { required: checked === true })} />
              Obrigatório
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remover parâmetro"
              onClick={() => {
                set({ parameters: value.parameters.filter((_, i) => i !== index) });
                setExtras((current) => current.filter((_, i) => i !== index));
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Input
              className="sm:col-span-5"
              placeholder="Explicação para a IA: CPF do cliente, só números"
              value={parameter.description}
              onChange={(event) => setParameter(index, { description: event.target.value })}
            />
            {parameter.type === "STRING" && (
              <Input
                className="sm:col-span-5"
                placeholder="Valores aceitos (opcional), separados por vírgula: PIX, CREDIT_CARD"
                value={extras[index]?.enumText ?? ""}
                onChange={(event) => {
                  setExtra(index, { enumText: event.target.value });
                  const values = event.target.value
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean);
                  setParameter(index, { enum: values.length ? values : null });
                }}
              />
            )}
            {isStructured(parameter.type) && (
              <div className="space-y-1 sm:col-span-5">
                <textarea
                  className={`${textareaClassName} min-h-28 font-mono text-xs`}
                  placeholder={SCHEMA_PLACEHOLDER}
                  value={extras[index]?.schemaText ?? ""}
                  onChange={(event) => {
                    const text = event.target.value;
                    if (!text.trim()) {
                      setExtra(index, { schemaText: text, schemaError: false });
                      setParameter(index, { schema: null });
                      return;
                    }
                    try {
                      const schema = JSON.parse(text) as HttpJsonSchema;
                      setExtra(index, { schemaText: text, schemaError: false });
                      setParameter(index, { schema });
                    } catch {
                      setExtra(index, { schemaText: text, schemaError: true });
                    }
                  }}
                />
                <p className={`text-xs ${extras[index]?.schemaError ? "text-destructive" : "text-muted-foreground"}`}>
                  {extras[index]?.schemaError
                    ? "JSON inválido: o formato salvo continua o anterior."
                    : `Formato que a IA monta, em JSON: type (STRING, NUMBER, INTEGER, BOOLEAN, ARRAY, OBJECT), description, enum, items (da lista), properties e required (do objeto).${parameter.type === "ARRAY" ? " Sem formato, é uma lista de textos." : ""}`}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer text-sm font-medium">Query, headers, corpo e segurança da chamada</summary>
        <div className="mt-3 space-y-3">
          <p className="text-muted-foreground text-xs">
            Aceitam {"{{parametro}}"} e as variáveis do contato da conversa:{" "}
            {CONTACT_VARIABLES.map((name) => `{{contato.${name}}}`).join(", ")}. Com "contato." o valor é sempre o da conversa, mesmo que a
            IA mande outro.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Query fixa" hint='Uma por linha: "nome: valor".'>
              <textarea
                className={`${textareaClassName} font-mono text-xs`}
                value={queryText}
                onChange={(event) => {
                  setQueryText(event.target.value);
                  set({ fixedQuery: linesToMap(event.target.value) });
                }}
                placeholder="telefone: {{contato.telefone_digitos}}"
              />
            </Field>
            <Field label="Headers fixos do endpoint" hint='Uma por linha: "nome: valor".'>
              <textarea
                className={`${textareaClassName} font-mono text-xs`}
                value={headersText}
                onChange={(event) => {
                  setHeadersText(event.target.value);
                  set({ fixedHeaders: linesToMap(event.target.value) });
                }}
              />
            </Field>
          </div>
          {value.method !== "GET" && (
            <Field
              label="Corpo JSON modelo (opcional)"
              hint='Sem modelo, o corpo é montado com os parâmetros "Corpo". "{{valor}}" sozinho mantém o número.'
            >
              <textarea
                className={`${textareaClassName} min-h-28 font-mono text-xs`}
                value={value.bodyTemplate ?? ""}
                onChange={(event) => set({ bodyTemplate: event.target.value || null })}
                placeholder={'{\n  "cpf": "{{cpf}}",\n  "telefone": "{{contato.telefone_digitos}}"\n}'}
              />
            </Field>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Header de idempotência (opcional)"
              hint="Ex.: Idempotency-Key. A mesma conversa pedindo a mesma coisa manda a mesma chave, e a API não duplica o pedido."
            >
              <Input
                value={value.settings?.idempotencyHeader ?? ""}
                onChange={(event) => setSettings({ idempotencyHeader: event.target.value || null })}
                placeholder="Idempotency-Key"
                maxLength={100}
              />
            </Field>
            <label className="flex items-start gap-2 pt-6 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={!!value.settings?.requiresContact}
                onCheckedChange={(checked) => setSettings({ requiresContact: checked === true })}
              />
              <span>
                Só chamar numa conversa com o contato
                <span className="text-muted-foreground block text-xs">
                  Para pedidos e consultas no telefone do contato. Na simulação, a chamada é só descrita.
                </span>
              </span>
            </label>
          </div>
        </div>
      </details>

      <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
        <div className="flex items-start gap-2">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <Label>O que vai direto para o contato</Label>
            <p className="text-muted-foreground text-xs">
              Depois da resposta da IA, o sistema envia o PDF como documento e cada código numa mensagem separada, para copiar com um toque.
              A IA não digita os códigos. Caminhos como "data.boleto.linhaDigitavel" ou "boletos[0].pix".
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="PDF do boleto">
            <select
              className={fieldClassName}
              value={pdf?.source ?? ""}
              onChange={(event) =>
                setOutputs({
                  pdf: event.target.value
                    ? { source: event.target.value as HttpPdfSource, field: pdf?.field ?? "", fileName: pdf?.fileName ?? "Boleto.pdf" }
                    : null,
                })
              }
            >
              <option value="">Não envia PDF</option>
              {(Object.keys(pdfSourceLabel) as HttpPdfSource[]).map((source) => (
                <option key={source} value={source}>
                  {pdfSourceLabel[source]}
                </option>
              ))}
            </select>
          </Field>
          {pdf && pdf.source !== "RESPONSE" && (
            <Field label={pdf.source === "URL_FIELD" ? "Campo com o link" : "Campo com o base64"}>
              <Input
                value={pdf.field ?? ""}
                onChange={(event) => setOutputs({ pdf: { ...pdf, field: event.target.value } })}
                placeholder="boleto.urlPdf"
              />
            </Field>
          )}
          {pdf && (
            <Field label="Nome do arquivo" hint="Aceita {{parametro}}.">
              <Input
                value={pdf.fileName ?? ""}
                onChange={(event) => setOutputs({ pdf: { ...pdf, fileName: event.target.value } })}
                placeholder="Boleto-{{contrato}}.pdf"
              />
            </Field>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Campo da linha digitável">
            <Input
              value={value.outputs.digitableLine ?? ""}
              onChange={(event) => setOutputs({ digitableLine: event.target.value })}
              placeholder="boleto.linhaDigitavel"
            />
          </Field>
          <Field label="Campo do Pix copia e cola">
            <Input
              value={value.outputs.pixCode ?? ""}
              onChange={(event) => setOutputs({ pixCode: event.target.value })}
              placeholder="pix.copiaECola"
            />
          </Field>
        </div>
        <Field
          label="Campos que a IA lê (opcional)"
          hint="Separados por vírgula (ex.: valor, vencimento, situacao). Em branco, a IA lê a resposta inteira."
        >
          <Input
            value={aiFieldsText}
            onChange={(event) => {
              setAiFieldsText(event.target.value);
              setOutputs({
                aiFields: event.target.value
                  .split(",")
                  .map((field) => field.trim())
                  .filter(Boolean),
              });
            }}
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={value.enabled !== false} onCheckedChange={(checked) => set({ enabled: checked === true })} />
        Endpoint ligado (desligado, nenhum agente chama)
      </label>
    </div>
  );
};
