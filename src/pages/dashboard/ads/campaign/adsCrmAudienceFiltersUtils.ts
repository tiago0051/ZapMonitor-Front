import { segmentOriginLabel, segmentRulesError } from "@/components/segment/segmentUtils";

export const emptyAudienceFilters: AdCrmAudienceFilters = {
  stageIds: [],
  origins: [],
  createdWithinDays: null,
  closedWithinDays: null,
  minValue: null,
  maxValue: null,
  ownerUserIds: [],
  minAiScore: null,
  segment: null,
  excludeBuyers: false,
  excludeOptOuts: false,
};

export const REENGAGE_DEFAULT_DAYS = 90;

export const daysLabel = (days: number) => (days === 365 ? "12 meses" : days === 180 ? "6 meses" : `${days} dias`);
const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** O que cada fonte aceita: a tela mostra só os filtros que mudam alguma coisa. */
export const audienceFilterRules = (source: AdCrmAudienceSource) => ({
  // Reengajar já é só quem veio de anúncio
  origins: source !== "REENGAGE",
  closed: source === "WON" || source === "DISQUALIFIED",
  // Reengajar e desqualificados sempre tiram quem comprou; clientes são justamente quem comprou
  excludeBuyers: source === "OPEN" || source === "ALL",
  // Reengajar sempre tira quem pediu para não receber
  excludeOptOuts: source !== "REENGAGE",
});

/** Só os filtros que valem para a fonte e o funil, como o servidor guarda. */
export const cleanAudienceFilters = (
  filters: AdCrmAudienceFilters,
  source: AdCrmAudienceSource,
  pipelineId: string | null,
): AdCrmAudienceFilters => {
  const rules = audienceFilterRules(source);
  return {
    ...filters,
    stageIds: pipelineId ? filters.stageIds : [],
    origins: rules.origins ? filters.origins : [],
    closedWithinDays: rules.closed ? filters.closedWithinDays : null,
    excludeBuyers: rules.excludeBuyers && filters.excludeBuyers,
    excludeOptOuts: rules.excludeOptOuts && filters.excludeOptOuts,
  };
};

/** Primeiro problema dos filtros, para travar o botão de criar. */
export const audienceFiltersError = (filters: AdCrmAudienceFilters): string | null => {
  if (filters.minValue !== null && filters.maxValue !== null && filters.minValue > filters.maxValue)
    return "O valor mínimo precisa ser menor que o máximo";
  if (filters.segment && !filters.segment.segmentId && filters.segment.rules) return segmentRulesError(filters.segment.rules);
  return null;
};

/** Filtros ligados, em frases curtas, para a lista de públicos e o contador do botão. */
export const audienceFilterChips = (
  filters: AdCrmAudienceFilters | undefined,
  source: AdCrmAudienceSource,
  lookups: { stages?: PipelineStage[]; members?: { id: string; name: string | null; email: string }[] } = {},
): string[] => {
  if (!filters) return [];
  const chips: string[] = [];
  if (filters.stageIds.length) {
    const names = filters.stageIds.map((id) => lookups.stages?.find((stage) => stage.id === id)?.name).filter(Boolean);
    chips.push(names.length ? `Etapas: ${names.join(", ")}` : `${filters.stageIds.length} etapa(s)`);
  }
  if (filters.origins.length) chips.push(`Origem: ${filters.origins.map((origin) => segmentOriginLabel[origin]).join(", ")}`);
  if (filters.createdWithinDays)
    chips.push(
      source === "REENGAGE"
        ? `Chegou nos últimos ${daysLabel(filters.createdWithinDays)}`
        : `Negócio criado nos últimos ${daysLabel(filters.createdWithinDays)}`,
    );
  if (filters.closedWithinDays)
    chips.push(`${source === "WON" ? "Comprou" : "Perdido"} nos últimos ${daysLabel(filters.closedWithinDays)}`);
  if (filters.minValue !== null && filters.maxValue !== null)
    chips.push(`Valor de ${money(filters.minValue)} a ${money(filters.maxValue)}`);
  else if (filters.minValue !== null) chips.push(`Valor a partir de ${money(filters.minValue)}`);
  else if (filters.maxValue !== null) chips.push(`Valor até ${money(filters.maxValue)}`);
  if (filters.ownerUserIds.length) {
    const names = filters.ownerUserIds
      .map((id) => lookups.members?.find((member) => member.id === id))
      .filter(Boolean)
      .map((member) => member!.name ?? member!.email);
    chips.push(names.length ? `Responsável: ${names.join(", ")}` : `${filters.ownerUserIds.length} responsável(is)`);
  }
  if (filters.minAiScore) chips.push(`Nota da IA ≥ ${filters.minAiScore}`);
  if (filters.segment) chips.push("Regras do contato");
  if (filters.excludeBuyers) chips.push("Sem quem comprou");
  if (filters.excludeOptOuts) chips.push("Sem descadastrados");
  return chips;
};
