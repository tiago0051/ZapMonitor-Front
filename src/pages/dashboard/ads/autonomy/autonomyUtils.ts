export const autonomyLevelInfo: Record<AdAutonomyLevel, { label: string; description: string }> = {
  ASSISTED: { label: "Assistido", description: "A IA propõe e você aprova cada mudança. É o padrão." },
  SEMI: { label: "Semiautônomo", description: "A IA pausa, troca criativos do banco e move verba sozinha; o resto espera você." },
  AUTONOMOUS: { label: "Autônomo", description: "A IA faz sozinha o que você liberar abaixo, sempre dentro dos tetos." },
};

export const mandateFieldLabel: Record<keyof AdMandateValues, string> = {
  targetCostPerSale: "Custo por venda alvo",
  maxCostPerSale: "Custo por venda máximo",
  monthlyBudgetCap: "Teto de verba no mês",
  dailyBudgetCap: "Teto de verba por dia",
  maxDailyChangePercent: "Variação máxima de verba em 24h (%)",
  maxChangesPerDay: "Mudanças sozinha por dia",
};

export const MONEY_FIELDS: (keyof AdMandateValues)[] = ["targetCostPerSale", "maxCostPerSale", "monthlyBudgetCap", "dailyBudgetCap"];

export const autonomyEventLabel: Record<AdAutonomyEventKind, string> = {
  MANDATE_SAVED: "Mandato salvo",
  TERMS_ACCEPTED: "Termo aceito",
  PAUSED: "Piloto parado",
  RESUMED: "Piloto retomado",
  AUTO_PAUSED: "Parada automática",
  BLOCKED: "Mudança barrada",
  SUGGESTED: "Sugestão da IA",
  REVIEW_PROPOSED: "Revisão do mês",
  REVIEW_ACCEPTED: "Revisão aceita",
  REVIEW_DISMISSED: "Revisão dispensada",
  BANK_BATCH_READY: "Lote de criativos",
  BANK_DECIDED: "Banco de criativos",
  BANK_LOW: "Banco baixo",
};

export const bankOriginLabel: Record<AdBankOrigin, string> = {
  AI_IMAGE: "Imagem da IA",
  AI_VIDEO: "Vídeo da IA",
  REAL_VIDEO: "Vídeo da empresa",
  POST: "Postagem que engajou",
  SCRIPT: "Roteiro para gravar",
  LIBRARY: "Da biblioteca",
};

export const bankStatusInfo: Record<AdBankStatus, { label: string; className: string }> = {
  AWAITING_MEDIA: { label: "Esperando gravação", className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" },
  REVIEW_REJECTED: { label: "Barrado pela revisora", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" },
  PENDING_APPROVAL: { label: "Esperando você", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200" },
  CHANGES_REQUESTED: { label: "IA ajustando", className: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200" },
  APPROVED: { label: "Aprovado", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  DISCARDED: { label: "Descartado", className: "bg-muted text-muted-foreground" },
  RETIRED: { label: "Fora de uso", className: "bg-muted text-muted-foreground" },
};

export const textareaClassName =
  "border-input bg-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-1 focus-visible:outline-none";

/** Número do campo, ou nulo quando vazio. */
export const parseNumber = (value: string) => {
  const parsed = Number(value.replace(",", "."));
  return value.trim() === "" || Number.isNaN(parsed) ? null : parsed;
};

export const secondsLabel = (value: number) => `${Math.floor(value / 60)}:${String(Math.round(value % 60)).padStart(2, "0")}`;
