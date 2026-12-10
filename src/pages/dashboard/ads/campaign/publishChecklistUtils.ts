import { locationError } from "./locationUtils";
export type ChecklistItem = { label: string; ok: boolean; details: string[] };

/** A Meta exige data de fim para veicular só em alguns horários; o servidor pede pelo menos 2 dias de prazo. */
export const SCHEDULE_MIN_DAYS = 2;

// A Meta aceita de 2 a 10 cartões no carrossel (CAROUSEL_MIN_CARDS/CAROUSEL_MAX_CARDS no servidor)
export const CAROUSEL_MIN_CARDS = 2;
export const CAROUSEL_MAX_CARDS = 10;

type ChecklistInput = {
  routing: AdDraftRouting;
  plan: AdCampaignPlan | null;
  assets: AdCreativeAsset[];
  // Prazo do pedido, em dias
  durationDays: number | null;
  // Ainda carregando: só o servidor confere conversões e horário de atendimento
  delivery: AdDeliveryOptions | undefined;
  // Revisão de políticas da versão salva; carregando ou com o plano alterado fica de fora (o servidor barra ao publicar)
  complianceIssues: AdComplianceIssue[] | undefined;
};

/**
 * O que falta para criar na Meta, calculado na tela com o que está sendo editado (antes de salvar).
 * Segue as mesmas regras que o servidor confere ao publicar (publishErrors); públicos que sumiram da conta só o
 * servidor sabe, por isso a lista dele continua aparecendo.
 */
export const buildPublishChecklist = ({
  routing,
  plan,
  assets,
  durationDays,
  delivery,
  complianceIssues,
}: ChecklistInput): ChecklistItem[] => {
  const items: ChecklistItem[] = [
    { label: "Número de WhatsApp que recebe as conversas", ok: !!routing.whatsappConfigurationId, details: [] },
    { label: "Página do Facebook ligada ao número", ok: !!routing.metaPageId, details: [] },
    { label: "Plano da campanha montado", ok: !!plan, details: [] },
  ];
  if (!plan) return items;

  const campaignDetails: string[] = [];
  if (!plan.campaignName.trim()) campaignDetails.push("Dê um nome à campanha");
  if (!(plan.dailyBudget >= 1)) campaignDetails.push("Verba diária de pelo menos 1");
  items.push({ label: "Nome e verba diária da campanha", ok: campaignDetails.length === 0, details: campaignDetails });

  const adSetDetails: string[] = [];
  if (plan.adSets.length === 0) adSetDetails.push("Crie pelo menos um conjunto");
  if (plan.abTest.enabled && plan.adSets.length !== 2) adSetDetails.push("O teste A/B compara exatamente dois conjuntos");
  for (const adSet of plan.adSets) {
    const label = adSet.name.trim() || adSet.key;
    if (!adSet.name.trim()) adSetDetails.push(`Conjunto "${label}": dê um nome`);
    if (adSet.countries.length === 0 && !adSet.locations?.length)
      adSetDetails.push(`Conjunto "${label}": escolha pelo menos um país ou local`);
    for (const location of adSet.locations ?? []) {
      const error = locationError(location);
      if (error) adSetDetails.push(`Conjunto "${label}": ${error}`);
    }
    if (adSet.ageMin < 18 || adSet.ageMax > 65 || adSet.ageMin > adSet.ageMax)
      adSetDetails.push(`Conjunto "${label}": idade entre 18 e 65`);
    if (!plan.creatives.some((creative) => creative.adSetKey === adSet.key))
      adSetDetails.push(`Conjunto "${label}": crie pelo menos um anúncio`);
  }
  items.push({ label: "Conjuntos com local, idade e pelo menos um anúncio", ok: adSetDetails.length === 0, details: adSetDetails });

  const textDetails: string[] = [];
  const creativeDetails: string[] = [];
  const assetIds = new Set(assets.map((asset) => asset.id));
  for (const creative of plan.creatives) {
    const label = `Anúncio "${creative.name.trim() || creative.key}"`;
    if (!creative.welcomeMessage.trim()) textDetails.push(`${label}: preencha a mensagem de boas-vindas`);
    if (creative.format === "CAROUSEL") {
      const cards = creative.cards ?? [];
      if (!creative.primaryText.trim()) textDetails.push(`${label}: preencha o texto principal`);
      if (cards.length < CAROUSEL_MIN_CARDS || cards.length > CAROUSEL_MAX_CARDS)
        creativeDetails.push(`${label}: o carrossel precisa de ${CAROUSEL_MIN_CARDS} a ${CAROUSEL_MAX_CARDS} cartões`);
      cards.forEach((card, index) => {
        if (!card.headline.trim()) textDetails.push(`${label}: preencha o título do cartão ${index + 1}`);
        if (!card.assetId || !assetIds.has(card.assetId))
          creativeDetails.push(`${label}: escolha a imagem ou vídeo do cartão ${index + 1}`);
      });
    } else {
      if (!creative.primaryText.trim() || !creative.headline.trim()) textDetails.push(`${label}: preencha o texto e o título`);
      if (!creative.assetId || !assetIds.has(creative.assetId)) creativeDetails.push(`${label}: escolha uma imagem ou vídeo`);
    }
  }
  items.push({ label: "Textos, títulos e mensagem de boas-vindas dos anúncios", ok: textDetails.length === 0, details: textDetails });
  items.push({ label: "Imagem ou vídeo em cada anúncio", ok: creativeDetails.length === 0, details: creativeDetails });

  // Mesmas regras de findDeliveryErrors no servidor
  const deliveryDetails: string[] = [];
  if (plan.optimizationEvent === "PURCHASE" && delivery && !delivery.conversionsEnabled)
    deliveryDetails.push("Para otimizar por vendas, ligue o envio de eventos para a Meta nas configurações");
  if (plan.teamHoursOnly) {
    if (!durationDays || durationDays < SCHEDULE_MIN_DAYS)
      deliveryDetails.push(`Para mostrar só no horário de atendimento, informe um prazo de pelo menos ${SCHEDULE_MIN_DAYS} dias`);
    if (delivery && !delivery.teamHours) deliveryDetails.push("Para mostrar só no horário de atendimento, cadastre o horário da empresa em Configurações");
  }
  if (plan.optimizationEvent === "PURCHASE" || plan.teamHoursOnly)
    items.push({ label: "Otimização e horário dos anúncios", ok: deliveryDetails.length === 0, details: deliveryDetails });

  // Mesmas regras de blockingIssues no servidor: só o que impede publicar; avisos não travam
  if (complianceIssues) {
    const blocking = complianceIssues.filter((issue) => issue.severity === "BLOCK");
    items.push({
      label: "Sem itens que impedem publicar na revisão de políticas",
      ok: blocking.length === 0,
      details: [...new Set(blocking.map((issue) => issue.message))],
    });
  }

  return items;
};
