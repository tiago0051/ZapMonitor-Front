import { useConfirm } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { onboardingQueryKey } from "@/hooks/use-onboarding";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { requestErrorHandling, requestErrorMessage } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageOff, Loader2, Rocket, Sparkles } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { FIRST_CAMPAIGN_MAX_CREATIVES, formatMoney, parseMoney } from "./firstCampaignUtils";

type Props = {
  campaign: AdFirstCampaign;
  onPublished: (result: AdFirstCampaignPublishResult) => void;
};

/**
 * Um passo só: o cliente marca os criativos, vê a verba por dia e, se a conta ainda não tem mandato, aceita os limites
 * sugeridos pela IA. O botão publica e liga; nada gasta antes desse clique.
 */
export const FirstCampaignApproval: FC<Props> = ({ campaign, onPublished }) => {
  const { client, can } = useClientContext();
  const baseUrl = useBaseUrl();
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const params = { clientId: client.id, accountId: campaign.accountId };
  const currency = campaign.currency;
  const withArt = campaign.creatives.filter((creative) => creative.hasArt);
  const [approved, setApproved] = useState<string[]>(() => withArt.slice(0, FIRST_CAMPAIGN_MAX_CREATIVES).map((creative) => creative.key));
  const [budget, setBudget] = useState(() => formatMoney(campaign.prefill.testDailyBudget));
  const suggestion = campaign.suggestion;
  const [maxCost, setMaxCost] = useState(() => (suggestion?.values.maxCostPerSale ? formatMoney(suggestion.values.maxCostPerSale) : ""));
  const [dailyCap, setDailyCap] = useState(() => (suggestion?.values.dailyBudgetCap ? formatMoney(suggestion.values.dailyBudgetCap) : ""));
  const [acceptMandate, setAcceptMandate] = useState(false);

  const budgetValue = parseMoney(budget);
  const total = Math.round(budgetValue * approved.length * 100) / 100;
  const cap = campaign.mandateDefined ? (campaign.mandate?.dailyBudgetCap ?? null) : parseMoney(dailyCap) || null;
  const overCap = cap !== null && total > cap + 0.001;
  const maxCostValue = parseMoney(maxCost);
  const mandateReady = campaign.mandateDefined || (!!suggestion && acceptMandate && maxCostValue > 0);
  const draftId = campaign.draft?.id;
  const canPublish =
    can("ads.approve") &&
    !!draftId &&
    approved.length > 0 &&
    budgetValue >= 5 &&
    !overCap &&
    mandateReady &&
    campaign.run?.status !== "RUNNING";

  const suggest = useMutation({
    mutationFn: () => adAutonomyService.suggestFirstCampaignMandate({ params, testDailyBudget: budgetValue || null }),
    onError: requestErrorHandling,
    onSuccess: (value) => {
      setMaxCost(value.values.maxCostPerSale ? formatMoney(value.values.maxCostPerSale) : "");
      setDailyCap(value.values.dailyBudgetCap ? formatMoney(value.values.dailyBudgetCap) : "");
      queryClient.invalidateQueries({ queryKey: ["adAutonomy", "firstCampaign", client.id, campaign.accountId] });
    },
  });

  const publish = useMutation({
    mutationFn: (confirmValidation: boolean = false) =>
      adAutonomyService.publishFirstCampaign({
        params,
        body: {
          draftId: draftId!,
          approvedKeys: approved,
          testDailyBudget: budgetValue,
          mandate: campaign.mandateDefined
            ? null
            : { accept: acceptMandate, maxCostPerSale: maxCostValue || null, dailyBudgetCap: parseMoney(dailyCap) || null },
          confirmValidation,
        },
      }),
    onError: async (error) => {
      // Validador de campanha reprovou ou ficou em dúvida: a pessoa pode discordar e publicar mesmo assim
      const message = requestErrorMessage(error);
      if (!message.startsWith("O validador de campanha")) return requestErrorHandling(error);
      const ok = await confirm({
        title: "O validador de campanha não aprovou",
        description: message,
        confirmLabel: "Publicar mesmo assim",
        cancelLabel: "Ajustar",
      });
      if (ok) publish.mutate(true);
    },
    onSuccess: (result) => {
      queryClient.setQueryData(["adAutonomy", "firstCampaign", client.id, campaign.accountId], result.campaign);
      queryClient.invalidateQueries({ queryKey: onboardingQueryKey(client.id) });
      onPublished(result);
      toast.success(result.activated ? "Campanha publicada e ligada." : "Campanha criada; falta ligar.");
    },
  });

  const toggle = (key: string) =>
    setApproved((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : current.length >= FIRST_CAMPAIGN_MAX_CREATIVES
          ? current
          : [...current, key],
    );

  return (
    <div className="space-y-5">
      {confirmDialog}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">1. Escolha os anúncios</h2>
          <p className="text-muted-foreground text-sm">
            Marque de 1 a {FIRST_CAMPAIGN_MAX_CREATIVES}. O ideal são 3: assim dá para ver qual atrai mais clientes.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {campaign.creatives.map((creative) => {
            const isApproved = approved.includes(creative.key);
            return (
              <li
                key={creative.key}
                className={cn("space-y-2 rounded-lg border p-3", isApproved && "border-primary ring-primary/30 ring-1")}
              >
                {creative.previewUrl ? (
                  creative.mediaType === "VIDEO" ? (
                    <video
                      src={creative.previewUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-square w-full rounded bg-black"
                    />
                  ) : (
                    <img src={creative.previewUrl} alt={creative.headline} className="aspect-square w-full rounded object-cover" />
                  )
                ) : (
                  <div className="bg-muted text-muted-foreground flex aspect-square w-full flex-col items-center justify-center gap-2 rounded p-3 text-center text-xs">
                    <ImageOff className="h-6 w-6" aria-hidden />
                    Sem imagem ainda
                    {draftId && (
                      <Button asChild size="sm" variant="outline">
                        <Link to={`${baseUrl}/ads?draft=${draftId}`}>Criar no estúdio</Link>
                      </Button>
                    )}
                  </div>
                )}
                <p className="text-sm font-medium">{creative.headline}</p>
                <p className="text-muted-foreground line-clamp-4 text-xs whitespace-pre-line">{creative.primaryText}</p>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={isApproved}
                    disabled={!creative.hasArt || (!isApproved && approved.length >= FIRST_CAMPAIGN_MAX_CREATIVES)}
                    onCheckedChange={() => toggle(creative.key)}
                  />
                  {creative.hasArt ? "Usar este anúncio" : "Precisa de imagem para usar"}
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">2. Quanto gastar por dia</h2>
          <p className="text-muted-foreground text-sm">
            {campaign.structure === "CYCLE"
              ? "Cada anúncio roda no próprio teste com esta verba. Quando um vender dentro do custo que você aceita, o sistema sugere levá-lo para a escala — sempre com a sua aprovação."
              : "Cada anúncio escolhido recebe esta verba por dia."}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <Label htmlFor="first-campaign-budget" className="text-xs">
              Por anúncio, por dia ({currency})
            </Label>
            <Input
              id="first-campaign-budget"
              inputMode="decimal"
              className="w-32"
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
            />
          </div>
          <p className={cn("text-sm", overCap && "text-destructive")}>
            Total:{" "}
            <strong>
              {formatMoney(total)} {currency} por dia
            </strong>{" "}
            ({approved.length} anúncio(s))
            {overCap && ` — passa do teto de ${formatMoney(cap!)} ${currency} por dia`}
          </p>
        </div>
        {budgetValue > 0 && budgetValue < 5 && <p className="text-destructive text-xs">O mínimo é 5 {currency} por anúncio por dia.</p>}
      </section>

      {!campaign.mandateDefined && (
        <section className="space-y-3 rounded-lg border p-4">
          <div>
            <h2 className="text-base font-semibold">3. Os limites da IA</h2>
            <p className="text-muted-foreground text-sm">
              A IA nunca passa destes valores. Como a conta é nova, nas primeiras semanas ela só sugere mudanças e você aprova cada uma; o
              placar de acertos mostra quando dá para confiar mais.
            </p>
          </div>
          {!suggestion ? (
            <Button variant="outline" disabled={suggest.isPending || !can("ads.manage")} onClick={() => suggest.mutate()}>
              {suggest.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Pedir os limites para a IA
            </Button>
          ) : (
            <>
              {suggestion.summary && <p className="text-sm">{suggestion.summary}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1">
                  <Label htmlFor="first-campaign-max-cost" className="text-xs">
                    Quanto aceita pagar, no máximo, por uma venda ({currency})
                  </Label>
                  <Input
                    id="first-campaign-max-cost"
                    inputMode="decimal"
                    value={maxCost}
                    onChange={(event) => setMaxCost(event.target.value)}
                  />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="first-campaign-daily-cap" className="text-xs">
                    Teto de gasto por dia ({currency})
                  </Label>
                  <Input
                    id="first-campaign-daily-cap"
                    inputMode="decimal"
                    value={dailyCap}
                    onChange={(event) => setDailyCap(event.target.value)}
                  />
                </div>
              </div>
              {suggestion.explanations.length > 0 && (
                <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-xs">
                  {suggestion.explanations
                    .filter((item) => item.field === "maxCostPerSale" || item.field === "dailyBudgetCap")
                    .map((item) => (
                      <li key={item.field}>{item.why}</li>
                    ))}
                </ul>
              )}
              <label className="flex items-start gap-2 text-sm">
                <Checkbox checked={acceptMandate} onCheckedChange={(value) => setAcceptMandate(value === true)} className="mt-0.5" />
                Aceito estes limites para a IA dos anúncios
              </label>
              {acceptMandate && !(maxCostValue > 0) && <p className="text-destructive text-xs">Diga quanto aceita pagar por uma venda.</p>}
            </>
          )}
        </section>
      )}

      {campaign.draft?.status === "FAILED" && campaign.draft.error && (
        <p className="text-destructive rounded-lg border p-3 text-sm">A última tentativa parou: {campaign.draft.error}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="lg"
          disabled={!canPublish || publish.isPending}
          onClick={async () => {
            const ok = await confirm({
              title: "Publicar e ligar a campanha?",
              description: `A campanha começa a gastar até ${formatMoney(total)} ${currency} por dia com ${approved.length} anúncio(s). Dá para pausar a qualquer momento em Anúncios.`,
              confirmLabel: "Publicar e ligar",
            });
            if (ok) publish.mutate(false);
          }}
        >
          {publish.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
          Publicar e ligar · {formatMoney(total)} {currency}/dia
        </Button>
        {!can("ads.approve") && <p className="text-muted-foreground text-xs">Quem publica é quem aprova os anúncios da empresa.</p>}
        {publish.isPending && <p className="text-muted-foreground text-xs">Criando tudo na Meta; leva até um minuto.</p>}
      </div>
    </div>
  );
};
