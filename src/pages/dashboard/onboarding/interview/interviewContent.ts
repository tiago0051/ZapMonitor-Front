import { Bot, Clock, Globe, Package, Sparkles, Tags, ThumbsDown, Workflow, type LucideIcon } from "lucide-react";

export const SALES_METHOD_OPTIONS: { value: InterviewSalesMethod; label: string; hint: string }[] = [
  { value: "DIRECT", label: "Vendo direto pela conversa", hint: "O cliente pergunta, eu mostro e já fecha" },
  { value: "PROPOSAL", label: "Mando orçamento ou proposta", hint: "Preciso entender o pedido antes de passar o valor" },
  { value: "CONSULTATION", label: "Faço uma consulta ou reunião", hint: "Converso com o cliente antes de ele decidir" },
  { value: "VISIT", label: "Marco visita ou horário", hint: "O cliente vem até mim ou eu vou até ele" },
];

export const ATTENDANCE_OPTIONS: { value: InterviewAttendance; label: string }[] = [
  { value: "BOTH", label: "A IA responde primeiro e passa para a equipe" },
  { value: "AI", label: "A IA atende e a equipe só fecha a venda" },
  { value: "TEAM", label: "Só a equipe atende" },
];

export const WEEKDAYS = [
  { value: 1, short: "Seg" },
  { value: 2, short: "Ter" },
  { value: 3, short: "Qua" },
  { value: 4, short: "Qui" },
  { value: 5, short: "Sex" },
  { value: 6, short: "Sáb" },
  { value: 0, short: "Dom" },
];

type PartContent = {
  title: string;
  description: string;
  icon: LucideIcon;
  // Onde ajustar (relativo à empresa); com a referência criada quando há
  target: (refs: Record<string, string>) => string;
  action: string;
  permission: Permission;
};

export const PART_CONTENT: Record<InterviewPart, PartContent> = {
  HOURS: {
    title: "Horário de atendimento",
    description: "Quando a empresa atende. Fora dele, o atendimento avisa o cliente.",
    icon: Clock,
    target: () => "configuration?tab=companyHours",
    action: "Ajustar horário",
    permission: "flows.manage",
  },
  SITE: {
    title: "Leitura do site",
    description: "O texto do seu site vira material para a IA conhecer a empresa.",
    icon: Globe,
    target: () => "configuration?tab=brandIdentity",
    action: "Ver base da marca",
    permission: "brand.manage",
  },
  BRAND: {
    title: "Perfil da marca",
    description: "O que você vende, para quem e como fala. As IAs de anúncio, postagem e atendimento leem daqui.",
    icon: Sparkles,
    target: () => "configuration?tab=brandIdentity",
    action: "Ajustar marca",
    permission: "brand.manage",
  },
  NICHES: {
    title: "Para quem você vende",
    description: "Os tipos de cliente que mais compram. Os anúncios partem daqui.",
    icon: Tags,
    target: () => "configuration?tab=brandIdentity",
    action: "Ajustar públicos",
    permission: "brand.manage",
  },
  OFFER: {
    title: "Oferta",
    description: "Preço, condições e respostas para as dúvidas mais comuns.",
    icon: Package,
    target: () => "offers",
    action: "Ajustar oferta",
    permission: "offers.manage",
  },
  FUNNEL: {
    title: "Funil de vendas e atendimento com IA",
    description: "As etapas da venda e o atendimento que responde quem chega. Ele só vai para o seu número depois do teste.",
    icon: Workflow,
    target: () => "configuration?tab=pipeline",
    action: "Ajustar funil",
    permission: "crm.manage",
  },
  LOST_REASONS: {
    title: "Motivos de perda",
    description: "Por que uma venda não fecha. Ajuda a entender onde melhorar.",
    icon: ThumbsDown,
    target: () => "configuration?tab=lostReason",
    action: "Ajustar motivos",
    permission: "crm.manage",
  },
  AGENT_OFFER: {
    title: "Oferta no atendimento",
    description: "O atendimento com IA passa a conhecer a oferta para responder preço e condições.",
    icon: Bot,
    target: () => "configuration?tab=aiAgent",
    action: "Ver agente",
    permission: "aiAgents.manage",
  },
};

export const SKIP_REASON_LABEL: Record<InterviewSkipReason, string> = {
  PLAN: "Fora do seu plano",
  AI: "Precisa da inteligência artificial (fora do plano ou a cota do mês acabou)",
  PERMISSION: "Você não tem permissão para esta parte; peça a quem cuida dela",
  NO_ANSWER: "Pergunta não respondida",
  DEPENDENCY: "Depende de outra parte que não ficou pronta",
};

export const STATUS_LABEL: Record<InterviewPartStatus, string> = {
  PENDING: "Na fila",
  RUNNING: "Montando",
  DONE: "Pronto",
  FAILED: "Não deu certo",
  SKIPPED: "Pulado",
};
