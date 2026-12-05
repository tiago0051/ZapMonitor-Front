import api from "./api";

type ClientParams = { clientId: string };

/** Funis moldados: modelos de venda, IA adaptando ao negócio, criação e revisão com os dados. */
export const funnelMoldService = {
  findOptions: async ({ params }: { params: ClientParams }): Promise<FunnelMoldOptions> =>
    (await api.get(`/client/${params.clientId}/crm/funnel-mold/options`)).data,

  previewTemplate: async ({ params }: { params: ClientParams & { key: string } }): Promise<FunnelBlueprintResult> =>
    (await api.get(`/client/${params.clientId}/crm/funnel-mold/template/${params.key}`)).data,

  moldWithAi: async ({ params, body }: { params: ClientParams; body: FunnelBriefing }): Promise<FunnelBlueprintResult> =>
    (await api.post(`/client/${params.clientId}/crm/funnel-mold/ai`, body)).data,

  validate: async ({ params, body }: { params: ClientParams; body: { blueprint: FunnelBlueprint } }): Promise<FunnelBlueprintResult> =>
    (await api.post(`/client/${params.clientId}/crm/funnel-mold/validate`, body)).data,

  create: async ({ params, body }: { params: ClientParams; body: CreateMoldedFunnelBody }): Promise<CreateMoldedFunnelResult> =>
    (await api.post(`/client/${params.clientId}/crm/funnel-mold`, body)).data,

  findReviews: async ({ params }: { params: ClientParams & { pipelineId: string } }): Promise<PipelineReview[]> =>
    (await api.get(`/client/${params.clientId}/crm/funnel-mold/pipeline/${params.pipelineId}/review`)).data,

  review: async ({ params }: { params: ClientParams & { pipelineId: string } }): Promise<PipelineReview> =>
    (await api.post(`/client/${params.clientId}/crm/funnel-mold/pipeline/${params.pipelineId}/review`)).data,

  applySuggestion: async ({ params }: { params: ClientParams & { reviewId: string; suggestionId: string } }): Promise<PipelineReview> =>
    (await api.post(`/client/${params.clientId}/crm/funnel-mold/review/${params.reviewId}/suggestion/${params.suggestionId}/apply`)).data,

  dismissSuggestion: async ({ params }: { params: ClientParams & { reviewId: string; suggestionId: string } }): Promise<PipelineReview> =>
    (await api.post(`/client/${params.clientId}/crm/funnel-mold/review/${params.reviewId}/suggestion/${params.suggestionId}/dismiss`)).data,
};

/** Modelos de funil na área do dono (d-01). */
export const ownerFunnelTemplateService = {
  findAll: async (): Promise<FunnelTemplateEntry[]> => (await api.get("/owner/funnel-template")).data,
  create: async (template: FunnelTemplate): Promise<FunnelTemplateEntry> => (await api.post("/owner/funnel-template", { template })).data,
  update: async (key: string, template: FunnelTemplate): Promise<FunnelTemplateEntry> =>
    (await api.put(`/owner/funnel-template/${key}`, { template })).data,
  setEnabled: async (key: string, enabled: boolean): Promise<FunnelTemplateEntry> =>
    (await api.put(`/owner/funnel-template/${key}/enabled`, { enabled })).data,
  resetOrDelete: async (key: string): Promise<void> => {
    await api.delete(`/owner/funnel-template/${key}`);
  },
};
