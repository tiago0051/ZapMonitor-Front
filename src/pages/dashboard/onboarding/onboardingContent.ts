import { Building2, Megaphone, MessageCircle, MessagesSquare, Plug, Sparkles, Sun, type LucideIcon } from "lucide-react";

type StationContent = {
  title: string;
  // Curto, para o painel do implantador e o cartão do início
  shortTitle: string;
  description: string;
  icon: LucideIcon;
};

// O back calcula o status; os textos ficam aqui, em linguagem de dono de pequeno negócio
export const STATION_CONTENT: Record<OnboardingStationKey, StationContent> = {
  ENTRY: {
    title: "Entrada",
    shortTitle: "Entrada",
    description: "A empresa já existe. Falta dizer quem vai atender as conversas.",
    icon: Building2,
  },
  INTERVIEW: {
    title: "Sobre o seu negócio",
    shortTitle: "Seu negócio",
    description: "O que você vende e como vende. A IA usa isso nos anúncios, no atendimento e no funil.",
    icon: Sparkles,
  },
  CONNECT: {
    title: "Conectar",
    shortTitle: "Conectar",
    description:
      "Ligue o WhatsApp da empresa e, se for anunciar, entre com o Facebook: a conta, a página e o resto a gente escolhe e você só confere.",
    icon: Plug,
  },
  SERVICE: {
    title: "Atendimento",
    shortTitle: "Atendimento",
    description: "Deixe o WhatsApp respondendo sozinho e converse com ele antes dos clientes.",
    icon: MessagesSquare,
  },
  FIRST_CAMPAIGN: {
    title: "Primeira campanha",
    shortTitle: "Campanha",
    description: "A IA monta a campanha, você aprova as imagens e quanto quer gastar por dia.",
    icon: Megaphone,
  },
  FIRST_LEAD: {
    title: "Primeiro cliente do anúncio",
    shortTitle: "1º cliente",
    description:
      "Depois que a campanha vai ao ar, a Meta revisa o anúncio (de 24 a 48 horas). Aqui você vê quando o primeiro interessado chega.",
    icon: MessageCircle,
  },
  ROUTINE: {
    title: "Rotina",
    shortTitle: "Rotina",
    description: "Tudo pronto. Agora o dia a dia: atender quem a IA passar, marcar as vendas e aprovar o que a IA preparar.",
    icon: Sun,
  },
};

type ItemContent = {
  label: string;
  // Texto do botão que leva para resolver
  action: string;
  // Quem pode resolver; sem a permissão, o item aparece sem o botão
  permission: Permission;
};

export const ITEM_CONTENT: Record<string, ItemContent> = {
  serviceGroup: {
    label: "Grupo de atendimento com pelo menos uma pessoa",
    action: "Criar grupo",
    permission: "serviceGroups.manage",
  },
  team: { label: "Convidar sócio ou atendentes", action: "Convidar", permission: "members.manage" },
  interview: {
    label: "Responder as perguntas sobre o negócio e montar tudo",
    action: "Responder",
    permission: "brand.manage",
  },
  number: { label: "Conectar o WhatsApp da empresa", action: "Conectar número", permission: "channels.manage" },
  officialNumber: {
    label: "Conectar o WhatsApp pela conta oficial da Meta",
    action: "Conectar número",
    permission: "channels.manage",
  },
  meta: { label: "Entrar com o Facebook", action: "Conectar", permission: "ads.manage" },
  metaManage: {
    label: "Deixar o sistema criar anúncios na sua conta",
    action: "Conectar de novo",
    permission: "ads.manage",
  },
  adAccount: { label: "Escolher a conta de anúncios", action: "Escolher conta", permission: "ads.manage" },
  metaPage: {
    label: "Página do Facebook da empresa (o Instagram vem junto)",
    action: "Conferir página",
    permission: "ads.manage",
  },
  starterTemplates: {
    label: "Três mensagens prontas enviadas para a Meta aprovar (retomar conversa, lembrete e acompanhamento)",
    action: "Ver modelos",
    permission: "templates.manage",
  },
  resumeFollowUp: {
    label: "A mensagem de retomar conversa foi aprovada: use no follow-up do atendimento, que você tinha mudado",
    action: "Abrir fluxos",
    permission: "flows.manage",
  },
  companyHours: {
    label: "Horário da empresa (vale para o atendimento e para os anúncios)",
    action: "Ver horário",
    permission: "flows.manage",
  },
  flowOnNumber: { label: "Atendimento automático ligado em cada número", action: "Abrir fluxos", permission: "flows.manage" },
  testedFlow: { label: "Conversar com o atendimento no simulador", action: "Abrir fluxos", permission: "flows.manage" },
  aiAgent: { label: "Agente de IA que responde e qualifica", action: "Criar agente", permission: "aiAgents.manage" },
  template: {
    label: "Modelo de mensagem para voltar a falar com o cliente",
    action: "Criar modelo",
    permission: "templates.manage",
  },
  campaignDraft: { label: "Pedir a campanha para a IA", action: "Pedir campanha", permission: "ads.manage" },
  campaignPublished: { label: "Aprovar os anúncios e publicar", action: "Aprovar e publicar", permission: "ads.approve" },
  saleEvent: { label: "Avisar as vendas para a Meta", action: "Configurar", permission: "ads.manage" },
  adConversation: { label: "Primeira conversa vinda do anúncio", action: "Ver conversas", permission: "whatsapp.chat" },
  adDeal: { label: "A conversa virou negócio no funil", action: "Abrir o funil", permission: "crm.view" },
  firstService: { label: "Assumir uma conversa da fila", action: "Ir para a fila", permission: "whatsapp.chat" },
};

// Mesma lista do back: quem configura alguma parte vê o cartão no início e pode ocultá-lo
export const SETUP_PERMISSIONS: Permission[] = [
  "channels.manage",
  "serviceGroups.manage",
  "flows.manage",
  "members.manage",
  "crm.manage",
  "ads.manage",
  "brand.manage",
];

export const stationPosition = (onboarding: ClientOnboarding) => {
  const active = onboarding.stations.filter((view) => view.status !== "SKIPPED");
  const index = active.findIndex((view) => view.station === onboarding.currentStation);

  return {
    index: index < 0 ? active.length - 1 : index,
    total: active.length,
    done: active.filter((view) => view.status === "DONE").length,
  };
};
