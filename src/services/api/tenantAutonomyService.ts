import api from "./api";

/** Mandato autônomo da empresa: artes da IA e anúncios sem aprovação. */
export const tenantAutonomyService = {
  find: async (clientId: string): Promise<TenantAutonomy> => {
    const response = await api.get<TenantAutonomy>(`/client/${clientId}/autonomy`);
    return response.data;
  },

  save: async (clientId: string, body: { enabled: boolean; acceptTerms?: boolean }): Promise<TenantAutonomy> => {
    const response = await api.put<TenantAutonomy>(`/client/${clientId}/autonomy`, body);
    return response.data;
  },
};
