// Entrevista do Começar (o2): respostas sobre o negócio e o "Montar tudo"
type InterviewSalesMethod = "CONSULTATION" | "VISIT" | "PROPOSAL" | "DIRECT";

type InterviewAttendance = "TEAM" | "AI" | "BOTH";

type InterviewHours = {
  // 0 = domingo ... 6 = sábado
  weekdays: number[];
  start: string;
  end: string;
};

type InterviewAnswers = {
  product: string | null;
  averageTicket: number | null;
  region: string | null;
  salesMethod: InterviewSalesMethod | null;
  hours: InterviewHours | null;
  site: string | null;
  instagram: string | null;
  attendance: InterviewAttendance | null;
};

type InterviewPart = "HOURS" | "SITE" | "BRAND" | "NICHES" | "OFFER" | "FUNNEL" | "LOST_REASONS" | "AGENT_OFFER";

type InterviewPartStatus = "PENDING" | "RUNNING" | "DONE" | "FAILED" | "SKIPPED";

// PLAN: fora do plano; AI: sem IA ou cota acabou; PERMISSION: sem permissão; NO_ANSWER: sem resposta; DEPENDENCY: depende de outra parte
type InterviewSkipReason = "PLAN" | "AI" | "PERMISSION" | "NO_ANSWER" | "DEPENDENCY";

type InterviewPartResult = {
  part: InterviewPart;
  status: InterviewPartStatus;
  skipReason: InterviewSkipReason | null;
  message: string | null;
  // O que foi criado: offerId, pipelineId, flowId, aiAgentId, sourceId
  refs: Record<string, string>;
  finishedAt: string | null;
  // Revisado e aceito pelo cliente
  acceptedAt: string | null;
};

type InterviewBuildStatus = "IDLE" | "QUEUED" | "RUNNING" | "DONE";

type InterviewNumber = {
  id: string;
  phoneNumber: string;
  provider: string;
  flowId: string | null;
  flowName: string | null;
};

type ClientInterview = {
  answers: InterviewAnswers;
  // Horário da empresa, para preencher a pergunta
  suggestedHours: InterviewHours | null;
  missing: (keyof InterviewAnswers)[];
  completedAt: string | null;
  build: {
    status: InterviewBuildStatus;
    running: boolean;
    startedAt: string | null;
    finishedAt: string | null;
    parts: InterviewPartResult[];
  };
  modules: { crm: boolean; brand: boolean; ai: boolean };
  // Fluxo do funil montado; vai para o número só depois do simulador (d-09)
  salesFlow: {
    id: string;
    name: string;
    active: boolean;
    published: boolean;
    simulatedAt: string | null;
    whatsappConfigurationIds: string[];
  } | null;
  numbers: InterviewNumber[];
};

type InterviewClientParams = { params: { clientId: string } };

type SaveInterviewRequestData = InterviewClientParams & { body: { answers: InterviewAnswers } };

type BuildInterviewRequestData = InterviewClientParams & { body: { answers?: InterviewAnswers; parts?: InterviewPart[] } };

type AcceptInterviewPartRequestData = { params: { clientId: string; part: InterviewPart } };

type GoLiveFlowRequestData = { params: { clientId: string; flowId: string }; body: { whatsappConfigurationIds?: string[] } };
