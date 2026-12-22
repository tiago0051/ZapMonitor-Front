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
  CYCLE_SETUP: "Estrutura do ciclo",
  CYCLE_STAGE: "Ciclo: mudança de estado",
  CYCLE_RUN: "Ciclo do dia",
  SHADOW_STARTED: "Modo sombra iniciado",
  SHADOW_READY: "Modo sombra pronto",
  SHADOW_ENDED: "Modo sombra encerrado",
  SHADOW_RUN: "Modo sombra",
  STEP_UNLOCKED: "Degrau liberado",
  STEP_RELOCKED: "Degrau travado",
  AUTO_REVERTED: "Desfeito sozinho",
  ANOMALY: "Anomalia",
  DAILY_SUMMARY: "Resumo do dia",
  CAMPAIGN_TEST: "Teste de campanha",
  CAMPAIGN_CREATED: "Campanha criada pela IA",
  CAMPAIGN_REACTIVATED: "Campanha religada",
};

export const cycleStageInfo: Record<AdCycleStage, { label: string; description: string; className: string }> = {
  TESTING: {
    label: "Teste",
    description: "Verba fixa pequena, juntando dados",
    className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  },
  VALIDATING: {
    label: "Validação",
    description: "Vendeu dentro do custo; precisa repetir",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  },
  SCALING: {
    label: "Escala",
    description: "Vencedor rodando na campanha de escala",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  },
  FATIGUED: {
    label: "Cansaço",
    description: "Caiu na escala; saindo",
    className: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200",
  },
  RETIRED: { label: "Aposentado", description: "Fora do ciclo", className: "bg-muted text-muted-foreground" },
};

export const cycleOutcomeLabel: Record<AdCycleOutcome, string> = {
  GRADUATED: "Graduou",
  LOSER: "Não vendeu",
  FATIGUED: "Cansou",
  INCONCLUSIVE: "Sem conclusão",
};

export const hypothesisVariableLabel: Record<AdHypothesisVariable, string> = {
  HOOK: "Gancho",
  OFFER: "Oferta",
  PROOF: "Prova",
  AUDIENCE: "Público",
  FORMAT: "Formato",
};

export const hypothesisSourceLabel: Record<AdHypothesisSource, string> = {
  SCOREBOARD: "placar de traços",
  OBJECTIONS: "objeções das conversas",
  DIARY: "diário",
  MAESTRO: "maestro",
  BANK: "banco",
};

export const hypothesisStatusInfo: Record<AdHypothesisStatus, { label: string; className: string }> = {
  PROPOSED: { label: "Na fila", className: "bg-muted text-muted-foreground" },
  TESTING: { label: "Em teste", className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" },
  CONFIRMED: { label: "Confirmada", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  REJECTED: { label: "Refutada", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" },
  DROPPED: { label: "Sem conclusão", className: "bg-muted text-muted-foreground" },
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

export const shadowManagerLabel: Record<AdShadowManagerAction, string> = {
  SAME: "Gestor fez o mesmo",
  OPPOSITE: "Gestor fez o contrário",
  NONE: "Gestor não mexeu",
};

export const shadowOutcomeInfo: Record<AdShadowOutcome, { label: string; className: string }> = {
  RIGHT: { label: "Acertou", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  WRONG: { label: "Errou", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" },
  NEUTRAL: { label: "Sem dados", className: "bg-muted text-muted-foreground" },
};

export const percentLabel = (value: number | null) => (value === null ? "—" : `${Math.round(value * 100)}%`);

export const campaignTestStatusInfo: Record<AdCampaignTestStatus, { label: string; className: string }> = {
  RUNNING: { label: "Rodando", className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" },
  WINNER: { label: "Com vencedor", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  INCONCLUSIVE: { label: "Sem conclusão", className: "bg-muted text-muted-foreground" },
  STOPPED: { label: "Parado", className: "bg-muted text-muted-foreground" },
  FAILED: { label: "Falhou", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" },
};
