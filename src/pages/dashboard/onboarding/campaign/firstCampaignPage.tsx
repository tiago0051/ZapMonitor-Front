import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { metaAdsService } from "@/services/api/metaAdsService";
import { whatsappService } from "@/services/api/whatsappService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Loader2, Megaphone, RefreshCw, Sparkles } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { fieldSelectClassName } from "../../ads/campaign/campaignUtils";
import { pilotStepLabel } from "../../ads/pilot/pilotUtils";
import { FirstCampaignApproval } from "./firstCampaignApproval";
import { firstCampaignQueryKey, formatMoney, parseMoney } from "./firstCampaignUtils";

/**
 * Estação "Primeira campanha" do Começar: a IA pede a campanha com o que a entrevista respondeu (região, oferta, público
 * e verba de teste), monta as imagens e o cliente só aprova os anúncios e a verba por dia, publicando em um clique.
 */
export const FirstCampaignPage: FC = () => {
  const { client, access } = useClientContext();
  const baseUrl = useBaseUrl();
  const accountsQuery = useQuery({
    queryKey: ["metaAds", "accounts", client.id],
    queryFn: () => metaAdsService.findAccounts({ params: { clientId: client.id } }),
    enabled: access.adsEnabled,
  });
  const metaAccounts = (accountsQuery.data ?? []).filter((account) => account.platform === "META");
  const [accountId, setAccountId] = useState<string | null>(null);
  const account = metaAccounts.find((item) => item.id === accountId) ?? metaAccounts[0];

  return (
    <div className="mx-auto size-full max-w-4xl overflow-auto px-4 py-6">
      <div className="space-y-5">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to={`${baseUrl}/comecar`}>
            <ArrowLeft className="h-4 w-4" />
            Começar
          </Link>
        </Button>
        <header>
          <h1 className="text-2xl font-semibold">Primeira campanha</h1>
          <p className="text-muted-foreground text-sm">
            A IA monta a campanha com o que você contou do negócio. Você escolhe os anúncios e quanto gastar por dia; nada vai ao ar sem o
            seu clique.
          </p>
        </header>

        {accountsQuery.isLoading ? (
          <LoadingState className="py-16" />
        ) : accountsQuery.isError ? (
          <ErrorState message="Não foi possível carregar a conta de anúncios." onRetry={() => accountsQuery.refetch()} />
        ) : !account ? (
          <EmptyState
            icon={Megaphone}
            title="Conecte a conta de anúncios"
            description="A campanha usa a conta de anúncios da Meta (Facebook e Instagram) da empresa."
            action={
              <Button asChild>
                <Link to={`${baseUrl}/configuration?tab=metaAds`}>Conectar a Meta</Link>
              </Button>
            }
          />
        ) : (
          <>
            {metaAccounts.length > 1 && (
              <div className="grid max-w-sm gap-1">
                <Label htmlFor="first-campaign-account" className="text-xs">
                  Conta de anúncios
                </Label>
                <select
                  id="first-campaign-account"
                  className={fieldSelectClassName}
                  value={account.id}
                  onChange={(event) => setAccountId(event.target.value)}
                >
                  {metaAccounts.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <FirstCampaignFlow key={account.id} account={account} />
          </>
        )}
      </div>
    </div>
  );
};

const FirstCampaignFlow: FC<{ account: AdAccount }> = ({ account }) => {
  const { client } = useClientContext();
  const queryKey = firstCampaignQueryKey(client.id, account.id);
  const [redo, setRedo] = useState(false);
  const [result, setResult] = useState<AdFirstCampaignPublishResult | null>(null);
  const query = useQuery({
    queryKey,
    queryFn: () => adAutonomyService.findFirstCampaign({ params: { clientId: client.id, accountId: account.id } }),
    // Enquanto o piloto monta, acompanha as etapas
    refetchInterval: (current) => (current.state.data?.run?.status === "RUNNING" ? 4000 : false),
  });
  const campaign = query.data;

  if (query.isLoading) return <LoadingState className="py-10" />;
  if (query.isError || !campaign)
    return (
      <ErrorState message="Não foi possível carregar a primeira campanha." onRetry={() => query.refetch()} isRetrying={query.isFetching} />
    );

  const run = campaign.run;
  const draft = campaign.draft;
  const published = !!draft && (draft.status === "PUBLISHED" || draft.status === "ACTIVE");

  if (published) return <FirstCampaignPublished campaign={campaign} result={result} />;
  if (run?.status === "RUNNING")
    return (
      <div className="flex items-start gap-3 rounded-lg border p-4">
        <Loader2 className="text-primary mt-0.5 h-5 w-5 animate-spin" aria-hidden />
        <div className="space-y-1 text-sm">
          <p className="font-medium">A IA está montando a sua campanha</p>
          <p className="text-muted-foreground">
            {run.step ? pilotStepLabel[run.step as AdPilotStep] : "Na fila"}… Leva alguns minutos; pode sair da tela.
          </p>
        </div>
      </div>
    );

  const hasDraft = !!draft && !!run && run.status !== "FAILED" && campaign.creatives.length > 0;
  return (
    <div className="space-y-5">
      {run?.status === "FAILED" && run.error && (
        <p className="text-destructive rounded-lg border p-3 text-sm">A montagem anterior falhou: {run.error}</p>
      )}
      {hasDraft && !redo ? (
        <>
          {run?.summary && <p className="text-muted-foreground text-sm">{run.summary}</p>}
          <FirstCampaignApproval campaign={campaign} onPublished={setResult} />
          <Button variant="ghost" size="sm" onClick={() => setRedo(true)}>
            <RefreshCw className="h-4 w-4" />
            Pedir outra campanha
          </Button>
        </>
      ) : (
        <FirstCampaignRequest
          campaign={campaign}
          onRequested={() => setRedo(false)}
          onCancel={hasDraft ? () => setRedo(false) : undefined}
        />
      )}
    </div>
  );
};

/** O pedido já preenchido pela entrevista: o cliente confere a região e a verba e manda a IA montar. */
const FirstCampaignRequest: FC<{ campaign: AdFirstCampaign; onRequested: () => void; onCancel?: () => void }> = ({
  campaign,
  onRequested,
  onCancel,
}) => {
  const { client, can } = useClientContext();
  const baseUrl = useBaseUrl();
  const queryClient = useQueryClient();
  const params = { clientId: client.id, accountId: campaign.accountId };
  const { prefill, currency } = campaign;
  const [region, setRegion] = useState(prefill.region ?? "");
  const [budget, setBudget] = useState(formatMoney(prefill.testDailyBudget));
  const [configurationId, setConfigurationId] = useState("");

  const brandQuery = useQuery({
    queryKey: ["metaAds", "pilotBrand", client.id, campaign.accountId],
    queryFn: () => metaAdsService.findBrandProfile({ params }),
  });
  const configurationsQuery = useQuery({
    queryKey: ["whatsappConfigurations", client.id, "ads"],
    queryFn: () => whatsappService.findAllConfigurations({ params: { clientId: client.id }, queries: { page: 1, take: 100 } }),
  });
  const configurations = (configurationsQuery.data?.items ?? []).filter((item) => item.enabled);
  const brand = brandQuery.data;
  const selectedConfiguration = configurationId || brand?.whatsappConfigurationId || configurations[0]?.id || "";

  const start = useMutation({
    mutationFn: () =>
      adAutonomyService.startFirstCampaign({
        params,
        body: {
          region: region.trim() || null,
          testDailyBudget: parseMoney(budget) || null,
          whatsappConfigurationId: selectedConfiguration || null,
        },
      }),
    onError: requestErrorHandling,
    onSuccess: (value) => {
      queryClient.setQueryData(firstCampaignQueryKey(client.id, campaign.accountId), value);
      onRequested();
      toast.success("A IA começou a montar. Em alguns minutos os anúncios aparecem aqui para você aprovar.");
    },
  });

  const hasBase = !!brand?.profile || !!brand?.baseText?.trim();
  const budgetValue = parseMoney(budget);
  const facts = [
    { label: "O que vende", value: prefill.product },
    { label: "Oferta", value: prefill.offer },
    { label: "Para quem", value: prefill.audience },
  ];

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h2 className="text-base font-semibold">O pedido para a IA</h2>
        <p className="text-muted-foreground text-sm">Veio da entrevista. Confira a região e a verba de teste.</p>
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-3">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt className="text-muted-foreground text-xs">{fact.label}</dt>
            <dd className={cn(!fact.value && "text-muted-foreground")}>{fact.value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      {!prefill.product && (
        <p className="text-sm">
          Responda a{" "}
          <Link to={`${baseUrl}/comecar/entrevista`} className="text-primary underline">
            entrevista
          </Link>{" "}
          para a campanha falar do seu negócio.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1">
          <Label htmlFor="first-campaign-region" className="text-xs">
            Onde anunciar
          </Label>
          <Input
            id="first-campaign-region"
            placeholder="Ex.: RJ, Niterói (vazio = Brasil todo)"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="first-campaign-request-budget" className="text-xs">
            Verba de teste por anúncio, por dia ({currency})
          </Label>
          <Input
            id="first-campaign-request-budget"
            inputMode="decimal"
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
          />
        </div>
        {configurations.length > 1 && (
          <div className="grid gap-1">
            <Label htmlFor="first-campaign-number" className="text-xs">
              WhatsApp que recebe as conversas
            </Label>
            <select
              id="first-campaign-number"
              className={fieldSelectClassName}
              value={selectedConfiguration}
              onChange={(event) => setConfigurationId(event.target.value)}
            >
              {configurations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.phoneNumber}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {brandQuery.isSuccess && !hasBase && (
        <p className="text-sm">
          Falta a base da marca. Faça a{" "}
          <Link to={`${baseUrl}/comecar/entrevista`} className="text-primary underline">
            entrevista
          </Link>{" "}
          ou preencha a identidade da marca.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!can("ads.manage") || !hasBase || budgetValue < 5 || start.isPending} onClick={() => start.mutate()}>
          {start.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Pedir a campanha para a IA
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Voltar aos anúncios montados
          </Button>
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        {campaign.quota.unlimited
          ? "A IA escreve de 3 a 5 anúncios e cria as imagens (sem limite durante os testes)."
          : `A IA escreve de 3 a 5 anúncios e cria as imagens dentro da cota do mês (${campaign.quota.left} de ${campaign.quota.limit} restantes).`}
      </p>
    </section>
  );
};

/** Depois de publicar: no ar (ou o motivo de ter ficado pausada) e o que acontece a seguir. */
const FirstCampaignPublished: FC<{ campaign: AdFirstCampaign; result: AdFirstCampaignPublishResult | null }> = ({ campaign, result }) => {
  const { client, can } = useClientContext();
  const baseUrl = useBaseUrl();
  const queryClient = useQueryClient();
  const draft = campaign.draft!;
  const active = draft.status === "ACTIVE";

  const activate = useMutation({
    mutationFn: () => metaAdsService.activateDraft({ params: { clientId: client.id, draftId: draft.id } }),
    onError: requestErrorHandling,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: firstCampaignQueryKey(client.id, campaign.accountId) });
      toast.success("Campanha ligada.");
    },
  });

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border p-4",
          active && "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30",
        )}
      >
        <CheckCircle2 className={cn("mt-0.5 h-5 w-5 shrink-0", active ? "text-emerald-600" : "text-muted-foreground")} aria-hidden />
        <div className="min-w-0 space-y-1 text-sm">
          <p className="font-medium">
            {active
              ? `Campanha no ar: ${formatMoney(draft.dailyBudget ?? 0)} ${campaign.currency} por dia`
              : "A campanha foi criada, mas ainda está pausada"}
          </p>
          {!active && result?.activationError && <p className="text-muted-foreground">{result.activationError}</p>}
          <p className="text-muted-foreground">A Meta revisa os anúncios antes de mostrar (de algumas horas até 2 dias).</p>
          {result?.cycleError && (
            <p className="text-muted-foreground">
              A campanha de testes subiu, mas a de escala não: {result.cycleError} Dá para montar depois em Anúncios › Autônomo.
            </p>
          )}
        </div>
      </div>
      {!active && can("ads.approve") && (
        <Button disabled={activate.isPending} onClick={() => activate.mutate()}>
          {activate.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Ligar agora
        </Button>
      )}
      {campaign.cycle?.cleanAccount && (
        <div className="space-y-1 rounded-lg border p-4 text-sm">
          <p className="font-medium">Como a IA acompanha daqui para frente</p>
          <p className="text-muted-foreground">
            Cada anúncio roda no próprio teste. Todo dia a IA olha os números e sugere pausar o que não vende, mover a verba ou levar o
            vencedor para a escala. Nas primeiras semanas você aprova cada sugestão
            {campaign.shadowActive ? " e um placar mostra quantas ela acertou" : ""}.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to={`${baseUrl}/ads?tab=cycle`}>Ver os testes</Link>
        </Button>
        {campaign.shadowActive && (
          <Button asChild variant="outline" size="sm">
            <Link to={`${baseUrl}/ads?tab=shadow`}>Placar da IA</Link>
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <Link to={`${baseUrl}/ads?tab=creative-bank`}>Próximos anúncios</Link>
        </Button>
        <Button asChild size="sm">
          <Link to={`${baseUrl}/comecar`}>Voltar ao Começar</Link>
        </Button>
      </div>
    </div>
  );
};
