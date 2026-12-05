// Funil moldado: o desenho que vira o funil (modelo de venda adaptado ao negócio)
type FunnelBlueprintStage = {
  key: string;
  name: string;
  color: string;
  type: PipelineStageType;
  owner: PipelineStageOwner;
  staleAfterDays: number | null;
  winProbability: number | null;
  countsAsMeeting: boolean;
  conversionEvent: ConversionEventName | null;
  requiredFieldKeys: string[];
  autoTasks: StageAutoTask[];
  aiGoal: string | null;
};

type FunnelBlueprintField = { key: string; name: string; type: CrmFieldType; options: string[]; aiInstruction: string | null };

type FunnelBlueprint = {
  templateKey: string;
  name: string;
  summary: string;
  stages: FunnelBlueprintStage[];
  fields: FunnelBlueprintField[];
  lostReasons: string[];
  aiRouting: { entryStageKey: string; qualifiedStageKey: string; meetingStageKey: string | null; noInterestStageKey: string };
  followUp: { delayMinutes: number; text: string }[];
};

type FunnelTemplate = {
  key: string;
  name: string;
  description: string;
  bestFor: string[];
  segments: string[];
  blueprint: Omit<FunnelBlueprint, "templateKey">;
};

type FunnelTemplateEntry = FunnelTemplate & { source: "SYSTEM" | "EDITED" | "CUSTOM"; enabled: boolean };

type FunnelMoldOptions = { templates: FunnelTemplate[]; suggestedKey: string; aiEnabled: boolean };

type FunnelBlueprintResult = { blueprint: FunnelBlueprint; issues: string[] };

type FunnelDecisionTime = "SAME_DAY" | "DAYS" | "WEEKS" | "MONTHS";
type FunnelAttendance = "TEAM" | "AI" | "BOTH";

type FunnelBriefing = {
  templateKey?: string | null;
  product?: string | null;
  offerIds?: string[];
  averageTicket?: number | null;
  decisionTime?: FunnelDecisionTime | null;
  attendance?: FunnelAttendance | null;
  notes?: string | null;
};

type CreateMoldedFunnelBody = {
  blueprint: FunnelBlueprint;
  enableAutoTasks?: boolean;
  salesFlow?: { aiAgentId?: string | null; serviceGroupId: string } | null;
  strategyId?: string | null;
};

type CreateMoldedFunnelResult = {
  pipeline: Pipeline;
  salesFlow: { id: string; name: string; issues: string[]; aiAgent: { id: string; name: string; created: boolean } } | null;
};

// ---------- Revisão ----------

type StageReviewMetrics = {
  stageId: string;
  name: string;
  owner: PipelineStageOwner;
  type: PipelineStageType;
  entered: number;
  advanced: number;
  lost: number;
  conversion: number | null;
  open: number;
  stuck: number;
  avgDays: number | null;
};

type FunnelReviewMetrics = {
  periodDays: number;
  created: number;
  won: number;
  lost: number;
  open: number;
  winRate: number | null;
  stages: StageReviewMetrics[];
  ai: {
    handedOff: number;
    handoffRate: number | null;
    lostInAiStages: number;
    wonAfterHandoff: number;
    handoffWinRate: number | null;
    lostInTeamStages: number;
  } | null;
  bottleneckStageId: string | null;
  topLostReasons: { reason: string; count: number; stageName: string | null }[];
  segment: { clients: number; medianWinRate: number } | null;
};

type FunnelSuggestionKind =
  | "RENAME_STAGE"
  | "SET_STALE_DAYS"
  | "SET_WIN_PROBABILITY"
  | "SET_OWNER"
  | "ADD_STAGE"
  | "REMOVE_STAGE"
  | "ADD_LOST_REASON"
  | "ENABLE_AUTO_TASKS"
  | "ADVICE";

type FunnelSuggestion = {
  id: string;
  kind: FunnelSuggestionKind;
  title: string;
  reason: string;
  stageId: string | null;
  value: string | number | null;
  status: "OPEN" | "APPLIED" | "DISMISSED";
};

type PipelineReview = {
  id: string;
  pipelineId: string;
  periodDays: number;
  metrics: FunnelReviewMetrics;
  summary: string | null;
  suggestions: FunnelSuggestion[];
  createdAt: string;
};
