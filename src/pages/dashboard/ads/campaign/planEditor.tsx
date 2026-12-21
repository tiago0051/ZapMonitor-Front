import { useConfirm } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { undoableAction } from "@/lib/undoToast";
import { cn } from "@/lib/utils";
import { creativeStudioService } from "@/services/api/creativeStudioService";
import { requestErrorHandling } from "@/utils/request";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Film, GalleryHorizontal, Image as ImageIcon, Palette, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { AdvisorText } from "../components/advisorText";
import { MetricHelp } from "../components/metricHelp";
import { CreativeStudioDialog } from "../../studio/creativeStudioDialog";
import { AdsAssetLibrary } from "./adsAssetLibrary";
import { fieldSelectClassName } from "./campaignUtils";
import { PLAN_CATEGORY_ELEMENT_ID, planCreativeElementId } from "./complianceUtils";
import { CAROUSEL_MAX_CARDS, CAROUSEL_MIN_CARDS } from "./publishChecklistUtils";
import { CountryPicker } from "./countryPicker";
import { LocationPicker } from "./locationPicker";
import type { CampaignAudienceOption } from "./useCampaignOptions";
import { toast } from "sonner";

const textarea = "border-input bg-background min-h-16 w-full rounded-md border px-3 py-2 text-sm";

const specialCategoryLabel: Record<SpecialAdCategory, string> = {
  NONE: "Nenhuma",
  FINANCIAL_PRODUCTS_SERVICES: "Produtos e serviços financeiros (crédito, seguro…)",
  EMPLOYMENT: "Emprego",
  HOUSING: "Moradia",
};

const nextKey = (prefix: string, keys: string[]) => {
  let index = keys.length + 1;
  while (keys.includes(`${prefix}-${index}`)) index++;
  return `${prefix}-${index}`;
};

type AudiencePickerProps = { label: string; selected: string[]; audiences: CampaignAudienceOption[]; onChange: (ids: string[]) => void };

const AudiencePicker: FC<AudiencePickerProps> = ({ label, selected, audiences, onChange }) => (
  <Popover>
    <PopoverTrigger asChild>
      <Button type="button" variant="outline" size="sm" className="h-8 justify-start text-xs font-normal">
        {label}: {selected.length ? `${selected.length} público(s)` : "nenhum"}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" className="max-h-72 w-72 space-y-1 overflow-y-auto">
      {audiences.length === 0 && (
        <p className="text-muted-foreground text-xs">Nenhum público na conta. Crie a partir do CRM na aba Públicos.</p>
      )}
      {audiences.map((audience) => (
        <label key={audience.id} className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={selected.includes(audience.id)}
            onCheckedChange={(checked) => onChange(checked ? [...selected, audience.id] : selected.filter((id) => id !== audience.id))}
          />
          <span className="truncate">
            {audience.name}
            {audience.origin === "crm" && <span className="text-muted-foreground"> · CRM</span>}
            {audience.isLookalike && <span className="text-muted-foreground"> · semelhante</span>}
          </span>
        </label>
      ))}
    </PopoverContent>
  </Popover>
);

type AssetPickerProps = { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode };

/** Biblioteca de criativos em janela (computador) ou painel de baixo (celular) para escolher o criativo do anúncio. */
const AssetPicker: FC<AssetPickerProps> = ({ open, onOpenChange, children }) => {
  const isMobile = useIsMobile();
  const title = "Escolha a imagem ou o vídeo";
  const description = "Toque em um criativo da biblioteca ou envie um novo.";

  if (isMobile)
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-4">{children}</div>
        </SheetContent>
      </Sheet>
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};

// Onde vai a mídia escolhida: o anúncio único ou um cartão do carrossel
type MediaTarget = { creativeKey: string; cardKey: string | null };

type MediaSlotProps = {
  asset: AdCreativeAsset | undefined;
  disabled: boolean;
  highlightStudio: boolean;
  onPick: () => void;
  onStudio: () => void;
};

