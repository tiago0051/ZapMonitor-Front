type OwnerUserSummary = {
  id: string;
  name: string;
  email: string;
};

type OwnerImplanter = OwnerUserSummary & {
  totalClients: number;
  newClients: number;
  activeUsers: number;
  messages: number;
  services: number;
};

type OwnerImplanters = {
  implanters: OwnerImplanter[];
  clientsWithoutImplanter: number;
};

type OwnerClient = {
  id: string;
  name: string;
  createdAt: string;
  implanter: OwnerUserSummary | null;
  activeUsers: number;
  messages: number;
  services: number;
  // Vencimento do plano
  plan?: PlanStatus;
  // Segmento da inteligência de anúncios (definido pela equipe do ZScale)
  adSegment: string | null;
  // O cliente pediu para não participar da inteligência compartilhada
  adIntelligenceOptOut: boolean;
  // Exclusão pedida pelo dono; preenchido enquanto os dados são apagados
  deletingAt: string | null;
  // Criada pelo próprio cadastro, com teste grátis
  fromSignup: boolean;
};

type OwnerAdSegment = { value: string; label: string };

// Qualidade e custo da agência de IA (f6)
type OwnerAgentQuality = {
  costPerMillionTokens: number;
  usageWindowDays: number;
  agents: {
    agentId: string;
    label: string | null;
    manager: string | null;
    runs: number;
    failed: number;
    totalTokens: number;
    averageDurationMs: number;
    cost: number;
  }[];
  validators: {
    validatorId: string;
    label: string;
    total: number;
    passed: number;
    failed: number;
    unsure: number;
    codeFailed: number;
    passRate: number | null;
    humanApproved: number;
    humanRejected: number;
    sampleAgree: number;
    sampleDisagree: number;
    sampleAgreement: number | null;
  }[];
  limits: {
    resource: string;
    label: string;
    unit: string;
    tenants: number;
    p50: number;
    p90: number;
    max: number;
    suggested: number;
    enoughData: boolean;
  }[];
};
