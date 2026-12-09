// Mesmos limites do servidor (adFirstCampaign.entity)
export const FIRST_CAMPAIGN_MAX_CREATIVES = 5;

export const formatMoney = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Aceita "1.234,56", "1234,56" e "1234.56". */
export const parseMoney = (value: string) => {
  const text = value.trim();
  if (!text) return 0;
  const normalized = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
};

export const firstCampaignQueryKey = (clientId: string, accountId: string) => ["adAutonomy", "firstCampaign", clientId, accountId];
