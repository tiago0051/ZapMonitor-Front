import api from "./api";

/** Entrada sem implantador (o7): criar a própria empresa, "Falar com a gente", fila do cadastro e configurações do dono. */
export const signupService = {
  findStatus: async (): Promise<SignupStatus> => {
    const response = await api.get("/signup");
    return response.data;
  },
  createCompany: async (body: { companyName: string; whatsapp: string }): Promise<SignupCompany> => {
    const response = await api.post("/signup/company", body);
    return response.data;
  },
  /** Responde mesmo com o plano vencido, para a tela de bloqueio mostrar o contato. */
  findPlanContact: async (clientId: string): Promise<ClientPlanContact> => {
    const response = await api.get(`/signup/clients/${clientId}/contact`);
    return response.data;
  },
  findQueue: async (): Promise<SignupQueueItem[]> => {
    const response = await api.get("/implanter/signups");
    return response.data;
  },
  claim: async (clientId: string): Promise<void> => {
    await api.post(`/implanter/signups/${clientId}/claim`);
  },
  findSettings: async (): Promise<SignupSettings> => {
    const response = await api.get("/owner/signup-settings");
    return response.data;
  },
  saveSettings: async (body: SaveSignupSettingsBody): Promise<SignupSettings> => {
    const response = await api.put("/owner/signup-settings", body);
    return response.data;
  },
};
