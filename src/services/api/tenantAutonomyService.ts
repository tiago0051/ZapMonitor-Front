import api from "./api";

/** Modo da agência: semi-autônomo (desligado) ou autônomo (ligado), com as regras da aprovação autônoma. */
export const tenantAutonomyService = {
  find: async (clientId: string): Promise<TenantAutonomy> => {
    const response = await api.get<TenantAutonomy>(`/client/${clientId}/autonomy`);
    return response.data;
  },

  /** Últimas decisões das regras de autonomia (histórico do maestro). */
  findDecisions: async (clientId: string): Promise<AutonomyDecision[]> => {
    const response = await api.get<AutonomyDecision[]>(`/client/${clientId}/autonomy/decisions`);
    return response.data;
  },

  save: async (clientId: string, body: { enabled: boolean; acceptTerms?: boolean }): Promise<TenantAutonomy> => {
    const response = await api.put<TenantAutonomy>(`/client/${clientId}/autonomy`, body);
    return response.data;
  },

  /** Libera ou trava a IA de criar e religar campanhas sem aprovação. */
  saveNewCampaigns: async (clientId: string, body: { allowed: boolean; acceptTerms?: boolean }): Promise<TenantAutonomy> => {
    const response = await api.put<TenantAutonomy>(`/client/${clientId}/autonomy/new-campaigns`, body);
    return response.data;
  },
};
