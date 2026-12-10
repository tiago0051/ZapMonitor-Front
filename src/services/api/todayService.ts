import api from "./api";

export const todayService = {
  find: async ({ params, queries }: FindTodayRequestData): Promise<TodayView> => {
    const response = await api.get<TodayView>(`/client/${params.clientId}/today`, { params: queries });
    return response.data;
  },
  returnLostToFlow: async ({ params }: ReturnLostToFlowRequestData): Promise<TodayReturnToFlowResult> => {
    const response = await api.post<TodayReturnToFlowResult>(`/client/${params.clientId}/today/deal/${params.dealId}/return-to-flow`);
    return response.data;
  },
};
