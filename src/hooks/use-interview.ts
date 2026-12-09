import { useClientContext } from "@/context/ClientContext/clientContext";
import { interviewService } from "@/services/api/interviewService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { onboardingQueryKey } from "./use-onboarding";

export const interviewQueryKey = (clientId: string) => ["onboarding", "interview", clientId];

/** Entrevista do Começar; enquanto o "Montar tudo" roda, a tela acompanha a cada poucos segundos. */
export const useInterview = () => {
  const { client } = useClientContext();

  return useQuery({
    meta: { errorHandledInline: true },
    queryKey: interviewQueryKey(client.id),
    queryFn: () => interviewService.find({ params: { clientId: client.id } }),
    refetchInterval: (query) => (query.state.data?.build.running ? 3000 : false),
  });
};

/** Atualiza a entrevista e o Começar (a estação "entrevista" muda quando ela é respondida). */
export const useInterviewMutation = <T>(mutationFn: (clientId: string, input: T) => Promise<ClientInterview>) => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: T) => mutationFn(client.id, input),
    onError: requestErrorHandling,
    onSuccess: (interview) => {
      queryClient.setQueryData(interviewQueryKey(client.id), interview);
      void queryClient.invalidateQueries({ queryKey: onboardingQueryKey(client.id) });
    },
  });
};
