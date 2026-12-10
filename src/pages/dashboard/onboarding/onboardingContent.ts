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
  // o5: depois do primeiro lead a rotina vira as missões dos 30 dias (cada uma feita pelo uso real)
  workLeads: { label: "Atender os primeiros clientes e mover os negócios no funil", action: "Abrir o funil", permission: "crm.view" },
  closeDeal: { label: "Marcar o primeiro negócio como ganho ou perdido, com o motivo", action: "Abrir o funil", permission: "crm.view" },
  approveBank: { label: "Aprovar o primeiro lote de anúncios que a IA preparou", action: "Ver anúncios", permission: "ads.approve" },
  recordVideo: { label: "Gravar um vídeo a partir de um roteiro da IA", action: "Ver roteiros", permission: "ads.manage" },
  monthPlan: { label: "Ler o relatório da semana e aceitar ou ajustar o plano do mês", action: "Ver plano", permission: "planner.view" },
  inviteTeam: { label: "Convidar a equipe e dividir o atendimento", action: "Convidar", permission: "members.manage" },
  reviewMandate: {
    label: "Revisar as regras dos anúncios e decidir se a IA ganha mais liberdade",
    action: "Revisar",
    permission: "ads.approve",
  },
};

type MissionContent = { when: string; why: string };

// Por que cada missão importa e quando ela entra (tabela "Primeiros 30 dias"); o rótulo e o botão vêm de ITEM_CONTENT
export const MISSION_CONTENT: Record<OnboardingMissionKey, MissionContent> = {
  workLeads: { when: "Dia 1 a 3", why: "É o atalho do dia a dia e mostra o que a IA já qualificou." },
  closeDeal: {
    when: "Dia 3 a 7",
    why: "A venda marcada ensina a IA e os anúncios a buscar quem compra, não só quem conversa.",
  },
  approveBank: { when: "Primeira segunda-feira", why: "Sem anúncios novos aprovados, a campanha não testa nada novo." },
  recordVideo: { when: "Semana 1", why: "Vídeo de verdade é o anúncio que mais vende; a IA corta as versões curtas." },
  monthPlan: { when: "Semana 2", why: "Liga as postagens da semana e a agenda do mês." },
  inviteTeam: { when: "Semana 2 a 4", why: "Tira você da fila e deixa a IA ganhar mais liberdade nos anúncios." },
  reviewMandate: { when: "Dia 30", why: "Primeira revisão do mês: quanto custou cada venda e se a IA acertou." },
};

export const FIRST_LEAD_STEP_LABEL: Record<FirstLeadStepKey, string> = {
  PUBLISHED: "Campanha publicada",
  REVIEW: "Meta aprovou o anúncio",
  SPEND: "Anúncio começou a rodar",
  CONVERSATION: "Primeira conversa vinda do anúncio",
  DEAL: "A conversa virou negócio no funil",
};

type CauseContent = { title: string; description: string; action: string; permission: Permission };

// Diagnóstico de 48 h sem cliente: o que aconteceu e o conserto em um toque
export const FIRST_LEAD_CAUSE_CONTENT: Record<FirstLeadCause, CauseContent> = {
  AD_DISAPPROVED: {
    title: "A Meta reprovou anúncio",
    description: "Troque o texto ou a imagem do anúncio reprovado.",
    action: "Ver anúncios",
    permission: "ads.approve",
  },
  AD_IN_REVIEW: {
    title: "A Meta ainda está revisando",
    description: "Passou de 48 horas e o anúncio continua em análise. Confira a campanha.",
    action: "Ver campanha",
    permission: "ads.view",
  },
  ACCOUNT_PAYMENT: {
    title: "Pagamento pendente na conta de anúncios",
    description: "Sem pagamento em dia, a Meta não mostra o anúncio. Acerte a forma de pagamento.",
    action: "Abrir pagamento na Meta",
    permission: "ads.manage",
  },
  ACCOUNT_RESTRICTED: {
    title: "Conta de anúncios com restrição",
    description: "A Meta limitou a conta. Veja o que ela pede para liberar.",
    action: "Ver na Meta",
    permission: "ads.manage",
  },
  CAMPAIGN_PAUSED: {
    title: "A campanha está pausada",
    description: "Ligue de novo para o anúncio voltar a aparecer.",
    action: "Ligar campanha",
    permission: "ads.approve",
  },
  NO_BUDGET: {
    title: "Campanha sem verba por dia",
    description: "Defina quanto gastar por dia para o anúncio rodar.",
    action: "Ver campanha",
    permission: "ads.approve",
  },
  NO_SPEND: {
    title: "O anúncio ainda não gastou nada",
    description: "A campanha está ligada, mas a Meta não entregou. Confira o público e a verba.",
    action: "Ver campanha",
    permission: "ads.view",
  },
  NO_CONVERSATIONS: {
    title: "O anúncio roda, mas ninguém chamou",
    description: "Veja os resultados; trocar a imagem ou a oferta costuma resolver.",
    action: "Ver resultados",
    permission: "ads.view",
  },
  WHATSAPP_PAYMENT: {
    title: "WhatsApp com problema de pagamento",
    description: "A Meta está recusando mensagens do número até o pagamento ser acertado.",
    action: "Resolver na Meta",
    permission: "channels.manage",
  },
  NUMBER_OFF: {
    title: "O número da campanha está desligado",
    description: "Quem clica no anúncio cai num número que não atende.",
    action: "Ver números",
    permission: "channels.manage",
  },
  NUMBER_WITHOUT_FLOW: {
    title: "Número sem atendimento automático",
    description: "Ninguém responde quem chega pelo anúncio. Ligue o atendimento no número.",
    action: "Ligar atendimento",
    permission: "flows.manage",
  },
  FLOW_STOPPED: {
    title: "O atendimento automático está parado",
    description: "O fluxo do número está desligado. Ligue de novo.",
    action: "Abrir fluxos",
    permission: "flows.manage",
  },
  NO_DEAL: {
    title: "Conversas chegaram, mas nenhuma virou negócio",
    description: "Confira se o atendimento cria o negócio no funil quando a pessoa chega pelo anúncio.",
    action: "Abrir fluxos",
    permission: "flows.manage",
  },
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
