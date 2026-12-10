import { Button } from "@/components/ui/button";
import { signupService } from "@/services/api/signupService";
import { useQuery } from "@tanstack/react-query";
import { CalendarX2 } from "lucide-react";
import type { FC } from "react";
import { Link, useParams } from "react-router";
import { contactLabel } from "./planContact";
import { TalkToUs } from "./talkToUs";

/**
 * O plano do tenant venceu: só o acesso dos usuários está bloqueado; o atendimento automático continua. No fim do teste
 * grátis do cadastro, leva ao "Falar com a gente" (implantador responsável ou comercial); não há pagamento pelo sistema.
 */
export const PlanExpiredScreen: FC = () => {
  const { clientId } = useParams<{ clientId: string }>();
  const findContactQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["planContact", clientId],
    queryFn: () => signupService.findPlanContact(clientId!),
    enabled: !!clientId,
  });

  const isTrial = !!findContactQuery.data?.plan.isTrial;
  const contact = findContactQuery.data?.contact ?? null;
  const who = contactLabel(contact);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <CalendarX2 className="text-muted-foreground h-10 w-10" />
      <div className="space-y-2">
        <h1 className="text-xl font-semibold">{isTrial ? "Seu teste grátis acabou" : "O plano deste cliente venceu"}</h1>
        <p className="text-muted-foreground text-sm">
          {isTrial
            ? "Para continuar usando, fale com a gente: a gente ajuda a escolher o plano certo para a sua empresa. Enquanto isso, as mensagens dos clientes continuam chegando e o atendimento automático segue funcionando."
            : "O acesso dos usuários está bloqueado até a renovação. As mensagens dos contatos continuam chegando e o atendimento automático segue funcionando, mas ninguém consegue responder por aqui."}
        </p>
        {who && <p className="text-muted-foreground text-sm">Quem vai te atender: {who}.</p>}
        {findContactQuery.isError && (
          <p className="text-muted-foreground text-sm">Fale com o implantador responsável pela sua empresa para continuar.</p>
        )}
      </div>
      {findContactQuery.isSuccess && (
        <TalkToUs
          contact={contact}
          message={
            isTrial ? "Olá! Meu teste grátis do ZScale acabou e quero continuar." : "Olá! O plano da minha empresa no ZScale venceu."
          }
        />
      )}
      <Button variant="outline" asChild>
        <Link to="/auth/select_client">Ir para meus clientes</Link>
      </Button>
    </div>
  );
};
