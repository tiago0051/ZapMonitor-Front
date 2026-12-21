import api from "./api";

// Montar a campanha ou trocar um anúncio na Meta pode demorar
const SLOW_TIMEOUT = 120000;

export const todayService = {
  find: async ({ params, queries }: FindTodayRequestData): Promise<TodayView> => {
    const response = await api.get<TodayView>(`/client/${params.clientId}/today`, { params: queries });
    return response.data;
  },
  returnLostToFlow: async ({ params }: ReturnLostToFlowRequestData): Promise<TodayReturnToFlowResult> => {
    const response = await api.post<TodayReturnToFlowResult>(`/client/${params.clientId}/today/deal/${params.dealId}/return-to-flow`);
    return response.data;
  },
  findApprovals: async (clientId: string): Promise<TodayApprovalsView> =>
    (await api.get<TodayApprovalsView>(`/client/${clientId}/today/approvals`)).data,

  /** Aprova pela rota da área do item (as mesmas regras e permissões da tela de cada área). */
  approve: async (clientId: string, item: TodayApproval): Promise<void> => {
    const client = `/client/${clientId}`;
    switch (item.kind) {
      case "AD_CHANGE":
        await api.post(`${client}/meta-ads/change/${item.id}/approve`);
        return;
      case "CREATIVE_BANK":
        await api.post(`${client}/meta-ads/account/${item.accountId}/creative-bank/${item.id}/decision`, { decision: "APPROVE" });
        return;
      case "PILOT_CREATIVES":
        await api.post(
          `${client}/meta-ads/pilot/run/${item.id}/creatives`,
          { creatives: (item.creativeKeys ?? []).map((key) => ({ key, approved: true })) },
          { timeout: SLOW_TIMEOUT },
        );
        return;
      case "CREATIVE_REFRESH":
        await api.post(`${client}/meta-ads/pilot/refresh/${item.id}/approve`, undefined, { timeout: SLOW_TIMEOUT });
        return;
      case "MANDATE_REVIEW":
        await api.post(`${client}/meta-ads/account/${item.accountId}/autonomy/review/accept`);
        return;
      case "POST":
        // Arte da pauta agenda no dia previsto; postagem enviada para aprovação sai agora
        if (item.scheduledFor) await api.post(`${client}/art-agenda/post/${item.id}/approve`);
        else await api.post(`${client}/social-post/${item.id}/publish`);
        return;
      case "ASSISTANT_PLAN": {
        const plan = (await api.post<AssistantPlan>(`${client}/assistant/plan/${item.id}/approve-pending`)).data;
        // Com todos os passos decididos, quem aprovou já manda executar
        if (plan.canExecute) await api.post(`${client}/assistant/plan/${item.id}/execute`);
        return;
      }
    }
  },

  reject: async (clientId: string, item: TodayApproval, note?: string): Promise<void> => {
    const client = `/client/${clientId}`;
    switch (item.kind) {
      case "AD_CHANGE":
        await api.post(`${client}/meta-ads/change/${item.id}/reject`);
        return;
      case "CREATIVE_BANK":
        await api.post(`${client}/meta-ads/account/${item.accountId}/creative-bank/${item.id}/decision`, { decision: "DISCARD" });
        return;
      case "PILOT_CREATIVES":
        // Os não listados são recusados: sem nenhum, a execução termina sem campanha
        await api.post(`${client}/meta-ads/pilot/run/${item.id}/creatives`, { creatives: [] });
        return;
      case "CREATIVE_REFRESH":
        await api.post(`${client}/meta-ads/pilot/refresh/${item.id}/reject`);
        return;
      case "MANDATE_REVIEW":
        await api.post(`${client}/meta-ads/account/${item.accountId}/autonomy/review/dismiss`);
        return;
      case "POST":
        await api.post(`${client}/social-post/${item.id}/approval/changes`, { note });
        return;
      case "ASSISTANT_PLAN":
        await api.post(`${client}/assistant/plan/${item.id}/reject`, { reason: note || undefined });
        return;
    }
  },
};
