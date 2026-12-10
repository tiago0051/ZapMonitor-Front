import api from "./api";

export const onboardingService = {
  find: async ({ params }: FindOnboardingRequestData): Promise<ClientOnboarding> => {
    const response = await api.get<ClientOnboarding>(`/client/${params.clientId}/onboarding`);
    return response.data;
  },
  setVisibility: async ({ params, body }: SetOnboardingVisibilityRequestData): Promise<ClientOnboarding> => {
    const response = await api.put<ClientOnboarding>(`/client/${params.clientId}/onboarding/visibility`, body);
    return response.data;
  },
};
