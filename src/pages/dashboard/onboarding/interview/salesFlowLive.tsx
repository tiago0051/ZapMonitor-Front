import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { interviewQueryKey } from "@/hooks/use-interview";
import { onboardingQueryKey } from "@/hooks/use-onboarding";
import { crmSelectClassName } from "@/pages/dashboard/crm/crmUtils";
import { FlowSimulator } from "@/pages/dashboard/configuration/flow/editor/flowSimulator";
import { flowService } from "@/services/api/flowService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MessageCircle, Power } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

const formatPhone = (phone: string) => phone.replace(/^\+?55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

/**
 * d-09: o atendimento com IA montado pela entrevista só vai para o número depois de o cliente conversar com ele no
 * simulador. Dois passos: conversar e, depois, "Ligar no meu número" (escolhendo o número se houver mais de um).
 */
export const SalesFlowLive: FC<{ interview: ClientInterview }> = ({ interview }) => {
  const { client, can } = useClientContext();
  const baseUrl = useBaseUrl();
  const queryClient = useQueryClient();
  const salesFlow = interview.salesFlow;
  const [isSimulating, setIsSimulating] = useState(false);
  const [numberId, setNumberId] = useState<string>("");

  const flowQuery = useQuery({
    queryKey: ["flow", client.id, salesFlow?.id],
    queryFn: () => flowService.findById({ params: { clientId: client.id, flowId: salesFlow!.id } }),
    enabled: isSimulating && !!salesFlow,
  });

  const goLive = useMutation({
    mutationFn: () =>
      flowService.goLive({
        params: { clientId: client.id, flowId: salesFlow!.id },
        body: { whatsappConfigurationIds: numberId ? [numberId] : [] },
      }),
    onError: requestErrorHandling,
    onSuccess: () => {
      toast.success("Pronto! O atendimento já responde no seu número.");
      void queryClient.invalidateQueries({ queryKey: interviewQueryKey(client.id) });
      void queryClient.invalidateQueries({ queryKey: onboardingQueryKey(client.id) });
    },
  });

  if (!salesFlow || !can("flows.manage")) return null;

  const closeSimulator = () => {
    setIsSimulating(false);
    // A conversa conta quando o fluxo respondeu uma mensagem; recarrega para liberar o "Ligar no meu número"
    void queryClient.invalidateQueries({ queryKey: interviewQueryKey(client.id) });
  };
  const linkedNumbers = interview.numbers.filter((number) => salesFlow.whatsappConfigurationIds.includes(number.id));
  const isLive = salesFlow.active && linkedNumbers.length > 0;
  const needsChoice = interview.numbers.length > 1;
  const canGoLive = !!salesFlow.simulatedAt && interview.numbers.length > 0 && (!needsChoice || !!numberId);

  return (
    <section aria-labelledby="sales-flow-live" className="bg-card border-primary/40 rounded-xl border p-4 shadow-xs md:p-5">
      <h2 id="sales-flow-live" className="text-base font-semibold">
        Atendimento com IA no seu WhatsApp
      </h2>
      <p className="text-muted-foreground text-sm">
        Antes de responder seus clientes, converse com ele como se fosse um cliente. Só depois ele vai para o seu número.
      </p>

      {isLive ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Respondendo no número {linkedNumbers.map((number) => formatPhone(number.phoneNumber)).join(", ")}.
        </p>
      ) : (
        <ol className="mt-3 grid gap-3">
          <li className="flex flex-wrap items-center gap-3">
            {salesFlow.simulatedAt ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            ) : (
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs">1</span>
            )}
            <span className="min-w-0 flex-1 text-sm">
              Conversar com o atendimento
              {!salesFlow.simulatedAt && (
                <span className="text-muted-foreground block text-xs">Mande uma mensagem como cliente e espere a resposta.</span>
              )}
            </span>
            <Button size="sm" variant={salesFlow.simulatedAt ? "outline" : "default"} onClick={() => setIsSimulating(true)}>
              <MessageCircle className="h-4 w-4" />
              {salesFlow.simulatedAt ? "Conversar de novo" : "Conversar"}
            </Button>
          </li>
          <li className="flex flex-wrap items-center gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs">2</span>
            <span className="min-w-0 flex-1 text-sm">Ligar no seu número</span>
            {interview.numbers.length === 0 ? (
              can("channels.manage") ? (
                <Button size="sm" variant="outline" asChild>
                  <Link to={`${baseUrl}/configuration?tab=numbers`}>Conectar o WhatsApp</Link>
                </Button>
              ) : (
                <span className="text-muted-foreground text-xs">Falta conectar o WhatsApp da empresa</span>
              )
            ) : (
              <div className="flex w-full flex-wrap items-center gap-2 pl-8 sm:w-auto sm:pl-0">
                {needsChoice && (
                  <select
                    aria-label="Número que vai responder"
                    className={`${crmSelectClassName} w-full sm:w-56`}
                    value={numberId}
                    onChange={(event) => setNumberId(event.target.value)}
                  >
                    <option value="">Escolha o número</option>
                    {interview.numbers.map((number) => (
                      <option key={number.id} value={number.id}>
                        {formatPhone(number.phoneNumber)}
                        {number.flowName ? ` (hoje: ${number.flowName})` : ""}
                      </option>
                    ))}
                  </select>
                )}
                <Button
                  size="sm"
                  onClick={() => goLive.mutate()}
                  disabled={!canGoLive || goLive.isPending}
                  title={salesFlow.simulatedAt ? undefined : "Mande uma mensagem no simulador e veja a resposta antes"}
                >
                  {goLive.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
                  Ligar no meu número
                </Button>
              </div>
            )}
          </li>
        </ol>
      )}

      <Sheet open={isSimulating} onOpenChange={(open) => !open && closeSimulator()}>
        <SheetContent className="w-full gap-0 p-0 pt-10 sm:max-w-md">
          <SheetTitle className="sr-only">Conversar com o atendimento</SheetTitle>
          <SheetDescription className="sr-only">Conversa de teste, sem WhatsApp</SheetDescription>
          {flowQuery.data ? (
            <FlowSimulator
              clientId={client.id}
              flow={flowQuery.data}
              isDirty={false}
              onClose={closeSimulator}
              onCurrentNode={() => undefined}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="text-muted-foreground h-5 w-5 animate-spin" aria-label="Carregando" />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
};
