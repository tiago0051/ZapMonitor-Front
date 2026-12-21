import api from "./api";

type MetaAdsClientParams = { params: { clientId: string } };
type MetaAdsAccountParams = { params: { clientId: string; accountId: string } };

export const metaAdsService = {
  findConnection: async ({ params }: MetaAdsClientParams): Promise<MetaAdsConnection> => {
    const response = await api.get<MetaAdsConnection>(`/client/${params.clientId}/meta-ads/connection`);
    return response.data;
  },

  connect: async ({ params, body }: MetaAdsClientParams & { body: { code: string } }): Promise<MetaAdsConnection> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/connection`, body);
    return response.data;
  },

  /** Escolhe sozinho conta, página e conjunto de dados quando há uma opção só; com várias, devolve a sugestão para confirmar. */
  runSetup: async ({ params, body }: MetaAdsClientParams & { body: MetaSetupPicks }): Promise<MetaSetup> => {
    const response = await api.post<MetaSetup>(`/client/${params.clientId}/meta-ads/connection/setup`, body);
    return response.data;
  },

  disconnect: async ({ params }: MetaAdsClientParams): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/connection`);
  },

  findPlatformSummary: async ({
    params,
    queries,
  }: MetaAdsClientParams & { queries: { startDate: string; endDate: string } }): Promise<AdPlatformSummary[]> => {
    const response = await api.get<AdPlatformSummary[]>(`/client/${params.clientId}/meta-ads/platform-summary`, { params: queries });
    return response.data;
  },

  /** Contas vinculadas de todas as plataformas. */
  findAccounts: async ({ params }: MetaAdsClientParams): Promise<AdAccount[]> => {
    const response = await api.get<AdAccount[]>(`/client/${params.clientId}/meta-ads/accounts`);
    return response.data;
  },

  findAvailableAccounts: async ({ params }: MetaAdsClientParams): Promise<AvailableAdAccount[]> => {
    const response = await api.get<AvailableAdAccount[]>(`/client/${params.clientId}/meta-ads/available-account`);
    return response.data;
  },

  linkAccount: async ({ params, body }: MetaAdsClientParams & { body: { metaAccountId: string } }): Promise<AdAccount> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account`, body);
    return response.data;
  },

  findAccountsForToken: async ({
    params,
    body,
  }: MetaAdsClientParams & { body: { accessToken: string } }): Promise<AvailableAdAccount[]> => {
    const response = await api.post<AvailableAdAccount[]>(`/client/${params.clientId}/meta-ads/token/available-account`, body);
    return response.data;
  },

  linkAccountWithToken: async ({
    params,
    body,
  }: MetaAdsClientParams & { body: { accessToken: string; metaAccountId: string } }): Promise<AdAccount> => {
    const response = await api.post<AdAccount>(`/client/${params.clientId}/meta-ads/token/account`, body);
    return response.data;
  },

  removeAccountToken: async ({ params }: MetaAdsAccountParams): Promise<AdAccount> => {
    const response = await api.delete<AdAccount>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/token`);
    return response.data;
  },

  unlinkAccount: async ({ params }: MetaAdsAccountParams): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/account/${params.accountId}`);
  },

  syncAccount: async ({ params }: MetaAdsAccountParams): Promise<AdAccount> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/sync`);
    return response.data;
  },

  findStructure: async ({ params }: MetaAdsAccountParams): Promise<AdAccountStructure> => {
    const response = await api.get<AdAccountStructure>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/structure`);
    return response.data;
  },

  findReport: async ({
    params,
    queries,
  }: MetaAdsAccountParams & { queries: { level: AdReportLevel; startDate: string; endDate: string } }): Promise<AdReport> => {
    const response = await api.get<AdReport>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/report`, { params: queries });
    return response.data;
  },

  findDailySummary: async ({ params, queries }: MetaAdsAccountParams & { queries: { date?: string } }): Promise<AdDailySummary> => {
    const response = await api.get<AdDailySummary>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/summary`, {
      params: queries,
    });
    return response.data;
  },

  findLeadPages: async ({ params }: MetaAdsClientParams): Promise<AdLeadPage[]> => {
    const response = await api.get<AdLeadPage[]>(`/client/${params.clientId}/meta-ads/lead-page`);
    return response.data;
  },

  findAvailablePages: async ({ params }: MetaAdsClientParams): Promise<AvailableAdPage[]> => {
    const response = await api.get<AvailableAdPage[]>(`/client/${params.clientId}/meta-ads/available-page`);
    return response.data;
  },

  linkLeadPage: async ({
    params,
    body,
  }: MetaAdsClientParams & { body: AdLeadPageTarget & { metaPageId: string } }): Promise<AdLeadPage> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/lead-page`, body);
    return response.data;
  },

  updateLeadPage: async ({
    params,
    body,
  }: { params: { clientId: string; leadPageId: string } } & { body: AdLeadPageTarget }): Promise<AdLeadPage> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/lead-page/${params.leadPageId}`, body);
    return response.data;
  },

  unlinkLeadPage: async ({ params }: { params: { clientId: string; leadPageId: string } }): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/lead-page/${params.leadPageId}`);
  },

  findLeads: async ({ params }: MetaAdsClientParams): Promise<AdLead[]> => {
    const response = await api.get<AdLead[]>(`/client/${params.clientId}/meta-ads/lead`);
    return response.data;
  },

  retryLead: async ({ params }: { params: { clientId: string; leadId: string } }): Promise<void> => {
    await api.post(`/client/${params.clientId}/meta-ads/lead/${params.leadId}/retry`);
  },

  importLead: async ({ params, body }: MetaAdsClientParams & { body: { metaLeadId: string } }): Promise<AdLead> => {
    const response = await api.post<AdLead>(`/client/${params.clientId}/meta-ads/lead/import`, body);
    return response.data;
  },

  setLeadPhone: async ({ params, body }: { params: { clientId: string; leadId: string }; body: { phone: string } }): Promise<AdLead> => {
    const response = await api.put<AdLead>(`/client/${params.clientId}/meta-ads/lead/${params.leadId}/phone`, body);
    return response.data;
  },

  findConversionSettings: async ({ params }: MetaAdsClientParams): Promise<ConversionSettings> => {
    const response = await api.get<ConversionSettings>(`/client/${params.clientId}/meta-ads/conversion-settings`);
    return response.data;
  },

  findSignal: async ({ params }: MetaAdsClientParams): Promise<AdSignalCalibration> =>
    (await api.get<AdSignalCalibration>(`/client/${params.clientId}/meta-ads/signal`)).data,

  recalibrateSignal: async ({ params }: MetaAdsClientParams): Promise<AdSignalCalibration> =>
    (await api.post<AdSignalCalibration>(`/client/${params.clientId}/meta-ads/signal/calibrate`)).data,

  findDeliveryOptions: async ({ params }: MetaAdsClientParams): Promise<AdDeliveryOptions> =>
    (await api.get<AdDeliveryOptions>(`/client/${params.clientId}/meta-ads/delivery-options`)).data,

  findSignalReadiness: async (clientId: string, accountId: string): Promise<AdSignalReadiness[]> =>
    (await api.get<AdSignalReadiness[]>(`/client/${clientId}/meta-ads/account/${accountId}/signal-readiness`)).data,

  saveConversionSettings: async ({
    params,
    body,
  }: MetaAdsClientParams & { body: ConversionSettingsValues }): Promise<ConversionSettings> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/conversion-settings`, body);
    return response.data;
  },

  findConversionEvents: async ({ params }: MetaAdsClientParams): Promise<ConversionEvent[]> => {
    const response = await api.get<ConversionEvent[]>(`/client/${params.clientId}/meta-ads/conversion-event`);
    return response.data;
  },

  retryFailedConversionEvents: async ({ params }: MetaAdsClientParams): Promise<{ queued: number; expired: number }> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/conversion-event/retry-failed`);
    return response.data;
  },

  retryConversionEvent: async ({ params }: { params: { clientId: string; eventId: string } }): Promise<void> => {
    await api.post(`/client/${params.clientId}/meta-ads/conversion-event/${params.eventId}/retry`);
  },

  findAdvisorStatus: async ({ params }: MetaAdsAccountParams): Promise<AdAdvisorStatus> => {
    const response = await api.get<AdAdvisorStatus>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/advisor`);
    return response.data;
  },

  requestAudit: async ({ params }: MetaAdsAccountParams): Promise<AdAnalysis> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/analysis`);
    return response.data;
  },

  setDailyAnalysis: async ({ params, body }: MetaAdsAccountParams & { body: { enabled: boolean } }): Promise<AdAdvisorStatus> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/account/${params.accountId}/daily-analysis`, body);
    return response.data;
  },

  findEvidenceThresholds: async ({ params }: MetaAdsAccountParams): Promise<AdEvidenceThresholds> => {
    const response = await api.get(`/client/${params.clientId}/meta-ads/account/${params.accountId}/evidence-thresholds`);
    return response.data;
  },

  setEvidenceThresholds: async ({
    params,
    body,
  }: MetaAdsAccountParams & { body: AdEvidenceThresholds["custom"] }): Promise<AdEvidenceThresholds> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/account/${params.accountId}/evidence-thresholds`, body);
    return response.data;
  },

  findSuggestions: async ({ params, queries }: MetaAdsAccountParams & { queries: { status: string } }): Promise<AdSuggestion[]> => {
    const response = await api.get<AdSuggestion[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/suggestion`, {
      params: queries,
    });
    return response.data;
  },

  decideSuggestion: async ({
    params,
    body,
  }: {
    params: { clientId: string; suggestionId: string };
    // applyNow: aceitar já aprovando e aplicando (só quem aprova anúncios)
    body: { status: AdSuggestionStatus; note?: string | null; postponedUntil?: string | null; applyNow?: boolean };
  }): Promise<AdSuggestion> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/suggestion/${params.suggestionId}/decision`, body);
    return response.data;
  },

  findChanges: async ({ params, queries }: MetaAdsAccountParams & { queries: { status?: string } }): Promise<AdChange[]> => {
    const response = await api.get<AdChange[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/change`, {
      params: queries,
    });
    return response.data;
  },

  // Muda o orçamento diário na hora, dentro das travas; fica no histórico de mudanças, com desfazer
  setBudget: async ({
    params,
    body,
  }: {
    params: { clientId: string; accountId: string };
    body: { level: "campaign" | "adset"; metaId: string; dailyBudget: number };
  }): Promise<AdChange> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/budget`, body);
    return response.data;
  },

  // Pausa ou ativa na hora; fica no histórico de mudanças, com desfazer
  setStatus: async ({
    params,
    body,
  }: {
    params: { clientId: string; accountId: string };
    body: { level: Exclude<AdTargetLevel, "account">; metaId: string; status: "ACTIVE" | "PAUSED" };
  }): Promise<AdChange> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/status`, body);
    return response.data;
  },

  approveChange: async ({ params }: { params: { clientId: string; changeId: string } }): Promise<AdChange> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/change/${params.changeId}/approve`);
    return response.data;
  },

  rejectChange: async ({ params }: { params: { clientId: string; changeId: string } }): Promise<AdChange> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/change/${params.changeId}/reject`);
    return response.data;
  },

  revertChange: async ({ params }: { params: { clientId: string; changeId: string } }): Promise<AdChange> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/change/${params.changeId}/revert`);
    return response.data;
  },

  findTraitScoreboard: async (clientId: string, accountId: string, queries: { days: number }): Promise<AdTraitScoreboard> =>
    (await api.get<AdTraitScoreboard>(`/client/${clientId}/meta-ads/account/${accountId}/trait-scoreboard`, { params: queries })).data,

  // Lê os criativos com IA; pode levar até um minuto
  analyzeCreativeDna: async (clientId: string, accountId: string): Promise<AdCreativeDnaCoverage> =>
    (
      await api.post<AdCreativeDnaCoverage>(`/client/${clientId}/meta-ads/account/${accountId}/creative-dna`, undefined, {
        timeout: 180000,
      })
    ).data,

  findAdLearnings: async (clientId: string, accountId: string, queries: { days: number }): Promise<AdLearnings> =>
    (await api.get<AdLearnings>(`/client/${clientId}/meta-ads/account/${accountId}/learnings`, { params: queries })).data,

  findSegmentIntelligence: async (clientId: string): Promise<AdSegmentIntelligence> =>
    (await api.get<AdSegmentIntelligence>(`/client/${clientId}/meta-ads/segment-intelligence`)).data,

  saveIntelligenceSettings: async (clientId: string, body: { optOut: boolean }): Promise<AdSegmentIntelligence> =>
    (await api.put<AdSegmentIntelligence>(`/client/${clientId}/meta-ads/intelligence-settings`, body)).data,

  findAttendanceSettings: async (clientId: string): Promise<AdAttendanceSettings> =>
    (await api.get<AdAttendanceSettings>(`/client/${clientId}/meta-ads/attendance-settings`)).data,

  // Com o horário da empresa cadastrado, só os limites da fila vão; o horário vem de lá
  saveAttendanceSettings: async (
    clientId: string,
    body: Omit<AdAttendanceSettings, "hours" | "hoursSource"> & { hours?: BroadcastSendWindow },
  ): Promise<AdAttendanceSettings> => (await api.put<AdAttendanceSettings>(`/client/${clientId}/meta-ads/attendance-settings`, body)).data,

  findAttendanceQueues: async (clientId: string): Promise<AdAttendanceQueue[]> =>
    (await api.get<AdAttendanceQueue[]>(`/client/${clientId}/meta-ads/attendance-queues`)).data,

  findResponseAnalysis: async (
    clientId: string,
    accountId: string,
    queries: { startDate: string; endDate: string },
  ): Promise<AdResponseAnalysis> =>
    (await api.get<AdResponseAnalysis>(`/client/${clientId}/meta-ads/account/${accountId}/response-time`, { params: queries })).data,

  findHourAnalysis: async (clientId: string, accountId: string, queries: { startDate: string; endDate: string }): Promise<AdHourAnalysis> =>
    (await api.get<AdHourAnalysis>(`/client/${clientId}/meta-ads/account/${accountId}/hours`, { params: queries })).data,

  findGuardrails: async ({ params }: MetaAdsClientParams): Promise<AdGuardrails> => {
    const response = await api.get<AdGuardrails>(`/client/${params.clientId}/meta-ads/guardrails`);
    return response.data;
  },

  searchLocations: async ({ params, query }: MetaAdsAccountParams & { query: string }): Promise<AdPlanLocation[]> => {
    const response = await api.get<AdPlanLocation[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/locations`, {
      params: { q: query },
    });
    return response.data;
  },

  findSpendStatus: async ({ params }: MetaAdsAccountParams): Promise<AdSpendStatus> => {
    const response = await api.get<AdSpendStatus>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/spend-status`);
    return response.data;
  },

  saveGuardrails: async ({ params, body }: MetaAdsClientParams & { body: AdGuardrails }): Promise<AdGuardrails> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/guardrails`, body);
    return response.data;
  },

  findRules: async ({ params }: MetaAdsAccountParams): Promise<AdRule[]> => {
    const response = await api.get<AdRule[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/rule`);
    return response.data;
  },

  createRule: async ({ params, body }: MetaAdsAccountParams & { body: AdRuleValues }): Promise<AdRule> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/rule`, body);
    return response.data;
  },

  updateRule: async ({ params, body }: { params: { clientId: string; ruleId: string }; body: AdRuleValues }): Promise<AdRule> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/rule/${params.ruleId}`, body);
    return response.data;
  },

  deleteRule: async ({ params }: { params: { clientId: string; ruleId: string } }): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/rule/${params.ruleId}`);
  },

  runRule: async ({ params }: { params: { clientId: string; ruleId: string } }): Promise<{ changes: number }> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/rule/${params.ruleId}/run`);
    return response.data;
  },

  findDrafts: async ({ params }: MetaAdsAccountParams): Promise<AdCampaignDraft[]> => {
    const response = await api.get<AdCampaignDraft[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/draft`);
    return response.data;
  },

  createDraft: async ({
    params,
    body,
  }: MetaAdsAccountParams & { body: Partial<AdDraftRouting> & { name: string; brief: AdCampaignBrief } }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/draft`, body);
    return response.data;
  },

  findDraft: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdCampaignDraft> => {
    const response = await api.get<AdCampaignDraft>(`/client/${params.clientId}/meta-ads/draft/${params.draftId}`);
    return response.data;
  },

  updateDraft: async ({
    params,
    body,
  }: {
    params: { clientId: string; draftId: string };
    body: Partial<AdDraftRouting> & { name?: string; brief?: AdCampaignBrief; plan?: AdCampaignPlan };
  }): Promise<AdCampaignDraft> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/draft/${params.draftId}`, body);
    return response.data;
  },

  /** Fluxo, funil, etapa e grupo das conversas; vale também com a campanha no ar. */
  updateDraftConversation: async ({
    params,
    body,
  }: {
    params: { clientId: string; draftId: string };
    body: Pick<AdDraftRouting, "flowId" | "pipelineId" | "stageId" | "serviceGroupId">;
  }): Promise<AdCampaignDraft> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/conversation`, body);
    return response.data;
  },

  /** Cópia da campanha (pedido, plano e destino da conversa) como rascunho novo; nada é criado na Meta. */
  duplicateDraft: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/duplicate`);
    return response.data;
  },

  deleteDraft: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/draft/${params.draftId}`);
  },

  generatePlan: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/plan`);
    return response.data;
  },

  // Validador de campanha: regras do código e IA; o parecer fica no rascunho
  validateDraft: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/validate`, undefined, { timeout: 120000 });
    return response.data;
  },

  // confirmValidation: a pessoa leu o parecer contra do validador e publica mesmo assim
  publishDraft: async ({
    params,
    body,
  }: {
    params: { clientId: string; draftId: string };
    body?: { confirmValidation?: boolean };
  }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/publish`, body ?? {}, { timeout: 180000 });
    return response.data;
  },

  undoDraftPublication: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/undo-publication`, undefined, {
      timeout: 120000,
    });
    return response.data;
  },

  findActivationPreview: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdActivationPreview> => {
    const response = await api.get<AdActivationPreview>(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/activation-preview`);
    return response.data;
  },

  activateDraft: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdCampaignDraft> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/activate`);
    return response.data;
  },

  /** Agenda (ou cancela, com null) a ativação da campanha criada pausada. */
  scheduleDraftActivation: async ({
    params,
    body,
  }: {
    params: { clientId: string; draftId: string };
    body: { activateAt: string | null };
  }): Promise<AdCampaignDraft> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/activation-schedule`, body);
    return response.data;
  },

  findDraftCompliance: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdComplianceIssue[]> => {
    const response = await api.get<AdComplianceIssue[]>(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/compliance`);
    return response.data;
  },

  findAbTest: async ({ params }: { params: { clientId: string; draftId: string } }): Promise<AdAbTestCell[]> => {
    const response = await api.get<AdAbTestCell[]>(`/client/${params.clientId}/meta-ads/draft/${params.draftId}/ab-test`);
    return response.data;
  },

  // Textos do anúncio que serve de modelo para um anúncio novo no conjunto
  findAdTemplate: async ({
    params,
    metaAdSetId,
    metaAdId,
  }: MetaAdsAccountParams & { metaAdSetId: string; metaAdId?: string }): Promise<AdTemplate> => {
    const response = await api.get<AdTemplate>(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/adset/${metaAdSetId}/ad-template`,
      { params: { metaAdId } },
    );
    return response.data;
  },

  addAdToAdSet: async ({
    params,
    metaAdSetId,
    body,
  }: MetaAdsAccountParams & {
    metaAdSetId: string;
    body: AdCreativeEditBody & { activate: boolean; templateAdId?: string };
  }): Promise<{ metaAdId: string }> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/adset/${metaAdSetId}/ad`, body, {
      timeout: 120000,
    });
    return response.data;
  },

  replaceAdCreative: async ({
    params,
    metaAdId,
    body,
  }: MetaAdsAccountParams & { metaAdId: string; body: AdCreativeEditBody & { mode: AdCreativeReplaceMode } }): Promise<{
    metaAdId: string;
  }> => {
    const response = await api.post(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/ad/${metaAdId}/replace-creative`,
      body,
      { timeout: 120000 },
    );
    return response.data;
  },

  findAssets: async ({ params }: MetaAdsAccountParams): Promise<AdCreativeAsset[]> => {
    const response = await api.get<AdCreativeAsset[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/asset`);
    return response.data;
  },

  uploadAsset: async ({ params, file }: MetaAdsAccountParams & { file: File }): Promise<AdCreativeAsset> => {
    const form = new FormData();
    form.append("file", file);
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/asset`, form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 300000,
    });
    return response.data;
  },

  deleteAsset: async ({ params }: { params: { clientId: string; assetId: string } }): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/asset/${params.assetId}`);
  },

  findCrmAudiences: async ({ params }: MetaAdsAccountParams): Promise<AdCrmAudience[]> => {
    const response = await api.get<AdCrmAudience[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/crm-audience`);
    return response.data;
  },

  createCrmAudience: async ({
    params,
    body,
  }: MetaAdsAccountParams & {
    body: {
      name: string;
      kind: AdCrmAudienceKind;
      source?: AdCrmAudienceSource;
      pipelineId?: string | null;
      // Desqualificados: motivos de perda que contam
      lostReasonIds?: string[];
      originAudienceId?: string | null;
      ratio?: number | null;
      // Grupo de controle: 0 (sem) ou de 5 a 50%
      controlPercent?: number;
      filters?: Partial<AdCrmAudienceFilters>;
    };
  }): Promise<AdCrmAudience> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/crm-audience`, body, {
      timeout: 180000,
    });
    return response.data;
  },

  // Quantos contatos o público pegaria hoje, sem criar
  previewCrmAudience: async ({
    params,
    body,
  }: MetaAdsAccountParams & {
    body: {
      source: AdCrmAudienceSource;
      pipelineId: string | null;
      lostReasonIds?: string[];
      filters?: Partial<AdCrmAudienceFilters>;
    };
  }): Promise<AdCrmAudiencePreview> => {
    const response = await api.post<AdCrmAudiencePreview>(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/crm-audience/preview`,
      body,
      { timeout: 60000 },
    );
    return response.data;
  },

  syncCrmAudience: async ({ params }: { params: { clientId: string; audienceId: string } }): Promise<AdCrmAudience> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/crm-audience/${params.audienceId}/sync`, undefined, {
      timeout: 180000,
    });
    return response.data;
  },

  findCrmAudienceLift: async ({
    params,
  }: {
    params: { clientId: string; accountId: string; audienceId: string };
  }): Promise<AdAudienceLift> => {
    const response = await api.get<AdAudienceLift>(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/crm-audience/${params.audienceId}/lift`,
    );
    return response.data;
  },

  deleteCrmAudience: async ({ params }: { params: { clientId: string; audienceId: string } }): Promise<void> => {
    await api.delete(`/client/${params.clientId}/meta-ads/crm-audience/${params.audienceId}`);
  },

  // ---------- Piloto automático ----------

  findBrandProfile: async ({ params }: MetaAdsAccountParams): Promise<AdBrandProfile> => {
    const response = await api.get<AdBrandProfile>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/brand`);
    return response.data;
  },

  saveBrandSettings: async ({
    params,
    body,
  }: MetaAdsAccountParams & {
    body: { whatsappConfigurationId?: string | null; metaPageId?: string | null };
  }): Promise<AdBrandProfile> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/brand`, body);
    return response.data;
  },

  findBrandLogo: async ({ params }: MetaAdsAccountParams): Promise<{ dataUrl: string | null }> => {
    const response = await api.get(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/brand/logo`);
    return response.data;
  },

  uploadBrandLogo: async ({ params, file }: MetaAdsAccountParams & { file: File }): Promise<AdBrandProfile> => {
    const form = new FormData();
    form.append("file", file);
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/brand/logo`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  deleteBrandLogo: async ({ params }: MetaAdsAccountParams): Promise<AdBrandProfile> => {
    const response = await api.delete(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/brand/logo`);
    return response.data;
  },

  refreshBrandIdentity: async ({ params, metaPageId }: MetaAdsAccountParams & { metaPageId?: string | null }): Promise<AdBrandProfile> => {
    const response = await api.post(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/brand/identity`,
      { metaPageId: metaPageId || null },
      { timeout: 180000 },
    );
    return response.data;
  },

  findScoreboard: async ({ params, days }: MetaAdsAccountParams & { days?: number }): Promise<AdCreativeScore[]> => {
    const response = await api.get<AdCreativeScore[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/scoreboard`, {
      params: { days },
    });
    return response.data;
  },

  analyzeCreatives: async ({ params }: MetaAdsAccountParams): Promise<AdBrandProfile> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/scoreboard/analyze`, undefined, {
      timeout: 180000,
    });
    return response.data;
  },

  findPilotRuns: async ({ params }: MetaAdsAccountParams): Promise<AdPilotRun[]> => {
    const response = await api.get<AdPilotRun[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/run`);
    return response.data;
  },

  requestPilotCampaign: async ({
    params,
    body,
  }: MetaAdsAccountParams & {
    body: {
      maxDailyBudget: number;
      goal?: string | null;
      notes?: string | null;
      whatsappConfigurationId?: string | null;
      metaPageId?: string | null;
      format?: AdPilotFormatChoice;
      // Passo da estratégia de marketing: a campanha nasce com a marca [EST-...] e ligada a ela
      strategyStepId?: string | null;
    };
  }): Promise<AdPilotRun> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/campaign`, body);
    return response.data;
  },

  decidePilotCreatives: async ({
    params,
    runId,
    creatives,
  }: {
    params: { clientId: string };
    runId: string;
    creatives: AdPilotCreativeDecision[];
  }): Promise<AdPilotRun> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/pilot/run/${runId}/creatives`, { creatives });
    return response.data;
  },

  requestPilotReview: async ({ params }: MetaAdsAccountParams): Promise<AdPilotRun> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/review`);
    return response.data;
  },

  setPilotDaily: async ({ params, enabled }: MetaAdsAccountParams & { enabled: boolean }): Promise<AdBrandProfile> => {
    const response = await api.put(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/daily`, { enabled });
    return response.data;
  },

  findCreativeRefreshes: async ({
    params,
    status,
  }: MetaAdsAccountParams & { status?: AdCreativeRefreshStatus[] }): Promise<AdCreativeRefresh[]> => {
    const response = await api.get<AdCreativeRefresh[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/pilot/refresh`, {
      params: { status: status?.join(",") },
    });
    return response.data;
  },

  approveCreativeRefresh: async ({ params }: { params: { clientId: string; refreshId: string } }): Promise<AdCreativeRefresh> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/pilot/refresh/${params.refreshId}/approve`, undefined, {
      timeout: 120000,
    });
    return response.data;
  },

  rejectCreativeRefresh: async ({ params }: { params: { clientId: string; refreshId: string } }): Promise<AdCreativeRefresh> => {
    const response = await api.post(`/client/${params.clientId}/meta-ads/pilot/refresh/${params.refreshId}/reject`);
    return response.data;
  },

  findExperiments: async ({ params }: MetaAdsAccountParams): Promise<AdExperiment[]> => {
    const response = await api.get<AdExperiment[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/experiments`);
    return response.data;
  },

  createExperiment: async ({ params, body }: MetaAdsAccountParams & { body: AdExperimentInput }): Promise<AdExperiment> => {
    const response = await api.post<AdExperiment>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/experiments`, body);
    return response.data;
  },

  // Avalia agora: lê os resultados, recalcula a chance de cada lado e pode criar propostas em Mudanças
  evaluateExperiment: async ({
    params,
  }: {
    params: { clientId: string; accountId: string; experimentId: string };
  }): Promise<AdExperiment> => {
    const response = await api.post<AdExperiment>(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/experiments/${params.experimentId}/evaluate`,
    );
    return response.data;
  },

  stopExperiment: async ({ params }: { params: { clientId: string; accountId: string; experimentId: string } }): Promise<AdExperiment> => {
    const response = await api.post<AdExperiment>(
      `/client/${params.clientId}/meta-ads/account/${params.accountId}/experiments/${params.experimentId}/stop`,
    );
    return response.data;
  },

  findLearningDiary: async ({ params }: MetaAdsAccountParams): Promise<AdLearningEntry[]> => {
    const response = await api.get<AdLearningEntry[]>(`/client/${params.clientId}/meta-ads/account/${params.accountId}/diary`);
    return response.data;
  },
};