/** Miniatura da imagem ou vídeo com os botões de escolher na biblioteca e criar no estúdio. */
const MediaSlot: FC<MediaSlotProps> = ({ asset, disabled, highlightStudio, onPick, onStudio }) => {
  const missingAsset = !asset;
  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={disabled}
        onClick={onPick}
        className={cn(
          "bg-muted text-muted-foreground flex aspect-square w-24 items-center justify-center overflow-hidden rounded border text-[10px]",
          missingAsset && "border-dashed border-amber-500 text-amber-700 dark:text-amber-400",
        )}
        aria-label={asset ? `Trocar o criativo (${asset.name})` : "Escolher imagem ou vídeo"}
        title={asset?.name ?? "Escolher imagem ou vídeo"}
      >
        {asset?.previewUrl ? (
          <img src={asset.previewUrl} alt={asset.name} className="h-full w-full object-cover" />
        ) : asset ? (
          <Film className="h-6 w-6" />
        ) : (
          "Escolher criativo"
        )}
      </button>
      {missingAsset && (
        <p className="flex w-24 items-start gap-1 text-[11px] text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-px h-3 w-3 shrink-0" />
          Sem imagem ou vídeo
        </p>
      )}
      {!disabled && (
        <div className="grid w-24 gap-1">
          <Button type="button" size="sm" variant="outline" className="h-7 px-1 text-[11px]" onClick={onPick}>
            {asset ? "Trocar" : "Escolher existente"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={highlightStudio ? "default" : "outline"}
            className="h-7 px-1 text-[11px]"
            onClick={onStudio}
          >
            <Palette className="h-3 w-3" aria-hidden />
            Criar no estúdio
          </Button>
        </div>
      )}
    </div>
  );
};

type PlanEditorProps = {
  account: AdAccount;
  plan: AdCampaignPlan;
  audiences: CampaignAudienceOption[];
  assets: AdCreativeAsset[];
  disabled: boolean;
  onChange: (plan: AdCampaignPlan) => void;
};

