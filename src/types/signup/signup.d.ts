// Entrada sem implantador (o7): criar a própria empresa com o teste grátis

type SignupBlockReason = "HAS_COMPANY" | "ALREADY_USED" | "WHATSAPP_USED" | "TOO_MANY";

// Quem atende o "Falar com a gente": o implantador responsável ou o comercial do sistema
type PlanContact = {
  source: "IMPLANTER" | "SALES";
  name: string | null;
  // Só dígitos, com DDI
  whatsapp: string | null;
  email: string | null;
};

type SignupStatus = {
  canCreate: boolean;
  reason: SignupBlockReason | null;
  message: string | null;
  trialDays: number;
  // Contato do comercial
  contact: PlanContact | null;
};

type SignupCompany = {
  clientId: string;
  clientName: string;
};

type ClientPlanContact = {
  plan: PlanStatus;
  contact: PlanContact | null;
};

// Empresa criada pelo cadastro esperando um implantador responsável
type SignupQueueItem = {
  clientId: string;
  clientName: string;
  ownerName: string;
  ownerEmail: string;
  whatsapp: string;
  createdAt: string;
  plan: PlanStatus;
};

type SignupSettings = {
  // Nulo usa o padrão do sistema
  trialPlanTemplate: { id: string; name: string } | null;
  trialItems: { resource: BillingResource; quantity: number }[];
  trialDays: number;
  salesContactName: string | null;
  salesWhatsapp: string | null;
  salesEmail: string | null;
};

type SaveSignupSettingsBody = {
  salesContactName: string | null;
  salesWhatsapp: string | null;
  salesEmail: string | null;
};
