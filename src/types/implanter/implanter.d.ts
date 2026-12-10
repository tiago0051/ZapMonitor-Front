type ImplanterClient = {
  id: string;
  name: string;
  activeMembers: number;
  createdAt: string;
  // É o implantador representante (responsável pela venda) e pode renovar o plano
  isRepresentative: boolean;
  plan: PlanStatus;
};

type ImplanterUserMembership = {
  clientId: string;
  clientName: string;
  role: TenantRole;
  permissionGroupId: string | null;
  permissionGroupName: string | null;
  active: boolean;
};

type ImplanterUser = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  // Apenas os vínculos com tenants do implantador
  memberships: ImplanterUserMembership[];
  // Falso quando o usuário também está em tenants que o implantador não implanta
  canEditProfile: boolean;
};

// Saúde do tenant no painel do implantador: primeiros passos, último atendimento e alertas
type ImplanterClientHealth = {
  clientId: string;
  steps: {
    numberConnected: boolean;
    flowOnEveryNumber: boolean;
    groupWithPeople: boolean;
    aiAgent: boolean;
  };
  completedSteps: number;
  totalSteps: number;
  lastServiceAt: string | null;
  alerts: { type: "NUMBER_DISCONNECTED" | "NUMBER_WITHOUT_FLOW" | "AI_PAUSED"; message: string }[];
  // Estação do Começar e há quantos dias está nela; nulo se não deu para calcular
  onboarding: {
    currentStation: OnboardingStationKey;
    stationEnteredAt: string;
    daysInStation: number;
    completedAt: string | null;
  } | null;
};
