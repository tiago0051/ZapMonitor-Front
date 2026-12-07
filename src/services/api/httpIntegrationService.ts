import api from "./api";

type ClientParams = { params: { clientId: string } };
type IntegrationParams = { params: { clientId: string; integrationId: string } };
type EndpointParams = { params: { clientId: string; integrationId: string; endpointId: string } };

const base = (clientId: string) => `/client/${clientId}/http-integrations`;

export const httpIntegrationService = {
  findAll: async ({ params }: ClientParams): Promise<HttpIntegration[]> => {
    const response = await api.get<HttpIntegration[]>(base(params.clientId));
    return response.data;
  },

  create: async ({ params, body }: ClientParams & { body: SaveHttpIntegrationBody }): Promise<HttpIntegration> => {
    const response = await api.post<HttpIntegration>(base(params.clientId), body);
    return response.data;
  },

  update: async ({ params, body }: IntegrationParams & { body: SaveHttpIntegrationBody }): Promise<HttpIntegration> => {
    const response = await api.put<HttpIntegration>(`${base(params.clientId)}/${params.integrationId}`, body);
    return response.data;
  },

  findPresets: async ({ params }: ClientParams): Promise<HttpIntegrationPreset[]> => {
    const response = await api.get<HttpIntegrationPreset[]>(`${base(params.clientId)}/presets`);
    return response.data;
  },

  createFromPreset: async ({
    params,
    body,
  }: { params: { clientId: string; preset: string } } & {
    body: { baseUrl: string; token: string; name?: string };
  }): Promise<HttpIntegration> => {
    const response = await api.post<HttpIntegration>(`${base(params.clientId)}/presets/${params.preset}`, body);
    return response.data;
  },

  delete: async ({ params }: IntegrationParams): Promise<void> => {
    await api.delete(`${base(params.clientId)}/${params.integrationId}`);
  },

  testLogin: async ({ params }: IntegrationParams): Promise<{ expiresAt: string }> => {
    const response = await api.post<{ expiresAt: string }>(`${base(params.clientId)}/${params.integrationId}/login/test`);
    return response.data;
  },

  findCalls: async ({ params }: IntegrationParams): Promise<HttpIntegrationCall[]> => {
    const response = await api.get<HttpIntegrationCall[]>(`${base(params.clientId)}/${params.integrationId}/calls`, {
      params: { limit: 50 },
    });
    return response.data;
  },

  createEndpoint: async ({ params, body }: IntegrationParams & { body: SaveHttpEndpointBody }): Promise<HttpIntegrationEndpoint> => {
    const response = await api.post<HttpIntegrationEndpoint>(`${base(params.clientId)}/${params.integrationId}/endpoints`, body);
    return response.data;
  },

  createEndpoints: async ({
    params,
    body,
  }: IntegrationParams & { body: { endpoints: SaveHttpEndpointBody[] } }): Promise<HttpIntegrationEndpoint[]> => {
    const response = await api.post<HttpIntegrationEndpoint[]>(`${base(params.clientId)}/${params.integrationId}/endpoints/batch`, body);
    return response.data;
  },

  updateEndpoint: async ({ params, body }: EndpointParams & { body: SaveHttpEndpointBody }): Promise<HttpIntegrationEndpoint> => {
    const response = await api.put<HttpIntegrationEndpoint>(
      `${base(params.clientId)}/${params.integrationId}/endpoints/${params.endpointId}`,
      body,
    );
    return response.data;
  },

  deleteEndpoint: async ({ params }: EndpointParams): Promise<void> => {
    await api.delete(`${base(params.clientId)}/${params.integrationId}/endpoints/${params.endpointId}`);
  },

  testEndpoint: async ({
    params,
    body,
  }: EndpointParams & { body: { args: Record<string, unknown>; contact?: HttpTestContact } }): Promise<HttpEndpointTestResult> => {
    const response = await api.post<HttpEndpointTestResult>(
      `${base(params.clientId)}/${params.integrationId}/endpoints/${params.endpointId}/test`,
      body,
    );
    return response.data;
  },

  previewOpenApi: async ({ params, body }: ClientParams & { body: OpenApiSource }): Promise<OpenApiPreview> => {
    const response = await api.post<OpenApiPreview>(`${base(params.clientId)}/openapi/preview`, body);
    return response.data;
  },

  suggestEndpoints: async ({
    params,
    body,
  }: IntegrationParams & { body: OpenApiSource & { operations: string[]; goal?: string } }): Promise<{
    aiUsed: boolean;
    endpoints: SaveHttpEndpointBody[];
  }> => {
    const response = await api.post<{ aiUsed: boolean; endpoints: SaveHttpEndpointBody[] }>(
      `${base(params.clientId)}/${params.integrationId}/openapi/suggest`,
      body,
    );
    return response.data;
  },

  findAgentTool: async ({ params }: { params: { clientId: string; aiAgentId: string } }): Promise<HttpIntegrationTool> => {
    const response = await api.get<HttpIntegrationTool>(`/client/${params.clientId}/ai-agent/${params.aiAgentId}/tool/http-integrations`);
    return response.data;
  },

  saveAgentTool: async ({
    params,
    body,
  }: {
    params: { clientId: string; aiAgentId: string };
    body: { enabled: boolean; endpointIds: string[]; fixedArgs: HttpFixedArgs };
  }): Promise<HttpIntegrationTool> => {
    const response = await api.put<HttpIntegrationTool>(
      `/client/${params.clientId}/ai-agent/${params.aiAgentId}/tool/http-integrations`,
      body,
    );
    return response.data;
  },
};
