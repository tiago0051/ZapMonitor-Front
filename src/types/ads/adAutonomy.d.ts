// Tráfego pago autônomo: mandato por conta (fase 1) e banco de criativos aprovados (fase 2)

type AdAutonomyLevel = "ASSISTED" | "SEMI" | "AUTONOMOUS";
type AdAutonomyAction = "PAUSE" | "SWAP_CREATIVE" | "SHIFT_BUDGET" | "CREATE_TESTS" | "CHANGE_TOTAL_BUDGET";
type AdAutonomyActionMode = "AUTO" | "APPROVAL";

type AdMandateValues = {
  targetCostPerSale: number | null;
  maxCostPerSale: number | null;
  monthlyBudgetCap: number | null;
  dailyBudgetCap: number | null;
  maxDailyChangePercent: number;
  maxChangesPerDay: number;
};

type AdMandateExplanation = { field: string; why: string };
type AdMandateQuestion = { key: "avgTicket" | "profitPerSale" | "monthlyBudget"; question: string; help: string };
type AdMandateAnswers = { avgTicket?: number; profitPerSale?: number; monthlyBudget?: number };

type AdMandateSuggestion = {
  values: AdMandateValues;
  explanations: AdMandateExplanation[];
  summary: string;
  sources: string[];
  questions: AdMandateQuestion[];
  answers: AdMandateAnswers;
  hasOwnHistory: boolean;
  createdAt: string;
};

type AdMandateReview = {
  values: AdMandateValues;
  explanations: AdMandateExplanation[];
  summary: string;
  month: string;
  result: { spend: number; sales: number; costPerSale: number | null };
  createdAt: string;
};

type AdMandate = AdMandateValues & {
  exists: boolean;
  level: AdAutonomyLevel;
  actions: {
    action: AdAutonomyAction;
    label: string;
    mode: AdAutonomyActionMode;
    // Fase 5: degrau e liberação pelo placar
    step: number;
    unlocked: boolean;
    unlockedAt: string | null;
    unlockDetail: string | null;
  }[];
  shadowRequired: boolean;
  paused: boolean;
  pausedReason: string | null;
  pausedAt: string | null;
  pausedAutomatically: boolean;
  termsAccepted: boolean;
  acceptedAt: string | null;
  acceptedByName: string | null;
  termsText: string;
  suggestion: AdMandateSuggestion | null;
  review: AdMandateReview | null;
  updatedAt: string | null;
};

type SaveAdMandateBody = AdMandateValues & {
  level: AdAutonomyLevel;
  actions?: Partial<Record<AdAutonomyAction, AdAutonomyActionMode>>;
  acceptTerms?: boolean;
};

type AdAutonomyEventKind =
  | "MANDATE_SAVED"
  | "TERMS_ACCEPTED"
  | "PAUSED"
  | "RESUMED"
  | "AUTO_PAUSED"
  | "BLOCKED"
  | "SUGGESTED"
  | "REVIEW_PROPOSED"
  | "REVIEW_ACCEPTED"
  | "REVIEW_DISMISSED"
  | "BANK_BATCH_READY"
  | "BANK_DECIDED"
  | "BANK_LOW"
  | "CYCLE_SETUP"
  | "CYCLE_STAGE"
  | "CYCLE_RUN"
  | "SHADOW_STARTED"
  | "SHADOW_READY"
  | "SHADOW_ENDED"
  | "SHADOW_RUN"
  | "STEP_UNLOCKED"
  | "STEP_RELOCKED"
  | "AUTO_REVERTED"
  | "ANOMALY"
  | "DAILY_SUMMARY"
  | "CAMPAIGN_TEST";

type AdAutonomyEvent = {
  id: string;
  kind: AdAutonomyEventKind;
  message: string;
  data: Record<string, unknown> | null;
  userName: string | null;
  createdAt: string;
};

type AdAutonomyDiary = { events: AdAutonomyEvent[]; changes: AdChange[] };

// ---------- Banco de criativos ----------

type AdBankOrigin = "AI_IMAGE" | "AI_VIDEO" | "REAL_VIDEO" | "POST" | "SCRIPT" | "LIBRARY";
type AdBankStatus = "AWAITING_MEDIA" | "REVIEW_REJECTED" | "PENDING_APPROVAL" | "CHANGES_REQUESTED" | "APPROVED" | "DISCARDED" | "RETIRED";
type AdBankDecision = "APPROVE" | "REQUEST_CHANGES" | "DISCARD" | "RETIRE" | "RESTORE";

type AdBankReview = { passed: boolean; issues: { severity: "BLOCK" | "WARN"; message: string }[]; checkedAt: string };

type AdBankScript = {
  hook: string;
  scenes: { time: string; speech: string; caption: string; visual: string }[];
  callToAction: string;
  durationSeconds: number | null;
};

type AdBankItem = {
  id: string;
  batchId: string | null;
  origin: AdBankOrigin;
  status: AdBankStatus;
  asset: AdCreativeAsset | null;
  angle: string;
  hypothesis: string | null;
  primaryText: string;
  headline: string;
  description: string | null;
  welcomeMessage: string;
  script: AdBankScript | null;
  cuts: { start: number; end: number; reason: string }[] | null;
  review: AdBankReview | null;
  feedback: string | null;
  revisions: number;
  requiresApproval: boolean;
  // Vídeo real esperando a IA escrever o texto
  writing: boolean;
  decidedByName: string | null;
  decidedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
};

