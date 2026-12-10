import { useConfirm } from "@/components/confirm-dialog";
import { PlanStatusBadge } from "@/components/plan/planRenewalFields";
import { formatWhatsapp } from "@/components/plan/planContact";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { signupService } from "@/services/api/signupService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";

/**
 * Fila "Novas pelo cadastro" (o7): empresas que nasceram sozinhas e ainda não têm implantador. Quem assume vira o
 * responsável e ganha o acesso de implantador, como na empresa criada pelo painel. Vazia, não aparece.
 */
export const SignupQueue = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const findQueueQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["implanterClients", "signups"],
    queryFn: signupService.findQueue,
  });

  const claim = useMutation({
    mutationFn: signupService.claim,
    onError: (error) => {
      requestErrorHandling(error);
      queryClient.invalidateQueries({ queryKey: ["implanterClients", "signups"] });
    },
    onSuccess: () => {
      // As listas do painel passam a trazer a empresa assumida, com a estação do Começar
      queryClient.invalidateQueries({ queryKey: ["implanterClients"] });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success("Empresa assumida. Ela já aparece nos seus tenants.");
    },
  });

  const items = findQueueQuery.data ?? [];
  if (items.length === 0) return null;

  return (
    <Card className="mb-4 gap-3">
      {confirmDialog}
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Novas pelo cadastro <Badge variant="secondary">{items.length}</Badge>
        </CardTitle>
        <CardDescription>
          Empresas criadas sozinhas, no teste grátis, ainda sem implantador. Quem assumir primeiro vira o responsável.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.clientId} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="truncate">{item.clientName}</span>
                  <PlanStatusBadge status={item.plan} />
                </p>
                <p className="text-muted-foreground truncate text-xs">
                  {item.ownerName} · {item.ownerEmail} ·{" "}
                  <a className="underline underline-offset-2" href={`https://wa.me/${item.whatsapp}`} target="_blank" rel="noreferrer">
                    {formatWhatsapp(item.whatsapp)}
                  </a>
                </p>
                <p className="text-muted-foreground text-xs">
                  Criada {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: ptBR })}
                </p>
              </div>
              <div className="self-start sm:self-center">
                <Button
                  size="sm"
                  disabled={claim.isPending}
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Assumir ${item.clientName}?`,
                      description:
                        "Você vira o implantador responsável pela empresa e ganha acesso a ela. Combine o plano com o cliente antes do fim do teste.",
                      confirmLabel: "Assumir",
                    });
                    if (ok) claim.mutate(item.clientId);
                  }}
                >
                  <UserPlus />
                  Assumir
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
