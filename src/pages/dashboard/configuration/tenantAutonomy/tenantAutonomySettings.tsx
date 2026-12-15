import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { tenantAutonomyService } from "@/services/api/tenantAutonomyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

const accountStatusLabel: Record<TenantAccountAutonomyStatus, string> = {
  NEEDS_LIMITS: "Falta definir o custo máximo ou o teto de verba. Até lá, tudo pede aprovação.",
  PAUSED: "Piloto parado nesta conta. Retome no mandato da conta.",
  SHADOW: "Em modo sombra: as mudanças ainda pedem aprovação até o placar fechar.",
  PARTIAL: "Ações já liberadas saem sozinhas; as outras pedem aprovação até liberar.",
  FULL: "Todas as ações liberadas, dentro dos tetos da conta.",
  UNSUPPORTED: "O piloto autônomo ainda não funciona nesta plataforma; as mudanças pedem aprovação.",
};

/** Mandato autônomo da empresa: um botão para as artes da IA e todas as contas de anúncio. */
export const TenantAutonomySettings = () => {
  const { clientId } = useParams();
  const queryClient = useQueryClient();
  const queryKey = ["tenantAutonomy", clientId];
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const autonomyQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey,
    queryFn: () => tenantAutonomyService.find(clientId!),
  });
  const save = useMutation({
    mutationFn: (body: { enabled: boolean; acceptTerms?: boolean }) => tenantAutonomyService.save(clientId!, body),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      setTermsOpen(false);
      queryClient.setQueryData(queryKey, data);
      // O mandato de cada conta e o banco de criativos mudam junto
      queryClient.invalidateQueries({ queryKey: ["adAutonomy"] });
      toast.success(data.enabled ? "Mandato autônomo ligado" : "Mandato autônomo desligado");
    },
  });

  if (autonomyQuery.isLoading) return <LoadingState label="Carregando o mandato autônomo..." />;
  const autonomy = autonomyQuery.data;
  if (!autonomy)
    return (
      <ErrorState
        message="Não foi possível carregar o mandato autônomo."
        onRetry={() => autonomyQuery.refetch()}
        isRetrying={autonomyQuery.isFetching}
      />
    );

  const toggle = (enabled: boolean) => {
    if (enabled && !autonomy.termsAccepted) {
      setTermsChecked(false);
      setTermsOpen(true);
      return;
    }
    save.mutate({ enabled });
  };

  return (
    <div className="max-w-3xl space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <CardTitle id="tenant-autonomy-title">Mandato autônomo</CardTitle>
              <CardDescription>
                Vale para a empresa toda. Com ele ligado, a IA age sem pedir aprovação a cada passo. Você pode desligar quando quiser.
              </CardDescription>
            </div>
            <Switch
              aria-labelledby="tenant-autonomy-title"
              checked={autonomy.enabled}
              disabled={save.isPending || (!autonomy.enabled && !autonomy.canEnable)}
              onCheckedChange={toggle}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ul className="list-disc space-y-1 pl-5">
            {autonomy.organic && (
              <>
                <li>As artes da pauta da semana são agendadas sozinhas no dia previsto.</li>
                <li>Postagem feita por quem não pode publicar continua indo para aprovação.</li>
              </>
            )}
            {autonomy.ads && (
              <>
                <li>As mudanças nos anúncios são aplicadas sozinhas, dentro dos tetos e das ações liberadas em cada conta.</li>
                <li>Os criativos que passam na IA revisora entram no banco já aprovados.</li>
              </>
            )}
            <li>
              Todo vídeo gerado por IA é assistido por outra IA. Com falha, é gerado de novo, até 3 vezes, e cada geração usa a cota de IA.
            </li>
          </ul>
          {!autonomy.enabled && !autonomy.canEnable && (
            <p className="text-muted-foreground">
              Para ligar, é preciso ter permissão para{" "}
              {[autonomy.ads && "aprovar mudanças nos anúncios", autonomy.organic && "publicar postagens"].filter(Boolean).join(" e ")}.
            </p>
          )}
          {autonomy.enabled && autonomy.organic && (
            <p className="text-muted-foreground">
              Ao desligar, as artes já agendadas continuam agendadas. Cancele em Postagens se precisar.
            </p>
          )}
          {autonomy.termsAccepted && autonomy.acceptedAt && (
            <p className="text-muted-foreground text-xs">
              Termo aceito em {format(new Date(autonomy.acceptedAt), "dd/MM/yyyy")}
              {autonomy.acceptedByName && ` por ${autonomy.acceptedByName}`}.
            </p>
          )}
        </CardContent>
      </Card>

      {autonomy.enabled && autonomy.ads && (
        <Card>
          <CardHeader>
            <CardTitle>Contas de anúncio</CardTitle>
            <CardDescription>O teto de verba, o modo sombra e as ações liberadas são de cada conta.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {autonomy.accounts.length === 0 && <p className="text-muted-foreground">Nenhuma conta de anúncio conectada.</p>}
            {autonomy.accounts.map((account) => (
              <div key={account.id}>
                <p className="font-medium">{account.name}</p>
                <p className="text-muted-foreground">{accountStatusLabel[account.status]}</p>
              </div>
            ))}
            {autonomy.accounts.length > 0 && (
              <Button asChild variant="outline" size="sm">
                <Link to={`/dashboard/client/${clientId}/ads?tab=autonomy`}>Abrir o mandato das contas</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ligar o mandato autônomo</DialogTitle>
            <DialogDescription>{autonomy.termsText}</DialogDescription>
          </DialogHeader>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={termsChecked} onCheckedChange={(checked) => setTermsChecked(checked === true)} />
            Li e autorizo
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTermsOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={!termsChecked || save.isPending} onClick={() => save.mutate({ enabled: true, acceptTerms: true })}>
              Ligar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
