// Estações do roteiro "Começar", na ordem em que a empresa passa a vender
type OnboardingStationKey = "ENTRY" | "INTERVIEW" | "CONNECT" | "SERVICE" | "FIRST_CAMPAIGN" | "FIRST_LEAD" | "ROUTINE";

// SKIPPED: o plano não tem o módulo da estação
type OnboardingStationStatus = "DONE" | "CURRENT" | "LATER" | "SKIPPED";

type OnboardingItem = {
  // O texto de cada item fica no front
  key: string;
  done: boolean;
  // Ajuda, mas não segura a estação
  optional: boolean;
  // Caminho relativo à empresa onde resolver
  target: string;
};

type OnboardingStationView = {
  station: OnboardingStationKey;
  status: OnboardingStationStatus;
  items: OnboardingItem[];
  target: string | null;
};

type ClientOnboarding = {
  currentStation: OnboardingStationKey;
  stationEnteredAt: string;
  daysInStation: number;
  // Cartão do início oculto pela empresa
  hidden: boolean;
  // Chegou à rotina: o cartão do início some
  completedAt: string | null;
  // Primeiro negócio vindo de conversa de anúncio
  firstLeadAt: string | null;
  modules: { crm: boolean; ads: boolean; brand: boolean; ai: boolean };
  stations: OnboardingStationView[];
  // Linha do tempo até o primeiro lead e diagnóstico de 48 h; nulo antes de publicar ou sem anúncios
  firstLead: FirstLeadTimeline | null;
  // Missões dos 30 dias depois do primeiro lead
  missions: OnboardingMissions | null;
};

type FirstLeadStepKey = "PUBLISHED" | "REVIEW" | "SPEND" | "CONVERSATION" | "DEAL";

type FirstLeadCause =
  | "AD_DISAPPROVED"
  | "AD_IN_REVIEW"
  | "ACCOUNT_PAYMENT"
  | "ACCOUNT_RESTRICTED"
  | "CAMPAIGN_PAUSED"
  | "NO_BUDGET"
  | "NO_SPEND"
  | "NO_CONVERSATIONS"
  | "WHATSAPP_PAYMENT"
  | "NUMBER_OFF"
  | "NUMBER_WITHOUT_FLOW"
  | "FLOW_STOPPED"
  | "NO_DEAL";

// LINK: caminho relativo à empresa; EXTERNAL: página da Meta; ACTIVATE_CAMPAIGN: ligar a campanha na hora
type FirstLeadFix =
  { kind: "LINK"; target: string } | { kind: "EXTERNAL"; url: string } | { kind: "ACTIVATE_CAMPAIGN"; adAccountId: string; metaId: string };

type FirstLeadTimeline = {
  publishedAt: string;
  steps: { step: FirstLeadStepKey; status: "DONE" | "WAITING" | "PROBLEM"; at: string | null; detail: string | null }[];
  // Nulo antes das 48 h ou com o lead já chegado
  diagnosis: { cause: FirstLeadCause; detail: string | null; fix: FirstLeadFix }[] | null;
  diagnosisAt: string;
};

type OnboardingMissionKey = "workLeads" | "closeDeal" | "approveBank" | "recordVideo" | "monthPlan" | "inviteTeam" | "reviewMandate";

type OnboardingMissions = {
  startedAt: string;
  // Dia da jornada, começando em 1
  day: number;
  featured: OnboardingMissionKey | null;
  items: { mission: OnboardingMissionKey; done: boolean; fromDay: number; available: boolean; target: string }[];
  completed: boolean;
};

type FindOnboardingRequestData = { params: { clientId: string } };

type SetOnboardingVisibilityRequestData = { params: { clientId: string }; body: { hidden: boolean } };
