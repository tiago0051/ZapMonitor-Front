import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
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

const MODES: { mode: AgencyMode; title: string; description: string }[] = [
  {
    mode: "SEMI_AUTONOMOUS",
    title: "Semi-autônomo",
    description: "A IA prepara e valida. Tudo que publica, gasta verba ou fala com o cliente espera você em “Para aprovar”, no Início.",
  },
  {
    mode: "AUTONOMOUS",
    title: "Autônomo",
    description:
      "A IA prepara, valida e executa o que passa em todas as regras abaixo. Só o que falha numa regra fica para você, com o motivo.",
  },
];

/** Modo da agência: semi-autônomo ou autônomo (o mandato da empresa), com as regras da aprovação autônoma. */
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
      toast.success(data.enabled ? "Agência no modo autônomo" : "Agência no modo semi-autônomo");
    },
  });

  if (autonomyQuery.isLoading) return <LoadingState label="Carregando o modo da agência..." />;
  const autonomy = autonomyQuery.data;
  if (!autonomy)
    return (
      <ErrorState
        message="Não foi possível carregar o modo da agência."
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
          <CardTitle id="tenant-autonomy-title">Modo da agência</CardTitle>
          <CardDescription>
            Vale para a empresa toda e define se uma entrega já validada pela IA ainda passa por você. “Parar tudo” volta para o
            semi-autônomo na hora.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div role="radiogroup" aria-labelledby="tenant-autonomy-title" className="grid gap-2 sm:grid-cols-2">
            {MODES.map((item) => {
              const selected = autonomy.mode === item.mode;
              const disabled = save.isPending || (item.mode === "AUTONOMOUS" && !autonomy.enabled && !autonomy.canEnable);
              return (
                <button
                  key={item.mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => !selected && toggle(item.mode === "AUTONOMOUS")}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                    selected ? "border-primary bg-primary/5 ring-primary/30 ring-2" : "hover:bg-muted",
                  )}
                >
                  <p className="font-medium">{item.title}</p>
                  <p className="text-muted-foreground mt-1 text-xs">{item.description}</p>
                </button>
              );
            })}
          </div>
          <p className="font-medium">No autônomo</p>
          <ul className="list-disc space-y-1 pl-5">
            {autonomy.organic && (
              <>
                <li>
                  As artes da pauta passam pelo guardião da marca e são agendadas sozinhas no dia previsto quando cumprem as regras.
                  Enquanto o guardião não concorda com as suas decisões em pelo menos {autonomy.rules.calibrationMinCases} artes, elas
                  continuam vindo para você.
                </li>
                <li>Postagem feita por quem não pode publicar continua indo para aprovação.</li>
              </>
            )}
            {autonomy.ads && (
              <>
                <li>
                  As mudanças nos anúncios (pausas, verba, testes e sugestões da análise do dia) são aplicadas sozinhas, dentro dos tetos e
                  das ações liberadas em cada conta.
                </li>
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

      <AutonomyRulesCard rules={autonomy.rules} />

      {autonomy.enabled && autonomy.ads && <NewCampaignsCard autonomy={autonomy} queryKey={queryKey} />}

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
            <DialogTitle>Passar para o modo autônomo</DialogTitle>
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

/** Autorização à parte: a IA cria campanhas novas e religa as pausadas que já venderam, sem aprovação. */
const NewCampaignsCard = ({ autonomy, queryKey }: { autonomy: TenantAutonomy; queryKey: (string | undefined)[] }) => {
  const { clientId } = useParams();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const save = useMutation({
    mutationFn: (body: { allowed: boolean; acceptTerms?: boolean }) => tenantAutonomyService.saveNewCampaigns(clientId!, body),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      setOpen(false);
      queryClient.setQueryData(queryKey, data);
      toast.success(data.newCampaigns ? "A IA pode criar campanhas" : "Campanha nova volta a pedir aprovação");
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle id="new-campaigns-title">Criar e religar campanhas sozinha</CardTitle>
        <CardDescription>
          Quando faz falta, a IA monta a campanha, gera as artes, cria pausada na Meta e ativa 1 hora depois. Você recebe um aviso e pode
          cancelar nesse prazo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex items-center gap-3">
          <Switch
            aria-labelledby="new-campaigns-title"
            checked={autonomy.newCampaigns}
            disabled={save.isPending || !autonomy.canEnable}
            onCheckedChange={(allowed) => {
              if (!allowed) return save.mutate({ allowed: false });
              setChecked(false);
              setOpen(true);
            }}
          />
          <span>{autonomy.newCampaigns ? "Ligado" : "Desligado: campanha nova espera a sua aprovação"}</span>
        </div>
        <ul className="list-disc space-y-1 pl-5">
          <li>A conta precisa ter teto de verba, histórico de gasto e a ação “criar testes” liberada.</li>
          <li>No máximo uma campanha nova a cada 14 dias e uma religada por semana em cada conta.</li>
          <li>
            Só volta ao ar a campanha pausada há mais de 14 dias, com 3 vendas ou mais nos últimos 90 dias dentro do custo máximo da conta.
          </li>
          <li>O que não passa na conferência fica em rascunho, com o motivo.</li>
        </ul>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar e religar campanhas sozinha</DialogTitle>
            <DialogDescription>{autonomy.newCampaignsTermsText}</DialogDescription>
          </DialogHeader>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} />
            Li e autorizo
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={!checked || save.isPending} onClick={() => save.mutate({ allowed: true, acceptTerms: true })}>
              Ligar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

/** Regras da aprovação autônoma: as gerais, o que sempre passa por você e o que a IA nunca faz. */
const AutonomyRulesCard = ({ rules }: { rules: AutonomyRules }) => (
  <Card>
    <CardHeader>
      <CardTitle>Regras da aprovação autônoma</CardTitle>
      <CardDescription>
        No autônomo, uma entrega só segue sem você quando cumpre todas. Basta uma falhar para ela ir para “Para aprovar”.
      </CardDescription>
    </CardHeader>
    <CardContent className="space-y-4 text-sm">
      <ul className="list-disc space-y-1 pl-5">
        {rules.general.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer font-medium">Sempre passa por você</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {rules.alwaysHuman
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <div key={group.kind}>
                <p className="text-muted-foreground text-xs font-medium">{group.label}</p>
                <ul className="list-disc pl-5">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      </details>
      <div>
        <p className="font-medium">A IA nunca faz, em nenhum modo</p>
        <ul className="text-muted-foreground list-disc space-y-1 pl-5">
          {rules.neverDoes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </CardContent>
  </Card>
);
