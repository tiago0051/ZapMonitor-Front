import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { signupService } from "@/services/api/signupService";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Sparkles } from "lucide-react";
import type { FC } from "react";
import { formatPlanDate } from "./planExpired";
import { TalkToUs } from "./talkToUs";

// Mesmo prazo do e-mail ao implantador
const WARNING_DAYS = 7;

/** Teste grátis do cadastro: dias que faltam e o "Falar com a gente" para quem administra a empresa. */
const TrialBanner: FC<{ plan: PlanStatus; clientId: string }> = ({ plan, clientId }) => {
  const findContactQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["planContact", clientId],
    queryFn: () => signupService.findPlanContact(clientId),
    staleTime: 10 * 60 * 1000,
  });
  const days = plan.daysUntilDue ?? 0;
  const ending = days <= 3;
  const text =
    days === 0
      ? "Hoje é o último dia do seu teste grátis."
      : // Hoje conta: no penúltimo dia ainda faltam 2
        `Teste grátis: faltam ${days + 1} dias, até ${formatPlanDate(plan.dueDate!)}.`;

  return (
    <div
      role="status"
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2 text-sm",
        ending ? "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" : "bg-muted/60",
      )}
    >
      <Sparkles className="h-4 w-4 shrink-0" />
      <p className="flex-1">{text} Para continuar depois do teste, fale com a gente e escolha o plano.</p>
      {findContactQuery.data?.contact && (
        <TalkToUs
          contact={findContactQuery.data.contact}
          message="Olá! Estou no teste grátis do ZScale e quero saber dos planos."
          size="sm"
        />
      )}
    </div>
  );
};

/**
 * Aviso dos últimos dias do plano para quem administra o tenant, e de plano vencido para o implantador
 * (que continua entrando). Os demais usuários só veem a tela de bloqueio quando vence. No teste grátis do cadastro,
 * quem administra vê os dias que faltam o tempo todo.
 */
export const PlanDueBanner: FC = () => {
  const { access, can, client } = useClientContext();
  const plan = access.plan;
  const isImplanter = access.role === "IMPLANTER";
  if (!plan?.dueDate || plan.daysUntilDue === null || !(isImplanter || can("members.manage"))) return null;
  if (plan.isTrial && !plan.expired && !isImplanter) return <TrialBanner plan={plan} clientId={client.id} />;
  if (!plan.expired && plan.daysUntilDue > WARNING_DAYS) return null;

  const date = formatPlanDate(plan.dueDate);
  const text = plan.expired
    ? `${plan.isTrial ? "O teste grátis acabou" : "O plano venceu"} em ${date}. Os usuários deste cliente estão sem acesso até a renovação; o atendimento automático continua.`
    : plan.daysUntilDue === 0
      ? `${plan.isTrial ? "O teste grátis acaba" : "O plano vence"} hoje (${date}). Sem renovação, os usuários perdem o acesso à meia-noite.`
      : `${plan.isTrial ? "O teste grátis acaba" : "O plano vence"} em ${plan.daysUntilDue} dia(s), em ${date}. Sem renovação, os usuários perdem o acesso no dia seguinte.`;
  // O teste não se renova: quem vende define o plano contratado com o dono do sistema
  const action = plan.isTrial
    ? "Combine o plano com o cliente e peça ao dono do sistema para defini-lo."
    : isImplanter
      ? "Renove pelo painel do implantador."
      : "Fale com o implantador responsável para renovar.";

  return (
    <div
      role="status"
      className={cn(
        "flex shrink-0 items-start gap-2 border-b px-4 py-2 text-sm",
        plan.expired
          ? "bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200"
          : "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
      )}
    >
      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        {text} {action}
      </p>
    </div>
  );
};
