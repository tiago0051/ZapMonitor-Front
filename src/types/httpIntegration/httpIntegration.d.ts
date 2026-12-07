// Integrações HTTP: APIs da empresa que os agentes de IA chamam (boleto em PDF, linha digitável, Pix copia e cola, consultas)

type HttpIntegrationAuthType = "NONE" | "API_KEY" | "BEARER" | "BASIC" | "LOGIN";
type HttpParameterLocation = "PATH" | "QUERY" | "BODY" | "HEADER";
type HttpParameterType = "STRING" | "NUMBER" | "INTEGER" | "BOOLEAN";
type HttpPdfSource = "RESPONSE" | "URL_FIELD" | "BASE64_FIELD";
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type HttpNameValue = { name: string; value: string };

type HttpLoginConfig = {
  url: string;
  method: "POST" | "PUT" | "GET";
  contentType: "JSON" | "FORM";
  body?: string;
  tokenPath: string;
  expiresInPath?: string | null;
  ttlMinutes?: number | null;
  location: "HEADER" | "QUERY";
  name: string;
  prefix: string;
};

type HttpAuthConfig = {
  keyLocation?: "HEADER" | "QUERY";
  keyName?: string;
  keyValue?: string;
  token?: string;
  username?: string;
  password?: string;
  login?: HttpLoginConfig | null;
};

// Segredos nunca voltam do servidor: só se estão preenchidos
type HttpAuthConfigView = Omit<HttpAuthConfig, "keyValue" | "token" | "password"> & {
  secrets: { keyValue: boolean; token: boolean; password: boolean };
};

type HttpEndpointParameter = {
  name: string;
  location: HttpParameterLocation;
  type: HttpParameterType;
  description: string;
  required: boolean;
};

type HttpEndpointOutputs = {
  pdf?: { source: HttpPdfSource; field?: string | null; fileName?: string | null } | null;
  digitableLine?: string | null;
  pixCode?: string | null;
  aiFields?: string[] | null;
};

type HttpIntegrationEndpoint = {
  id: string;
  integrationId: string;
  key: string;
  name: string;
  description: string;
  method: HttpMethod;
  path: string;
  parameters: HttpEndpointParameter[];
  fixedQuery: Record<string, string>;
  fixedHeaders: Record<string, string>;
  bodyTemplate: string | null;
  outputs: HttpEndpointOutputs;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

type HttpIntegration = {
  id: string;
  name: string;
  description: string | null;
  baseUrl: string;
  authType: HttpIntegrationAuthType;
  authConfig: HttpAuthConfigView;
  headers: HttpNameValue[];
  timeoutSeconds: number;
  tokenExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  endpoints: HttpIntegrationEndpoint[];
};

type SaveHttpIntegrationBody = {
  name: string;
  description?: string | null;
  baseUrl: string;
  authType: HttpIntegrationAuthType;
  authConfig: HttpAuthConfig;
  headers: HttpNameValue[];
  timeoutSeconds?: number;
};

type SaveHttpEndpointBody = {
  key?: string;
  name: string;
  description: string;
  method: string;
  path: string;
  parameters: HttpEndpointParameter[];
  fixedQuery?: Record<string, string>;
  fixedHeaders?: Record<string, string>;
  bodyTemplate?: string | null;
  outputs: HttpEndpointOutputs;
  enabled?: boolean;
};

type HttpTestContact = { nome?: string; telefone?: string; documento?: string; email?: string };

type HttpEndpointTestResult = {
  ok: boolean;
  status: number | null;
  durationMs: number;
  error: string | null;
  request: { method: string; url: string };
  aiData: unknown;
  responsePreview: string | null;
  deliveries: { kind: "DOCUMENT" | "DIGITABLE_LINE" | "PIX"; fileName: string | null; size: number | null; text: string | null }[];
};

type HttpIntegrationCall = {
  id: string;
  endpointId: string | null;
  source: "AGENT" | "TEST" | "SIMULATION";
  serviceId: string | null;
  contactId: string | null;
  method: string;
  url: string;
  status: number | null;
  success: boolean;
  durationMs: number;
  error: string | null;
  requestBody: string | null;
  responseBody: string | null;
  deliveries: { kind: string; fileName?: string; size?: number; text?: string }[] | null;
  createdAt: string;
};

type OpenApiPreview = {
  title: string;
  version: string;
  baseUrl: string | null;
  security: { name: string; authType: HttpIntegrationAuthType; keyLocation?: "HEADER" | "QUERY"; keyName?: string; description: string }[];
  operations: { id: string; method: string; path: string; summary: string; tags: string[]; respondsPdf: boolean }[];
};

type OpenApiSource = { spec?: string; url?: string };

type HttpIntegrationToolEndpoint = {
  id: string;
  name: string;
  method: string;
  path: string;
  description: string;
  enabled: boolean;
  // "PDF", "Linha digitável", "Pix copia e cola"
  delivers: string[];
};

type HttpIntegrationTool = {
  enabled: boolean;
  endpointIds: string[];
  integrations: { id: string; name: string; endpoints: HttpIntegrationToolEndpoint[] }[];
};