type AdBankBatch = {
  id: string;
  week: string;
  status: "QUEUED" | "RUNNING" | "READY" | "FAILED";
  requested: number;
  created: number;
  summary: string | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
};

type AdBank = {
  items: AdBankItem[];
  counts: { approved: number; waiting: number };
  quota: { limit: number; used: number; left: number };
  batches: AdBankBatch[];
  lowThreshold: number;
};

type AdBankTexts = {
  angle?: string;
  primaryText?: string;
  headline?: string;
  description?: string | null;
  welcomeMessage?: string;
};

// ---------- Ciclo da campanha (fase 3) ----------

type AdCycleStage = "TESTING" | "VALIDATING" | "SCALING" | "FATIGUED" | "RETIRED";
type AdCycleOutcome = "GRADUATED" | "LOSER" | "FATIGUED" | "INCONCLUSIVE";
type AdHypothesisVariable = "HOOK" | "OFFER" | "PROOF" | "AUDIENCE" | "FORMAT";
type AdHypothesisSource = "SCOREBOARD" | "OBJECTIONS" | "DIARY" | "MAESTRO" | "BANK";
type AdHypothesisStatus = "PROPOSED" | "TESTING" | "CONFIRMED" | "REJECTED" | "DROPPED";

type AdCycleSetup = {
  enabled: boolean;
  templateAdSetMetaId: string;
  testCampaignMetaId: string;
  scaleCampaignMetaId: string;
  scaleAdSetMetaId: string;
  testDailyBudget: number;
  scaleDailyBudget: number;
  lastScaleStepAt: string | null;
  lastRunAt: string | null;
  lastRunSummary: string | null;
  lastRunError: string | null;
};

type AdCycleMetrics = { spend: number; conversations: number; qualified: number; sales: number };

type AdCycleItem = {
  id: string;
  stage: AdCycleStage;
  label: string;
  bankItemId: string;
  hypothesisId: string | null;
  testAdSetMetaId: string | null;
  scaleAdMetaId: string | null;
  launchedAt: string;
  stageChangedAt: string;
  metrics: AdCycleMetrics | null;
  reason: string | null;
  outcome: AdCycleOutcome | null;
  previewUrl: string | null;
};

type AdHypothesis = {
  id: string;
  week: string;
  bankItemId: string;
  bankItemAngle: string;
  variable: AdHypothesisVariable;
  statement: string;
  source: AdHypothesisSource;
  priority: number;
  status: AdHypothesisStatus;
  result: string | null;
};

type AdCycleTemplate = { metaId: string; name: string; campaignName: string; status: string; destinationType: string | null };

type AdCycle = {
  setup: AdCycleSetup | null;
  items: AdCycleItem[];
  hypotheses: AdHypothesis[];
  templates: AdCycleTemplate[];
  untested: number;
};

type SetupAdCycleBody = { templateAdSetMetaId: string; testDailyBudget: number; scaleDailyBudget: number };

// ---------- Modo sombra (fase 4) ----------

type AdShadowStatus = "OPEN" | "EVALUATED" | "NOT_EVALUABLE";
type AdShadowManagerAction = "SAME" | "OPPOSITE" | "NONE";
type AdShadowOutcome = "RIGHT" | "WRONG" | "NEUTRAL";

type AdShadowScoreRow = {
  action: AdAutonomyAction;
  label: string;
  decisions: number;
  judged: number;
  right: number;
  wrong: number;
  hitRate: number | null;
  compared: number;
  agreed: number;
  agreementRate: number | null;
  eligible: boolean;
};

type AdShadowDecision = {
  id: string;
  action: AdAutonomyAction;
  targetLevel: string;
  targetMetaId: string;
  targetName: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  reason: string;
  metrics: Record<string, unknown>;
  decidedAt: string;
  evaluateAt: string;
  status: AdShadowStatus;
  managerAction: AdShadowManagerAction | null;
  managerDetail: string | null;
  outcome: AdShadowOutcome | null;
  outcomeDetail: string | null;
};

type AdShadow = {
  active: boolean;
  required: boolean;
  canStart: boolean;
  startedAt: string | null;
  endedAt: string | null;
  endedByUserName: string | null;
  lastRunAt: string | null;
  lastRunSummary: string | null;
  readiness: { days: number; ready: boolean; canEnd: boolean; reasons: string[] } | null;
  scoreboard: AdShadowScoreRow[];
  total: AdShadowScoreRow;
  decisions: AdShadowDecision[];
};

// ---------- Testes de campanha (fase 6) ----------

type AdCampaignTestVariable = "OPTIMIZATION" | "AUDIENCE" | "SCHEDULE" | "HOLDOUT";
type AdCampaignTestStatus = "RUNNING" | "WINNER" | "INCONCLUSIVE" | "STOPPED" | "FAILED";

type AdCampaignTest = {
  id: string;
  variable: AdCampaignTestVariable;
  label: string;
  status: AdCampaignTestStatus;
  hypothesis: string;
  arms: { key: string; label: string; adSetMetaId: string | null }[];
  createdAt: string;
  endsAt: string;
  result: string | null;
  winnerLabel: string | null;
};
