export const fieldClassName =
  "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50";

export const textareaClassName =
  "border-input dark:bg-input/30 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50";

export const authTypeLabel: Record<HttpIntegrationAuthType, string> = {
  NONE: "Sem autenticação",
  API_KEY: "Chave da API (header ou query)",
  BEARER: "Token Bearer fixo",
  BASIC: "Usuário e senha (Basic)",
  LOGIN: "Login que devolve token",
};

export const locationLabel: Record<HttpParameterLocation, string> = {
  PATH: "Caminho",
  QUERY: "Query",
  BODY: "Corpo",
  HEADER: "Header",
};

export const typeLabel: Record<HttpParameterType, string> = {
  STRING: "Texto",
  NUMBER: "Número",
  INTEGER: "Inteiro",
  BOOLEAN: "Sim/não",
  ARRAY: "Lista",
  OBJECT: "Objeto",
};

export const pdfSourceLabel: Record<HttpPdfSource, string> = {
  RESPONSE: "A resposta é o próprio PDF",
  URL_FIELD: "Campo da resposta com o link do PDF",
  BASE64_FIELD: "Campo da resposta com o PDF em base64",
};

export const EMPTY_ENDPOINT: SaveHttpEndpointBody = {
  key: "",
  name: "",
  description: "",
  method: "GET",
  path: "/",
  parameters: [],
  fixedQuery: {},
  fixedHeaders: {},
  bodyTemplate: null,
  outputs: { pdf: null, digitableLine: null, pixCode: null, aiFields: [] },
  settings: { idempotencyHeader: null, requiresContact: false },
  enabled: true,
};

export const HTTP_METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export const methodClassName: Record<string, string> = {
  GET: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  POST: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  PUT: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  PATCH: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  DELETE: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
};

/** "PDF", "Linha digitável", "Pix copia e cola" que o endpoint manda ao contato. */
export function deliveriesOf(outputs: HttpEndpointOutputs): string[] {
  return [
    ...(outputs.pdf ? ["PDF"] : []),
    ...(outputs.digitableLine ? ["Linha digitável"] : []),
    ...(outputs.pixCode ? ["Pix copia e cola"] : []),
  ];
}

/** Lista "nome: valor" (uma por linha) ↔ objeto. */
export function mapToLines(map: Record<string, string> | null | undefined): string {
  return Object.entries(map ?? {})
    .map(([name, value]) => `${name}: ${value}`)
    .join("\n");
}

export function linesToMap(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const index = line.indexOf(":");
    if (index <= 0) continue;
    const name = line.slice(0, index).trim();
    if (name) result[name] = line.slice(index + 1).trim();
  }
  return result;
}

export function endpointToBody(endpoint: HttpIntegrationEndpoint): SaveHttpEndpointBody {
  return {
    key: endpoint.key,
    name: endpoint.name,
    description: endpoint.description,
    method: endpoint.method,
    path: endpoint.path,
    parameters: endpoint.parameters,
    fixedQuery: endpoint.fixedQuery,
    fixedHeaders: endpoint.fixedHeaders,
    bodyTemplate: endpoint.bodyTemplate,
    outputs: endpoint.outputs,
    settings: endpoint.settings,
    enabled: endpoint.enabled,
  };
}

/** Variáveis do contato aceitas nos modelos ({{contato.x}} é sempre o da conversa; a IA não troca). */
export const CONTACT_VARIABLES = ["nome", "primeiro_nome", "telefone", "telefone_digitos", "email", "documento", "contato_id"];
