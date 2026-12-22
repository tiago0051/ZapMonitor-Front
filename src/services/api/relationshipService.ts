import api from "./api";

const base = (clientId: string) => `/client/${clientId}/agency/relationship`;

export const relationshipService = {
  findOverview: async (clientId: string): Promise<RelationshipOverview> => (await api.get(base(clientId))).data,

  learn: async (clientId: string): Promise<RelationshipInsight<RelationshipLearningData>> =>
    (await api.post(`${base(clientId)}/learning`)).data,

  scoreTeam: async (clientId: string): Promise<RelationshipInsight<RelationshipAttendantData>[]> =>
    (await api.post(`${base(clientId)}/attendants`)).data,

  startScriptTest: async (
    clientId: string,
    body: { scriptId: string; stages: SalesScriptStage[]; notes: string | null; reason?: string | null },
  ): Promise<SalesScriptTest> => (await api.post(`${base(clientId)}/script-tests`, body)).data,

  adoptScriptTest: async (clientId: string, id: string): Promise<SalesScriptTest> =>
    (await api.post(`${base(clientId)}/script-tests/${id}/adopt`)).data,

  cancelScriptTest: async (clientId: string, id: string): Promise<SalesScriptTest> =>
    (await api.post(`${base(clientId)}/script-tests/${id}/cancel`)).data,

  findRescue: async (clientId: string, configurationId: string | null): Promise<RelationshipRescueGroup[]> =>
    (await api.get(`${base(clientId)}/rescue`, { params: configurationId ? { configurationId } : undefined })).data,
};
