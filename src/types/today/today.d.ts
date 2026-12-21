// Tela Hoje (o6): o que depende da pessoa, de todas as áreas que ela vê
type TodayItemType =
  | "ONBOARDING"
  | "CONVERSATIONS"
  | "QUEUE"
  | "CLOSE_DEALS"
  | "AD_CHANGES"
  | "CREATIVE_BANK"
  | "POSTS"
  | "MAESTRO_AGENDA"
  | "MANDATE_REVIEW"
  | "DEAL_TASKS"
  | "PLANNER_TASKS"
  | "LOST_DEALS";

// MARK_DEAL: ganho/perdido pela rota de mover do CRM; RETURN_TO_FLOW: devolve o perdido ao fluxo do número
type TodayAction = "MARK_DEAL" | "RETURN_TO_FLOW";

type TodayDeal = {
  id: string;
  title: string;
  contactName: string | null;
  whatsappContactId: string | null;
  stageName: string;
  value: number | null;
  // Dias parado na etapa (abertos) ou desde a perda (perdidos)
  days: number;
  wonStageId: string | null;
  lostStageId: string | null;
  lostReason: string | null;
};

type TodayItem = {
  type: TodayItemType;
  count: number;
  title: string;
  description: string | null;
  // Caminho relativo à empresa no painel
  web: string;
  // Tela do app mobile
  app: string | null;
  action: TodayAction | null;
  deals: TodayDeal[] | null;
};

type TodayView = {
  items: TodayItem[];
  generatedAt: string;
};

type TodayReturnToFlowResult = {
  result: "STARTED" | "OUTSIDE_WINDOW" | "NO_FLOW" | "SERVICE_LIMIT" | "FLOW_INACTIVE" | "NO_CONTACT" | "FAILED";
  flowName: string | null;
  whatsappContactId: string;
};

// Aprovações centralizadas na tela Hoje: a lista vem do servidor; aprovar e recusar usam as rotas de cada área
type TodayApprovalKind =
  "AD_CHANGE" | "CREATIVE_BANK" | "PILOT_CREATIVES" | "CREATIVE_REFRESH" | "MANDATE_REVIEW" | "POST" | "ASSISTANT_PLAN";

type TodayApprovalArea = "ADS" | "POSTS" | "ASSISTANT";

type TodayApproval = {
  kind: TodayApprovalKind;
  id: string;
  area: TodayApprovalArea;
  title: string;
  detail: string | null;
  // Por que foi proposto, ou o recado de quem pediu
  reason: string | null;
  accountId: string | null;
  accountName: string | null;
  imageUrls: string[];
  createdAt: string;
  expiresAt: string | null;
  // Arte da pauta: quando sai depois de aprovada
  scheduledFor: string | null;
  approveLabel: string;
  rejectLabel: string;
  rejectNote: "NONE" | "OPTIONAL" | "REQUIRED";
  canApprove: boolean;
  canReject: boolean;
  blockedReason: string | null;
  // Piloto: criativos prontos que entram na campanha ao aprovar
  creativeKeys: string[] | null;
  web: string;
  app: string | null;
};

type TodayApprovalsView = {
  items: TodayApproval[];
  generatedAt: string;
};
