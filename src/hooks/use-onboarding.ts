import { useClientContext } from "@/context/ClientContext/clientContext";
import { SETUP_PERMISSIONS } from "@/pages/dashboard/onboarding/onboardingContent";
import { onboardingService } from "@/services/api/onboardingService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const onboardingQueryKey = (clientId: string) => ["onboarding", clientId];

/** Roteiro Começar da empresa, calculado no servidor; quem não configura nada não precisa dele no início. */
export const useOnboarding = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { client, can } = useClientContext();
  const canSetup = SETUP_PERMISSIONS.some((permission) => can(permission));

  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey: onboardingQueryKey(client.id),
    queryFn: () => onboardingService.find({ params: { clientId: client.id } }),
    enabled,
    // Os passos mudam quando a pessoa resolve algo em outra tela; ao voltar, a consulta refaz
    staleTime: 30 * 1000,
  });

  return { query, canSetup };
};

export const useOnboardingVisibility = () => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (hidden: boolean) => onboardingService.setVisibility({ params: { clientId: client.id }, body: { hidden } }),
    onError: requestErrorHandling,
    onSuccess: (onboarding) => queryClient.setQueryData(onboardingQueryKey(client.id), onboarding),
  });
};
