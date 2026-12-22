// Gestor de relacionamento da agência de IA (f5)
type RelationshipInsightKind = "LEARNING" | "ATTENDANT";

type RelationshipPattern = {
  pattern: string;
  type: string;
  evidence: string;
  occurrences: number;
  side: "WON" | "LOST" | null;
  lift: number | null;
  reason: string;
};

type RelationshipLearningData = {
  cohort: string;
  won: number;
  lost: number;
  patterns: RelationshipPattern[];
  agentSuggestions: string[];
  scriptSuggestions: string[];
};

type RelationshipAttendantData = {
  name: string;
  userId: string;
  score: number | null;
  reason: string;
  conversations: number;
  cohorts: number;
  review: { resumo?: string; pontosFortes?: string[]; pontoMelhorar?: string; exemplo?: string } | null;
};

type RelationshipInsight<D> = {
  id: string;
  kind: RelationshipInsightKind;
  subjectId: string | null;
  cohort: string;
  data: D;
  validationStatus: string | null;
  validationReasons: string[];
  createdAt: string;
};

type SalesScriptTestStatus = "RUNNING" | "WON" | "LOST" | "INCONCLUSIVE" | "CANCELLED" | "ADOPTED" | "REVERTED";

type ScriptArmTotals = { conversations: number; qualified: number; won: number };

type SalesScriptTest = {
  id: string;
  scriptId: string;
  status: SalesScriptTestStatus;
  reason: string | null;
  verdict: { CONTROL?: ScriptArmTotals; VARIANT?: ScriptArmTotals; reason?: string; days?: number; reverted?: string } | null;
  startedAt: string;
  judgedAt: string | null;
  adoptedAt: string | null;
  revertedAt: string | null;
};

type RelationshipRuleBoard = {
  rules: { rule: string; label: string; judged: number; newRight: number; active: boolean; missing: number }[];
};

type RelationshipOverview = {
  learning: RelationshipInsight<RelationshipLearningData> | null;
  attendants: RelationshipInsight<RelationshipAttendantData>[];
  tests: SalesScriptTest[];
  rules: RelationshipRuleBoard;
};

type RelationshipRescueGroup = {
  kind: string;
  label: string;
  count: number;
  templateId: string | null;
  templateName: string | null;
  why: string | null;
};
