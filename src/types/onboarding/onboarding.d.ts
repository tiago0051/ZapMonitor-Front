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
};

type FindOnboardingRequestData = { params: { clientId: string } };

type SetOnboardingVisibilityRequestData = { params: { clientId: string }; body: { hidden: boolean } };
