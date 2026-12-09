import api from "./api";

export const interviewService = {
  find: async ({ params }: InterviewClientParams): Promise<ClientInterview> => {
    const response = await api.get<ClientInterview>(`/client/${params.clientId}/onboarding/interview`);
    return response.data;
  },
  save: async ({ params, body }: SaveInterviewRequestData): Promise<ClientInterview> => {
    const response = await api.put<ClientInterview>(`/client/${params.clientId}/onboarding/interview`, body);
    return response.data;
  },
  build: async ({ params, body }: BuildInterviewRequestData): Promise<ClientInterview> => {
    const response = await api.post<ClientInterview>(`/client/${params.clientId}/onboarding/interview/build`, body);
    return response.data;
  },
  acceptPart: async ({ params }: AcceptInterviewPartRequestData): Promise<ClientInterview> => {
    const response = await api.post<ClientInterview>(`/client/${params.clientId}/onboarding/interview/parts/${params.part}/accept`);
    return response.data;
  },
};
