import { useClientContext } from "@/context/ClientContext/clientContext";
import { todayService } from "@/services/api/todayService";
import { useQuery } from "@tanstack/react-query";

// A lista muda com a fila e as aprovações; recontar a cada minuto é barato
const REFRESH_INTERVAL_MS = 60 * 1000;

export const todayQueryKey = (clientId: string) => ["today", clientId];
// Começa com a chave do Hoje: invalidar o Hoje recarrega as aprovações também
export const approvalsQueryKey = (clientId: string) => ["today", clientId, "approvals"];

/** Tela Hoje (o6): o que depende da pessoa logada, calculado no servidor com as permissões dela. */
export const useToday = () => {
  const { client } = useClientContext();

  return useQuery({
    meta: { errorHandledInline: true },
    queryKey: todayQueryKey(client.id),
    queryFn: () => todayService.find({ params: { clientId: client.id }, queries: { timezoneOffset: new Date().getTimezoneOffset() } }),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
};
