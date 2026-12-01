import api from "./api";

const base = (clientId: string) => `/client/${clientId}/whatsapp`;

export const whatsappContactBlockService = {
  findBlocked: async (
    clientId: string,
    queries: { page?: number; take?: number; search?: string },
  ): Promise<{ total: number; page: number; take: number; items: WhatsappContactBlock[] }> => {
    const response = await api.get(`${base(clientId)}/blocked`, { params: queries });
    return response.data;
  },

  blockByPhone: async (clientId: string, body: { phoneNumber: string; reason?: string }): Promise<WhatsappContactBlock> => {
    const response = await api.post(`${base(clientId)}/blocked`, body);
    return response.data;
  },

  block: async (clientId: string, contactId: string, reason?: string): Promise<WhatsappContactBlock> => {
    const response = await api.post(`${base(clientId)}/contact/${contactId}/block`, { reason: reason?.trim() || undefined });
    return response.data;
  },

  unblock: async (clientId: string, contactId: string): Promise<WhatsappContactBlock> => {
    const response = await api.delete(`${base(clientId)}/contact/${contactId}/block`);
    return response.data;
  },
};
