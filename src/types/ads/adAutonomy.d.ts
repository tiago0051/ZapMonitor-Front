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

type TenantAccountAutonomyStatus = "NEEDS_LIMITS" | "PAUSED" | "SHADOW" | "PARTIAL" | "FULL" | "UNSUPPORTED";

// Mandato autônomo da empresa: artes da IA e todas as contas de anúncio
type AgencyMode = "SEMI_AUTONOMOUS" | "AUTONOMOUS";

type AutonomyRules = {
  general: string[];
  alwaysHuman: { kind: string; label: string; items: string[] }[];
  neverDoes: string[];
  calibrationMinCases: number;
};

/** Decisão das regras de autonomia: seguiu sozinha ou ficou para aprovar, com o motivo. */
type AutonomyDecision = {
  id: string;
  kind: string;
  mode: AgencyMode;
  alone: boolean;
  title: string;
  reasons: string[];
  refType: string;
  refId: string;
  createdAt: string;
};

type TenantAutonomy = {
  mode: AgencyMode;
  rules: AutonomyRules;
  enabled: boolean;
  termsAccepted: boolean;
  acceptedAt: string | null;
  acceptedByName: string | null;
  termsText: string;
  // A IA pode criar e religar campanhas sem aprovação
  newCampaigns: boolean;
  newCampaignsTermsText: string;
  ads: boolean;
  organic: boolean;
  canEnable: boolean;
  accounts: { id: string; name: string; platform: AdPlatform; status: TenantAccountAutonomyStatus }[];
};

type AdMandate = AdMandateValues & {
  exists: boolean;
  // Nível, ações e termo vêm do mandato da empresa
  tenantManaged: boolean;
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
  | "CAMPAIGN_TEST"
  | "CAMPAIGN_CREATED"
  | "CAMPAIGN_REACTIVATED";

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
  // unlimited: sem limites de uso (fase de testes)
  quota: { limit: number; used: number; left: number; unlimited?: boolean };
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
  // Testes e Escala ou consolidada (adotada depois de vencer a comparação)
  structureMode?: "TEST_SCALE" | "CONSOLIDATED";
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
  // Julgadas que vieram do próprio ciclo na conta nova (sem gestor)
  fromCycle: number;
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
  // CYCLE: decisão do próprio ciclo na conta nova, julgada só pelo resultado
  source: "MANAGER" | "CYCLE";
  cycleKind: string | null;
};

type AdShadow = {
  active: boolean;
  required: boolean;
  canStart: boolean;
  // Conta nova: a sombra julga as decisões do próprio ciclo
  cleanAccount: boolean;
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

// ---------- Primeira campanha guiada (Começar, o4) ----------

type AdFirstCampaignCreative = {
  key: string;
  name: string;
  angle: string | null;
  headline: string;
  primaryText: string;
  description: string | null;
  previewUrl: string | null;
  mediaType: string | null;
  hasArt: boolean;
};

type AdFirstCampaign = {
  accountId: string;
  currency: string;
  // CYCLE: conta sem histórico, a campanha já nasce como os testes do ciclo
  structure: "CYCLE" | "SIMPLE";
  ownHistory: boolean;
  prefill: {
    product: string | null;
    region: string | null;
    offer: string | null;
    audience: string | null;
    averageTicket: number | null;
    salesMethod: string | null;
    testDailyBudget: number;
  };
  run: {
    id: string;
    status: "RUNNING" | "AWAITING_APPROVAL" | "DONE" | "FAILED";
    step: string | null;
    summary: string | null;
    error: string | null;
    startedAt: string;
    finishedAt: string | null;
  } | null;
  draft: {
    id: string;
    status: "DRAFT" | "PUBLISHING" | "PUBLISHED" | "FAILED" | "ACTIVE";
    error: string | null;
    dailyBudget: number | null;
    region: string | null;
    publishedAt: string | null;
    activatedAt: string | null;
  } | null;
  creatives: AdFirstCampaignCreative[];
  mandateDefined: boolean;
  mandate: AdMandateValues | null;
  suggestion: AdMandateSuggestion | null;
  shadowActive: boolean;
  cycle: { cleanAccount: boolean; enabled: boolean; testDailyBudget: number } | null;
  // unlimited: sem limites de uso (fase de testes)
  quota: { limit: number; used: number; left: number; unlimited?: boolean };
};

type StartAdFirstCampaignBody = {
  whatsappConfigurationId?: string | null;
  metaPageId?: string | null;
  testDailyBudget?: number | null;
  region?: string | null;
};

type PublishAdFirstCampaignBody = {
  draftId: string;
  approvedKeys: string[];
  testDailyBudget: number;
  mandate?: { accept: boolean; maxCostPerSale?: number | null; dailyBudgetCap?: number | null } | null;
  // Publica mesmo com o validador de campanha contra (a pessoa discorda dele)
  confirmValidation?: boolean;
};

type AdFirstCampaignPublishResult = {
  campaign: AdFirstCampaign;
  activated: boolean;
  activationError: string | null;
  cycleError: string | null;
  mandateSaved: boolean;
  firstBatch: boolean;
};

// ---------- Regras revistas na sombra e comparação de estrutura (agência de IA) ----------

type AdRuleKey = "UNDO" | "TEST_SLOTS" | "EARLY_CUT" | "FATIGUE" | "SCALE_GATE";

type AdRuleStatus = {
  rule: AdRuleKey;
  label: string;
  judged: number;
  newRight: number;
  active: boolean;
  missing: number;
};

type AdRuleShadow = {
  id: string;
  rule: AdRuleKey;
  targetName: string;
  legacyDecision: string;
  newDecision: string;
  applied: "LEGACY" | "NEW";
  outcome: "NEW_RIGHT" | "LEGACY_RIGHT" | "UNKNOWN" | null;
  outcomeReason: string | null;
  judgeAfter: string;
  createdAt: string;
};

type AdStructureTrialStatus = "PROPOSED" | "RUNNING" | "WON" | "LOST" | "INCONCLUSIVE" | "CANCELLED" | "ADOPTED";

type AdStructureTrialSide = { spend: number; conversations: number; qualified: number; sales: number };

type AdStructureTrial = {
  id: string;
  status: AdStructureTrialStatus;
  draftId: string | null;
  metaCampaignId: string | null;
  dailyBudget: number;
  startedAt: string | null;
  judgedAt: string | null;
  verdict: {
    consolidated: AdStructureTrialSide;
    current: AdStructureTrialSide;
    days: number;
    result: "WAIT" | "WON" | "LOST" | "INCONCLUSIVE";
    reason: string;
  } | null;
  createdAt: string;
};

type AdAgencyRules = {
  rules: AdRuleStatus[];
  recent: AdRuleShadow[];
  trial: AdStructureTrial | null;
  structureMode: "TEST_SCALE" | "CONSOLIDATED";
  blockReason: string | null;
};
