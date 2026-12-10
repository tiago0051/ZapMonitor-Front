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