/** Plano editável: campanha, conjuntos com público, anúncios com textos e criativo, e o teste A/B. */
export const PlanEditor: FC<PlanEditorProps> = ({ account, plan, audiences, assets, disabled, onChange }) => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();
  const [pickingAssetFor, setPickingAssetFor] = useState<MediaTarget | null>(null);
  // Anúncio (ou cartão do carrossel) cuja arte está sendo criada no estúdio
  const [studioFor, setStudioFor] = useState<MediaTarget | null>(null);
  const studioCreative = plan.creatives.find((creative) => creative.key === studioFor?.creativeKey) ?? null;
  const studioCardIndex = studioFor?.cardKey ? (studioCreative?.cards ?? []).findIndex((card) => card.key === studioFor.cardKey) : -1;
  const studioBrief = studioCreative?.creativeBrief ?? null;
  const pickingCreative = plan.creatives.find((creative) => creative.key === pickingAssetFor?.creativeKey);
  const pickingAssetId =
    (pickingAssetFor?.cardKey
      ? pickingCreative?.cards?.find((card) => card.key === pickingAssetFor.cardKey)?.assetId
      : pickingCreative?.assetId) ?? null;
  const studioAssetId = studioFor?.cardKey ? studioCreative?.cards?.[studioCardIndex]?.assetId : studioCreative?.assetId;
  const set = (changes: Partial<AdCampaignPlan>) => onChange({ ...plan, ...changes });
  const setAdSet = (key: string, changes: Partial<AdPlanAdSet>) =>
    set({ adSets: plan.adSets.map((adSet) => (adSet.key === key ? { ...adSet, ...changes } : adSet)) });
  const setCreative = (key: string, changes: Partial<AdPlanCreative>) =>
    set({ creatives: plan.creatives.map((creative) => (creative.key === key ? { ...creative, ...changes } : creative)) });
  const special = plan.specialAdCategory !== "NONE";

  const findCreative = (key: string) => plan.creatives.find((creative) => creative.key === key);
  const setCard = (creativeKey: string, cardKey: string, changes: Partial<AdPlanCarouselCard>) => {
    const creative = findCreative(creativeKey);
    if (!creative) return;
    setCreative(creativeKey, { cards: (creative.cards ?? []).map((card) => (card.key === cardKey ? { ...card, ...changes } : card)) });
  };
  const setMedia = (target: MediaTarget, assetId: string) =>
    target.cardKey ? setCard(target.creativeKey, target.cardKey, { assetId }) : setCreative(target.creativeKey, { assetId });
  const newCard = (cards: AdPlanCarouselCard[], changes: Partial<AdPlanCarouselCard> = {}): AdPlanCarouselCard => ({
    key: nextKey(
      "card",
      cards.map((card) => card.key),
    ),
    assetId: null,
    headline: "",
    description: null,
    ...changes,
  });
  // Ao virar carrossel, o primeiro cartão herda a mídia e os textos do anúncio único; ao voltar, o anúncio herda os do primeiro cartão.
  // Os cartões ficam guardados para não se perderem se a pessoa alternar de novo
  const setFormat = (creative: AdPlanCreative, format: AdPlanCreativeFormat) => {
    if (format === "CAROUSEL") {
      let cards = creative.cards?.length ? creative.cards : [];
      if (!cards.length) {
        const first = newCard([], { assetId: creative.assetId, headline: creative.headline, description: creative.description });
        cards = [first, newCard([first])];
      }
      setCreative(creative.key, { format, cards });
      return;
    }
    const first = creative.cards?.[0];
    setCreative(creative.key, {
      format,
      assetId: creative.assetId ?? first?.assetId ?? null,
      headline: creative.headline.trim() ? creative.headline : (first?.headline ?? ""),
      description: creative.description ?? first?.description ?? null,
    });
  };
  const addCard = (creative: AdPlanCreative) => {
    const cards = creative.cards ?? [];
    setCreative(creative.key, { cards: [...cards, newCard(cards)] });
  };
  const removeCard = (creative: AdPlanCreative, cardKey: string) =>
    setCreative(creative.key, { cards: (creative.cards ?? []).filter((card) => card.key !== cardKey) });

  // A versão escolhida no estúdio sobe para a biblioteca da conta e vira a arte do anúncio
  const useFromStudio = async (generation: CreativeGeneration) => {
    const target = studioFor;
    try {
      const asset = await creativeStudioService.sendToAds(client.id, generation.id, account.id);
      await queryClient.invalidateQueries({ queryKey: ["metaAds", "assets"] });
      if (target) setMedia(target, asset.id);
      toast.success(asset.type === "VIDEO" ? "Vídeo enviado; a Meta leva alguns minutos para processar" : "Arte ligada ao anúncio");
    } catch (error) {
      requestErrorHandling(error);
      throw error;
    }
  };
  const { confirm, confirmDialog } = useConfirm();
  // Plano mais recente, para o "Desfazer" devolver o anúncio sem perder o que foi editado depois
  const planRef = useRef(plan);
  useEffect(() => {
    planRef.current = plan;
  }, [plan]);

  const removeAdSet = async (adSet: AdPlanAdSet) => {
    const adsCount = plan.creatives.filter((creative) => creative.adSetKey === adSet.key).length;
    if (
      adsCount > 0 &&
      !(await confirm({
        title: `Tirar o conjunto "${adSet.name}"?`,
        description: `Os ${adsCount} anúncio(s) dele também saem do plano.`,
        confirmLabel: "Tirar conjunto",
        destructive: true,
      }))
    )
      return;
    const current = planRef.current;
    onChange({
      ...current,
      adSets: current.adSets.filter((item) => item.key !== adSet.key),
      creatives: current.creatives.filter((creative) => creative.adSetKey !== adSet.key),
    });
  };
  const removeCreative = (creative: AdPlanCreative) => {
    const index = plan.creatives.findIndex((item) => item.key === creative.key);
    set({ creatives: plan.creatives.filter((item) => item.key !== creative.key) });
    undoableAction({
      message: `"${creative.name}" saiu do plano`,
      commit: () => undefined,
      onUndo: () => {
        const current = planRef.current;
        const creatives = [...current.creatives];
        creatives.splice(Math.min(index, creatives.length), 0, creative);
        onChange({ ...current, creatives });
      },
    });
  };

  const addAdSet = () => {
    const key = nextKey(
      "set",
      plan.adSets.map((adSet) => adSet.key),
    );
    set({
      adSets: [
        ...plan.adSets,
        {
          key,
          name: `Conjunto ${plan.adSets.length + 1}`,
          ageMin: 18,
          ageMax: 65,
          countries: ["BR"],
          advantageAudience: true,
          includeAudienceIds: [],
          excludeAudienceIds: [],
          rationale: null,
        },
      ],
    });
  };
  const addCreative = (adSetKey: string) => {
    const key = nextKey(
      "ad",
      plan.creatives.map((creative) => creative.key),
    );
    set({
      creatives: [
        ...plan.creatives,
        {
          key,
          adSetKey,
          name: `Anúncio ${plan.creatives.length + 1}`,
          primaryText: "",
          headline: "",
          description: null,
          welcomeMessage: "",
          assetId: null,
          advantageEnhancements: true,
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      {confirmDialog}
      {plan.reasoning && (
        <div className="border-primary/20 bg-primary/5 rounded-lg border p-3">
          <p className="text-primary mb-1 text-xs font-semibold">Por que este plano</p>
          <AdvisorText text={plan.reasoning} />
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1">
          <Label htmlFor="plan-name" className="text-xs">
            Nome da campanha
          </Label>
          <Input
            id="plan-name"
            maxLength={200}
            disabled={disabled}
            value={plan.campaignName}
            onChange={(event) => set({ campaignName: event.target.value })}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor={PLAN_CATEGORY_ELEMENT_ID} className="text-xs">
            Categoria especial
          </Label>
          <select
            id={PLAN_CATEGORY_ELEMENT_ID}
            className={fieldSelectClassName}
            disabled={disabled}
            value={plan.specialAdCategory}
            onChange={(event) => set({ specialAdCategory: event.target.value as SpecialAdCategory })}
          >
            {(Object.keys(specialCategoryLabel) as SpecialAdCategory[]).map((category) => (
              <option key={category} value={category}>
                {specialCategoryLabel[category]}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <Label htmlFor="plan-budget" className="text-xs">
            Verba diária ({account.currency})
          </Label>
          <Input
            id="plan-budget"
            type="number"
            min={1}
            step="0.01"
            disabled={disabled}
            value={plan.dailyBudget || ""}
            onChange={(event) => set({ dailyBudget: event.target.valueAsNumber || 0 })}
          />
        </div>
      </div>
      {special && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Na categoria especial a Meta não deixa limitar idade e gênero nem usar público semelhante; a idade vai de 18 a 65.
        </p>
      )}

      {plan.adSets.length > 1 && !plan.abTest.enabled && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <Checkbox
            checked={!!plan.adSetBudget}
            disabled={disabled}
            onCheckedChange={(checked) => set({ adSetBudget: checked === true })}
          />
          Verba separada por conjunto
          <span className="text-muted-foreground text-xs">
            {plan.adSetBudget
              ? `${account.currency} ${(Math.round((plan.dailyBudget / plan.adSets.length) * 100) / 100).toFixed(2)} por dia em cada conjunto`
              : "a campanha distribui a verba entre os conjuntos"}
          </span>
        </label>
      )}

      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={plan.abTest.enabled}
          disabled={disabled}
          onCheckedChange={(checked) => set({ abTest: { ...plan.abTest, enabled: checked === true } })}
        />
        Teste A/B entre dois conjuntos
        {plan.abTest.enabled && (
          <select
            aria-label="O que o teste compara"
            className={`${fieldSelectClassName} h-8 text-xs`}
            disabled={disabled}
            value={plan.abTest.variable}
            onChange={(event) => set({ abTest: { ...plan.abTest, variable: event.target.value as AdCampaignPlan["abTest"]["variable"] } })}
          >
            <option value="creative">comparando criativos</option>
            <option value="audience">comparando públicos</option>
          </select>
        )}
      </label>
      {plan.abTest.enabled && (
        <div className="space-y-1">
          <p className="text-muted-foreground text-xs">
            A verba é dividida igualmente entre os dois conjuntos para a comparação ser justa.
          </p>
          <Label htmlFor="ab-test-hypothesis" className="text-xs">
            O que você quer descobrir (hipótese)
          </Label>
          <textarea
            id="ab-test-hypothesis"
            className={textarea}
            maxLength={2000}
            disabled={disabled}
            placeholder="O anúncio com preço vende com menor custo por venda que o de dor"
            value={plan.abTest.hypothesis ?? ""}
            onChange={(event) => set({ abTest: { ...plan.abTest, hypothesis: event.target.value || null } })}
          />
          <p className="text-muted-foreground text-xs">
            Depois de publicar, a campanha vira um teste na aba Testes e o resultado vai para o diário.
          </p>
        </div>
      )}

      {plan.adSets.map((adSet, index) => (
        <div key={adSet.key} className="space-y-3 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2">
            {plan.abTest.enabled && (
              <span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-xs font-semibold">{index === 0 ? "A" : "B"}</span>
            )}
            <Input
              aria-label="Nome do conjunto"
              className="h-8 max-w-sm"
              maxLength={200}
              disabled={disabled}
              value={adSet.name}
              onChange={(event) => setAdSet(adSet.key, { name: event.target.value })}
            />
            {!disabled && plan.adSets.length > 1 && (
              <Button
                size="icon"
                variant="ghost"
                className="ml-auto h-8 w-8"
                aria-label={`Tirar ${adSet.name}`}
                onClick={() => void removeAdSet(adSet)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          {adSet.rationale && <p className="text-muted-foreground text-xs">{adSet.rationale}</p>}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1">
              Idade
              <Input
                type="number"
                aria-label="Idade mínima"
                min={18}
                max={65}
                className="h-8 w-16 text-xs"
                disabled={disabled || special}
                value={special ? 18 : adSet.ageMin}
                onChange={(event) => setAdSet(adSet.key, { ageMin: event.target.valueAsNumber || 18 })}
              />
              a
              <Input
                type="number"
                aria-label="Idade máxima"
                min={18}
                max={65}
                className="h-8 w-16 text-xs"
                disabled={disabled || special}
                value={special ? 65 : adSet.ageMax}
                onChange={(event) => setAdSet(adSet.key, { ageMax: event.target.valueAsNumber || 65 })}
              />
            </label>
            <div className="flex items-center gap-1">
              Países
              <CountryPicker selected={adSet.countries} disabled={disabled} onChange={(countries) => setAdSet(adSet.key, { countries })} />
            </div>
            <div className="flex items-center gap-1">
              Locais
              <LocationPicker
                clientId={client.id}
                accountId={account.id}
                selected={adSet.locations ?? []}
                disabled={disabled}
                onChange={(locations) => setAdSet(adSet.key, { locations })}
                emptyLabel="Região da empresa"
                hint="Nenhum local pode passar da região da empresa (identidade da marca). Sem local escolhido, vale a região inteira."
              />
            </div>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={adSet.advantageAudience}
                disabled={disabled}
                onCheckedChange={(checked) => setAdSet(adSet.key, { advantageAudience: checked === true })}
              />
              Público Advantage+
              <MetricHelp term="ADVANTAGE" />
            </label>
            {!disabled && (
              <>
                <AudiencePicker
                  label="Incluir"
                  selected={adSet.includeAudienceIds}
                  audiences={audiences.filter((audience) => !special || !audience.isLookalike)}
                  onChange={(ids) => setAdSet(adSet.key, { includeAudienceIds: ids })}
                />
                <AudiencePicker
                  label="Excluir"
                  selected={adSet.excludeAudienceIds}
                  audiences={audiences.filter((audience) => !special || !audience.isLookalike)}
                  onChange={(ids) => setAdSet(adSet.key, { excludeAudienceIds: ids })}
                />
              </>
            )}
          </div>

          <div className="space-y-3">
            {plan.creatives
              .filter((creative) => creative.adSetKey === adSet.key)
              .map((creative) => {
                const carousel = creative.format === "CAROUSEL";
                const cards = creative.cards ?? [];
                const asset = assets.find((item) => item.id === creative.assetId);
                const cardAssets = cards.map((card) => assets.find((item) => item.id === card.assetId));
                const missingAsset = carousel ? cards.length < CAROUSEL_MIN_CARDS || cardAssets.some((item) => !item) : !asset;

                return (
                  <div
                    key={creative.key}
                    id={planCreativeElementId(creative.key)}
                    className={cn(
                      "bg-muted/30 grid gap-2 rounded-md border p-2",
                      !carousel && "md:grid-cols-[96px_1fr]",
                      missingAsset && "border-amber-500 dark:border-amber-600",
                    )}
                  >
                    {!carousel && (
                      <MediaSlot
                        asset={asset}
                        disabled={disabled}
                        highlightStudio={missingAsset && !!creative.creativeBrief}
                        onPick={() => setPickingAssetFor({ creativeKey: creative.key, cardKey: null })}
                        onStudio={() => setStudioFor({ creativeKey: creative.key, cardKey: null })}
                      />
                    )}
                    <div className="grid min-w-0 gap-2">
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label="Nome do anúncio"
                          className="h-8"
                          maxLength={200}
                          disabled={disabled}
                          value={creative.name}
                          onChange={(event) => setCreative(creative.key, { name: event.target.value })}
                        />
                        {!disabled && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 shrink-0"
                            aria-label={`Tirar ${creative.name}`}
                            onClick={() => removeCreative(creative)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div
                        role="radiogroup"
                        aria-label="Formato do anúncio"
                        className="bg-background flex w-fit rounded-md border p-0.5 text-xs"
                      >
                        {(
                          [
                            { value: "SINGLE", label: "Imagem ou vídeo", Icon: ImageIcon },
                            { value: "CAROUSEL", label: "Carrossel", Icon: GalleryHorizontal },
                          ] as const
                        ).map(({ value, label, Icon }) => {
                          const active = (creative.format ?? "SINGLE") === value;
                          return (
                            <button
                              key={value}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              disabled={disabled}
                              onClick={() => !active && setFormat(creative, value)}
                              className={cn(
                                "flex items-center gap-1 rounded px-2 py-1",
                                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden />
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        aria-label="Texto principal"
                        data-compliance-field="primaryText"
                        className={textarea}
                        placeholder="Texto principal"
                        maxLength={2000}
                        disabled={disabled}
                        value={creative.primaryText}
                        onChange={(event) => setCreative(creative.key, { primaryText: event.target.value })}
                      />
                      {carousel ? (
                        <div className="space-y-1">
                          <p className="text-muted-foreground text-xs">
                            Cartões ({cards.length} de {CAROUSEL_MAX_CARDS}) · cada um com imagem ou vídeo, título e descrição; todos abrem
                            a conversa no WhatsApp e a Meta mostra primeiro os que rendem mais.
                          </p>
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {cards.map((card, index) => (
                              <div key={card.key} className="bg-background w-44 shrink-0 space-y-1.5 rounded-md border p-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium">Cartão {index + 1}</span>
                                  {!disabled && cards.length > CAROUSEL_MIN_CARDS && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6"
                                      aria-label={`Tirar o cartão ${index + 1}`}
                                      onClick={() => removeCard(creative, card.key)}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                </div>
                                <MediaSlot
                                  asset={cardAssets[index]}
                                  disabled={disabled}
                                  highlightStudio={false}
                                  onPick={() => setPickingAssetFor({ creativeKey: creative.key, cardKey: card.key })}
                                  onStudio={() => setStudioFor({ creativeKey: creative.key, cardKey: card.key })}
                                />
                                <Input
                                  aria-label={`Título do cartão ${index + 1}`}
                                  data-compliance-field="headline"
                                  className="h-8"
                                  placeholder="Título"
                                  maxLength={255}
                                  disabled={disabled}
                                  value={card.headline}
                                  onChange={(event) => setCard(creative.key, card.key, { headline: event.target.value })}
                                />
                                <Input
                                  aria-label={`Descrição do cartão ${index + 1}`}
                                  data-compliance-field="description"
                                  className="h-8"
                                  placeholder="Descrição (opcional)"
                                  maxLength={255}
                                  disabled={disabled}
                                  value={card.description ?? ""}
                                  onChange={(event) => setCard(creative.key, card.key, { description: event.target.value || null })}
                                />
                              </div>
                            ))}
                            {!disabled && cards.length < CAROUSEL_MAX_CARDS && (
                              <button
                                type="button"
                                onClick={() => addCard(creative)}
                                className="text-muted-foreground hover:text-foreground flex w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs"
                              >
                                <Plus className="h-4 w-4" aria-hidden />
                                Cartão
                              </button>
                            )}
                          </div>
                          {cards.length < CAROUSEL_MIN_CARDS && (
                            <p className="text-xs text-amber-700 dark:text-amber-400">
                              O carrossel precisa de pelo menos {CAROUSEL_MIN_CARDS} cartões.
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Input
                            aria-label="Título"
                            data-compliance-field="headline"
                            placeholder="Título"
                            maxLength={255}
                            disabled={disabled}
                            value={creative.headline}
                            onChange={(event) => setCreative(creative.key, { headline: event.target.value })}
                          />
                          <Input
                            aria-label="Descrição"
                            data-compliance-field="description"
                            placeholder="Descrição (opcional)"
                            maxLength={255}
                            disabled={disabled}
                            value={creative.description ?? ""}
                            onChange={(event) => setCreative(creative.key, { description: event.target.value || null })}
                          />
                        </div>
                      )}
                      <Input
                        aria-label="Mensagem de boas-vindas"
                        data-compliance-field="welcomeMessage"
                        placeholder="Mensagem que o cliente envia ao abrir o WhatsApp"
                        maxLength={500}
                        disabled={disabled}
                        value={creative.welcomeMessage}
                        onChange={(event) => setCreative(creative.key, { welcomeMessage: event.target.value })}
                      />
                      {creative.creativeBrief && (
                        <details className="bg-background rounded-md border px-2 py-1 text-xs" open={missingAsset}>
                          <summary className="cursor-pointer font-medium">
                            Prompt do piloto · {creative.creativeBrief.format === "VIDEO" ? "vídeo" : "imagem"}
                            {creative.creativeBrief.angle && ` · ${creative.creativeBrief.angle}`}
                          </summary>
                          <p className="text-muted-foreground mt-1 whitespace-pre-line">{creative.creativeBrief.prompt}</p>
                          {missingAsset && !disabled && (
                            <p className="text-muted-foreground mt-1">
                              A arte ainda não foi criada. Em "Criar no estúdio" o prompt já vem preenchido; ajuste se quiser e gere quando
                              estiver bom.
                            </p>
                          )}
                        </details>
                      )}
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox
                          checked={creative.advantageEnhancements}
                          disabled={disabled}
                          onCheckedChange={(checked) => setCreative(creative.key, { advantageEnhancements: checked === true })}
                        />
                        Melhorias do Advantage+ criativo (retoques na imagem e variações de texto)
                        <MetricHelp term="ADVANTAGE" />
                      </label>
                    </div>
                  </div>
                );
              })}
            {!disabled && (
              <Button size="sm" variant="outline" onClick={() => addCreative(adSet.key)}>
                <Plus className="h-4 w-4" />
                Anúncio
              </Button>
            )}
          </div>
        </div>
      ))}

      {!disabled && (
        <Button size="sm" variant="outline" onClick={addAdSet}>
          <Plus className="h-4 w-4" />
          Conjunto
        </Button>
      )}

      <CreativeStudioDialog
        open={studioFor !== null}
        onOpenChange={(open) => !open && setStudioFor(null)}
        title={
          studioCreative
            ? studioCardIndex >= 0
              ? `Arte do cartão ${studioCardIndex + 1} do anúncio "${studioCreative.name}"`
              : `Arte do anúncio "${studioCreative.name}"`
            : undefined
        }
        description={
          studioBrief
            ? "O prompt do piloto já está preenchido. Revise, envie fotos do produto se quiser e gere: nada é criado antes de você pedir."
            : "Envie as fotos do produto e as instruções: a IA cria o criativo, você pede alterações e usa a versão escolhida neste anúncio."
        }
        defaults={{ purpose: "AD", kind: studioBrief?.format ?? "IMAGE", brief: studioBrief?.prompt.substring(0, 5000) }}
        startNew={!!studioBrief && !studioAssetId}
        pickLabel={studioCardIndex >= 0 ? "Usar neste cartão" : "Usar neste anúncio"}
        onPick={useFromStudio}
      />

      <AssetPicker open={pickingAssetFor !== null} onOpenChange={(open) => !open && setPickingAssetFor(null)}>
        <AdsAssetLibrary
          account={account}
          assets={assets}
          selectedId={pickingAssetId}
          onSelect={(selected) => {
            if (pickingAssetFor) setMedia(pickingAssetFor, selected.id);
            setPickingAssetFor(null);
          }}
        />
      </AssetPicker>
    </div>
  );
};
