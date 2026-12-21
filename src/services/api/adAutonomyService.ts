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

  // ---------- Ciclo da campanha ----------

  findCycle: async ({ params }: AccountParams): Promise<AdCycle> => {
    const response = await api.get<AdCycle>(`${base(params.clientId, params.accountId)}/cycle`);
    return response.data;
  },

  setupCycle: async ({ params, body }: AccountParams & { body: SetupAdCycleBody }): Promise<AdCycleSetup> => {
    const response = await api.post<AdCycleSetup>(`${base(params.clientId, params.accountId)}/cycle/setup`, body);
    return response.data;
  },

  updateCycle: async ({ params, testDailyBudget }: AccountParams & { testDailyBudget: number }): Promise<AdCycleSetup> => {
    const response = await api.put<AdCycleSetup>(`${base(params.clientId, params.accountId)}/cycle`, { testDailyBudget });
    return response.data;
  },

  setCycleEnabled: async ({ params, enabled }: AccountParams & { enabled: boolean }): Promise<AdCycleSetup> => {
    const response = await api.post<AdCycleSetup>(`${base(params.clientId, params.accountId)}/cycle/enabled`, { enabled });
    return response.data;
  },

  runCycle: async ({ params }: AccountParams): Promise<AdCycleSetup> => {
    const response = await api.post<AdCycleSetup>(`${base(params.clientId, params.accountId)}/cycle/run`);
    return response.data;
  },

  proposeHypotheses: async ({ params }: AccountParams): Promise<AdCycle> => {
    const response = await api.post<AdCycle>(`${base(params.clientId, params.accountId)}/cycle/hypotheses`);
    return response.data;
  },

  // ---------- Modo sombra ----------

  findShadow: async ({ params }: AccountParams): Promise<AdShadow> => {
    const response = await api.get<AdShadow>(`${base(params.clientId, params.accountId)}/shadow`);
    return response.data;
  },

  startShadow: async ({ params }: AccountParams): Promise<AdShadow> => {
    const response = await api.post<AdShadow>(`${base(params.clientId, params.accountId)}/shadow/start`);
    return response.data;
  },

  endShadow: async ({ params }: AccountParams): Promise<AdShadow> => {
    const response = await api.post<AdShadow>(`${base(params.clientId, params.accountId)}/shadow/end`);
    return response.data;
  },

  runShadow: async ({ params }: AccountParams): Promise<AdShadow> => {
    const response = await api.post<AdShadow>(`${base(params.clientId, params.accountId)}/shadow/run`);
    return response.data;
  },

  // ---------- Regras revistas na sombra e estrutura consolidada ----------

  findAgencyRules: async ({ params }: AccountParams): Promise<AdAgencyRules> => {
    const response = await api.get<AdAgencyRules>(`${base(params.clientId, params.accountId)}/cycle/agency-rules`);
    return response.data;
  },

  proposeStructureTrial: async ({ params }: AccountParams): Promise<{ trial: AdStructureTrial; draftId: string }> => {
    const response = await api.post<{ trial: AdStructureTrial; draftId: string }>(
      `${base(params.clientId, params.accountId)}/cycle/structure-trial`,
    );
    return response.data;
  },

  cancelStructureTrial: async ({ params }: AccountParams): Promise<AdStructureTrial> => {
    const response = await api.post<AdStructureTrial>(`${base(params.clientId, params.accountId)}/cycle/structure-trial/cancel`);
    return response.data;
  },

  adoptStructureTrial: async ({ params }: AccountParams): Promise<AdStructureTrial> => {
    const response = await api.post<AdStructureTrial>(`${base(params.clientId, params.accountId)}/cycle/structure-trial/adopt`);
    return response.data;
  },

  // ---------- Testes de campanha ----------

  findCampaignTests: async ({ params }: AccountParams): Promise<AdCampaignTest[]> => {
    const response = await api.get<AdCampaignTest[]>(`${base(params.clientId, params.accountId)}/cycle/campaign-tests`);
    return response.data;
  },

  runCampaignTests: async ({ params }: AccountParams): Promise<{ lines: string[]; tests: AdCampaignTest[] }> => {
    const response = await api.post<{ lines: string[]; tests: AdCampaignTest[] }>(
      `${base(params.clientId, params.accountId)}/cycle/campaign-tests/run`,
    );
    return response.data;
  },

  stopCampaignTest: async ({ params, testId }: AccountParams & { testId: string }): Promise<AdCampaignTest> => {
    const response = await api.post<AdCampaignTest>(`${base(params.clientId, params.accountId)}/cycle/campaign-tests/${testId}/stop`);
    return response.data;
  },

  // ---------- Primeira campanha guiada (Começar) ----------

  findFirstCampaign: async ({ params }: AccountParams): Promise<AdFirstCampaign> => {
    const response = await api.get<AdFirstCampaign>(`${base(params.clientId, params.accountId)}/first-campaign`);
    return response.data;
  },

  // Agenda o piloto e, sem mandato, pede a sugestão dele (IA): pode demorar
  startFirstCampaign: async ({ params, body }: AccountParams & { body: StartAdFirstCampaignBody }): Promise<AdFirstCampaign> => {
    const response = await api.post<AdFirstCampaign>(`${base(params.clientId, params.accountId)}/first-campaign/start`, body, {
      timeout: 120000,
    });
    return response.data;
  },

  suggestFirstCampaignMandate: async ({
    params,
    testDailyBudget,
  }: AccountParams & { testDailyBudget?: number | null }): Promise<AdMandateSuggestion> => {
    const response = await api.post<AdMandateSuggestion>(
      `${base(params.clientId, params.accountId)}/first-campaign/suggest-mandate`,
      { testDailyBudget },
      { timeout: 120000 },
    );
    return response.data;
  },

  // Cria tudo na Meta e liga: pode demorar
  publishFirstCampaign: async ({
    params,
    body,
  }: AccountParams & { body: PublishAdFirstCampaignBody }): Promise<AdFirstCampaignPublishResult> => {
    const response = await api.post<AdFirstCampaignPublishResult>(
      `${base(params.clientId, params.accountId)}/first-campaign/publish`,
      body,
      {
        timeout: 180000,
      },
    );
    return response.data;
  },
};
