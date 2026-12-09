import api from "./api";

type AccountParams = { params: { clientId: string; accountId: string } };
type ItemParams = { params: { clientId: string; accountId: string; itemId: string } };

const base = (clientId: string, accountId: string) => `/client/${clientId}/meta-ads/account/${accountId}`;

/** Tráfego autônomo: mandato da conta, diário e banco de criativos aprovados. */
export const adAutonomyService = {
  findMandate: async ({ params }: AccountParams): Promise<AdMandate> => {
    const response = await api.get<AdMandate>(`${base(params.clientId, params.accountId)}/autonomy`);
    return response.data;
  },

  saveMandate: async ({ params, body }: AccountParams & { body: SaveAdMandateBody }): Promise<AdMandate> => {
    const response = await api.put<AdMandate>(`${base(params.clientId, params.accountId)}/autonomy`, body);
    return response.data;
  },

  // A IA lê nicho, histórico e CRM; pode demorar
  suggest: async ({ params, body }: AccountParams & { body: AdMandateAnswers }): Promise<AdMandateSuggestion> => {
    const response = await api.post<AdMandateSuggestion>(`${base(params.clientId, params.accountId)}/autonomy/suggest`, body, {
      timeout: 120000,
    });
    return response.data;
  },

  pause: async ({ params, reason }: AccountParams & { reason?: string }): Promise<AdMandate> => {
    const response = await api.post<AdMandate>(`${base(params.clientId, params.accountId)}/autonomy/pause`, { reason });
    return response.data;
  },

  resume: async ({ params }: AccountParams): Promise<AdMandate> => {
    const response = await api.post<AdMandate>(`${base(params.clientId, params.accountId)}/autonomy/resume`);
    return response.data;
  },

  pauseAll: async ({ params }: { params: { clientId: string } }): Promise<{ accounts: number }> => {
    const response = await api.post<{ accounts: number }>(`/client/${params.clientId}/meta-ads/autonomy/pause-all`);
    return response.data;
  },

  acceptReview: async ({ params }: AccountParams): Promise<AdMandate> => {
    const response = await api.post<AdMandate>(`${base(params.clientId, params.accountId)}/autonomy/review/accept`);
    return response.data;
  },

  dismissReview: async ({ params }: AccountParams): Promise<AdMandate> => {
    const response = await api.post<AdMandate>(`${base(params.clientId, params.accountId)}/autonomy/review/dismiss`);
    return response.data;
  },

  findDiary: async ({ params }: AccountParams): Promise<AdAutonomyDiary> => {
    const response = await api.get<AdAutonomyDiary>(`${base(params.clientId, params.accountId)}/autonomy/diary`);
    return response.data;
  },

  // ---------- Banco de criativos ----------

  findBank: async ({ params }: AccountParams): Promise<AdBank> => {
    const response = await api.get<AdBank>(`${base(params.clientId, params.accountId)}/creative-bank`);
    return response.data;
  },

  requestBatch: async ({ params, size }: AccountParams & { size?: number }): Promise<AdBankBatch> => {
    const response = await api.post<AdBankBatch>(`${base(params.clientId, params.accountId)}/creative-bank/batch`, { size });
    return response.data;
  },

  decide: async ({ params, decision, feedback }: ItemParams & { decision: AdBankDecision; feedback?: string }): Promise<AdBankItem> => {
    const response = await api.post<AdBankItem>(`${base(params.clientId, params.accountId)}/creative-bank/${params.itemId}/decision`, {
      decision,
      feedback,
    });
    return response.data;
  },

  updateTexts: async ({ params, body }: ItemParams & { body: AdBankTexts }): Promise<AdBankItem> => {
    const response = await api.put<AdBankItem>(`${base(params.clientId, params.accountId)}/creative-bank/${params.itemId}`, body);
    return response.data;
  },

  addFromLibrary: async ({ params, body }: AccountParams & { body: AdBankTexts & { assetId: string } }): Promise<AdBankItem> => {
    const response = await api.post<AdBankItem>(`${base(params.clientId, params.accountId)}/creative-bank/library`, body);
    return response.data;
  },

  addFromPost: async ({ params, postId }: AccountParams & { postId: string }): Promise<AdBankItem> => {
    const response = await api.post<AdBankItem>(
      `${base(params.clientId, params.accountId)}/creative-bank/post`,
      { postId },
      { timeout: 120000 },
    );
    return response.data;
  },

  // Vídeo real da empresa; com itemId, é a gravação de um roteiro do banco
  uploadVideo: async ({ params, file, itemId }: AccountParams & { file: File; itemId?: string }): Promise<AdBankItem> => {
    const form = new FormData();
    form.append("file", file);
    const response = await api.post<AdBankItem>(`${base(params.clientId, params.accountId)}/creative-bank/video`, form, {
      headers: { "Content-Type": "multipart/form-data" },
      params: itemId ? { itemId } : undefined,
      timeout: 300000,
    });
    return response.data;
  },
};
