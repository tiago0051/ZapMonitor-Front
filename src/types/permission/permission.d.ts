type TenantRole = "IMPLANTER" | "ADMIN" | "SUPERVISOR" | "ATTENDANT" | "CUSTOM";

type Permission =
  | "whatsapp.chat"
  | "whatsapp.calls"
  | "email.view"
  | "emailSettings.manage"
  | "reports.view"
  | "members.manage"
  | "management.view"
  | "permissionGroups.manage"
  | "flows.manage"
  | "serviceGroups.manage"
  | "aiAgents.manage"
  | "templates.manage"
  | "categories.manage"
  | "quickReplies.manage"
  | "channels.manage"
  | "googleCalendar.manage"
  | "httpIntegrations.manage"
  | "api.manage"
  | "contacts.view"
  | "contacts.manage"
  | "contacts.block"
  | "crm.view"
  | "crm.viewAll"
  | "crm.manage"
  | "ads.view"
  | "ads.manage"
  | "ads.approve"
  | "broadcasts.view"
  | "broadcasts.send"
  | "posts.view"
  | "posts.manage"
  | "posts.publish"
  | "brand.manage"
  | "planner.view"
  | "planner.manage"
  | "strategies.view"
  | "strategies.manage"
  | "offers.view"
  | "offers.manage"
  | "agency.view"
  | "agency.manage";

type PermissionDefinition = {
  key: Permission;
  module: string;
  label: string;
  description: string;
  implanterOnly: boolean;
};

type PermissionGroup = {
  id: string;
  name: string;
  description: string | null;
  permissions: Permission[];
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

type TenantAccess = {
  role: TenantRole;
  permissionGroupId: string | null;
  permissionGroupName: string | null;
  permissions: Permission[];
  // O plano do tenant inclui o módulo CRM
  crmEnabled: boolean;
  // O plano do tenant inclui o módulo de anúncios
  adsEnabled: boolean;
  // O plano do tenant inclui o módulo de redes sociais (postagens, estúdio)
  organicEnabled: boolean;
  // O plano do tenant inclui o maestro e a área Agência
  agencyEnabled: boolean;
  // Vencimento do plano, para o aviso dos últimos dias
  plan?: PlanStatus;
  // O tenant exige verificação em duas etapas e o usuário ainda não ativou
  twoFactorSetupRequired?: boolean;
};
