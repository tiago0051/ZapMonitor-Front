import * as React from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useUserContext } from "@/context/UserContext/userContext";
import {
  FiActivity,
  FiBook,
  FiHome,
  FiSun,
  FiBriefcase,
  FiCalendar,
  FiCompass,
  FiColumns,
  FiUser,
  FiLogOut,
  FiMail,
  FiRepeat,
  FiSend,
  FiSettings,
  FiSpeaker,
  FiTarget,
  FiInstagram,
  FiImage,
  FiTrendingUp,
  FiUsers,
  FiZap,
  FiPackage,
  FiFileText,
  FiMoreHorizontal,
  FiPlus,
} from "react-icons/fi";
import { FaGooglePlay, FaWhatsapp } from "react-icons/fa";
import { canOfferAndroidApp, GOOGLE_PLAY_URL } from "@/utils/androidApp";
import { ChevronDown, ChevronsUpDown, PanelLeftIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { clientService } from "@/services/api/clientService";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useMenuBadges } from "@/hooks/use-menu-badges";

type BadgeKey = keyof MenuBadges;

type NavItem = {
  title: string;
  icon: React.ComponentType;
  url: string;
  permission?: Permission;
  // Basta uma destas permissões
  anyPermission?: Permission[];
  requiresCrm?: boolean;
  requiresAds?: boolean;
  requiresOrganic?: boolean;
  requiresAdsOrOrganic?: boolean;
  requiresAgency?: boolean;
  // Contadores somados no selo do item
  badges?: BadgeKey[];
  // Texto do selo para quem usa leitor de tela e no balão do menu encolhido
  badgeLabel?: string;
};

// Itens sem permissão ficam visíveis para qualquer membro do cliente; os do CRM, anúncios, redes sociais e agência também
// dependem do plano. No topo só as áreas do dia a dia (atendimento e postagens primeiro); o resto fica recolhido em "Mais".
const mainItems: NavItem[] = [
  { title: "Início", icon: FiHome, url: "" },
  // Tela Hoje (o6): o que depende da pessoa, de todas as áreas; o servidor só manda o que ela pode ver
  { title: "Hoje", icon: FiSun, url: "hoje" },
  {
    title: "Atendimento",
    icon: FaWhatsapp,
    url: "whatsapp",
    permission: "whatsapp.chat",
    badges: ["queueWaiting"],
    badgeLabel: "esperando na fila",
  },
  {
    title: "Postagens",
    icon: FiInstagram,
    url: "posts",
    permission: "posts.view",
    requiresOrganic: true,
    badges: ["postsApprovals"],
    badgeLabel: "postagens esperando aprovação",
  },
  {
    title: "CRM",
    icon: FiColumns,
    url: "crm",
    permission: "crm.view",
    requiresCrm: true,
    badges: ["crmTasksDue"],
    badgeLabel: "tarefas vencidas ou para hoje",
  },
  {
    title: "Tráfego pago",
    icon: FiSpeaker,
    url: "ads",
    permission: "ads.view",
    requiresAds: true,
    badges: ["adsApprovals"],
    badgeLabel: "mudanças esperando aprovação",
  },
];

// Seções sem nenhum item visível somem
const moreSections: { label: string; items: NavItem[] }[] = [
  {
    label: "Relacionamento",
    items: [
      { title: "Contatos", icon: FiBook, url: "contacts", permission: "contacts.view" },
      { title: "Propostas", icon: FiFileText, url: "proposals", permission: "crm.view", requiresCrm: true },
      { title: "Disparos", icon: FiSend, url: "broadcasts", permission: "broadcasts.view" },
      { title: "E-mails", icon: FiMail, url: "email", permission: "email.view" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { title: "Assistente", icon: FiZap, url: "assistant" },
      { title: "Agência", icon: FiCompass, url: "agency", permission: "agency.view", requiresAgency: true },
      { title: "Estratégias", icon: FiTarget, url: "strategies", permission: "strategies.view" },
      { title: "Ofertas", icon: FiPackage, url: "offers", permission: "offers.view" },
      {
        title: "Planejamento",
        icon: FiCalendar,
        url: "planner",
        permission: "planner.view",
        badges: ["plannerTasksDue"],
        badgeLabel: "tarefas vencidas ou para hoje",
      },
      // O estúdio também faz criativos de anúncio: basta um dos dois módulos
      { title: "Estúdio", icon: FiImage, url: "studio", anyPermission: ["ads.manage", "posts.manage"], requiresAdsOrOrganic: true },
    ],
  },
  {
    label: "Gestão",
    items: [
      { title: "Gestão", icon: FiActivity, url: "management", anyPermission: ["management.view", "reports.view"] },
      { title: "Usuários", icon: FiUsers, url: "members", permission: "members.manage" },
      { title: "Configurações", icon: FiSettings, url: "configuration" },
    ],
  },
];

const MORE_OPEN_KEY = "zscale:sidebarMoreOpen";

const readMoreOpen = () => {
  try {
    return localStorage.getItem(MORE_OPEN_KEY) === "1";
  } catch {
    return false;
  }
};

const formatBadge = (count: number) => (count > 99 ? "99+" : String(count));

// Até duas iniciais do nome, para o avatar do menu da conta
const initialsOf = (name: string | undefined) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { logout, user } = useUserContext();
  const { toggleSidebar, setOpenMobile, isMobile, state, setOpen } = useSidebar();
  const baseUrl = useBaseUrl();
  const { can, canUseCrm, canUseAds, client, access } = useClientContext();
  const { pathname } = useLocation();

  // No celular o menu é um Sheet: fecha ao navegar
  React.useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  // Mesma consulta da tela de clientes: trocar só faz sentido com mais de um cliente
  const findAllClientQuery = useQuery({
    queryKey: ["clients"],
    queryFn: () => clientService.findAll(),
  });
  const canSwitchClient = (findAllClientQuery.data?.length ?? 0) > 1;

  const badges = useMenuBadges();

  // Início só fica marcado na própria tela de início, não nas telas dentro dela
  const isActive = (url: string) => (url === baseUrl ? pathname === url : pathname === url || pathname.startsWith(`${url}/`));
  const isVisible = (item: NavItem) =>
    (!item.permission || can(item.permission)) &&
    (!item.anyPermission || item.anyPermission.some((permission) => can(permission))) &&
    (!item.requiresCrm || canUseCrm) &&
    (!item.requiresAds || canUseAds) &&
    (!item.requiresOrganic || access.organicEnabled) &&
    (!item.requiresAdsOrOrganic || access.adsEnabled || access.organicEnabled) &&
    (!item.requiresAgency || access.agencyEnabled);
  const badgeCount = (item: NavItem) => (item.badges ?? []).reduce((total, key) => total + (badges?.[key] ?? 0), 0);

  const visibleMore = moreSections
    .map((section) => ({ ...section, items: section.items.filter(isVisible) }))
    .filter((section) => section.items.length > 0);
  const moreItems = visibleMore.flatMap((section) => section.items);
  const moreBadge = moreItems.reduce((total, item) => total + badgeCount(item), 0);
  // Abre sozinho quando a tela atual está dentro do "Mais"; senão vale a última escolha
  const isInMore = moreItems.some((item) => isActive(`${baseUrl}/${item.url}`));
  const [moreOpen, setMoreOpen] = React.useState(readMoreOpen);
  const showMore = moreOpen || isInMore;
  const toggleMore = () => {
    // Menu encolhido: abre o menu inteiro com o "Mais" aberto
    if (state === "collapsed" && !isMobile) {
      setOpen(true);
      setMoreOpen(true);
      return;
    }
    const next = !showMore;
    setMoreOpen(next);
    try {
      if (next) localStorage.setItem(MORE_OPEN_KEY, "1");
      else localStorage.removeItem(MORE_OPEN_KEY);
    } catch {
      // Sem armazenamento, vale só nesta visita
    }
  };

  const renderItem = (item: NavItem) => {
    const url = item.url ? `${baseUrl}/${item.url}` : baseUrl;
    const count = badgeCount(item);
    const badgeText = count > 0 ? `${formatBadge(count)} ${item.badgeLabel ?? ""}`.trim() : null;
    const showNewPost = item.url === "posts" && can("posts.manage");
    return (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton asChild tooltip={badgeText ? `${item.title} · ${badgeText}` : item.title} isActive={isActive(url)}>
          <Link to={url} className="font-medium">
            <item.icon />
            <span>{item.title}</span>
            {badgeText && <span className="sr-only">, {badgeText}</span>}
          </Link>
        </SidebarMenuButton>
        {showNewPost && (
          // Atalho do fluxo mais usado depois do atendimento: abre a criação direto
          <SidebarMenuAction asChild showOnHover={false} className={cn(count > 0 && "right-8")}>
            <Link to={`${baseUrl}/posts?new=1`} title="Novo post" aria-label="Novo post">
              <FiPlus />
            </Link>
          </SidebarMenuAction>
        )}
        {count > 0 && (
          <>
            <SidebarMenuBadge className="bg-primary text-primary-foreground rounded-full px-1.5" aria-hidden>
              {formatBadge(count)}
            </SidebarMenuBadge>
            {/* Menu encolhido: só um ponto no ícone; o número fica no balão */}
            <span
              aria-hidden
              className="bg-primary pointer-events-none absolute top-1 right-1 hidden size-2 rounded-full group-data-[collapsible=icon]:block"
            />
          </>
        )}
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar variant="floating" collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={"Início"} asChild>
              <Link to={baseUrl}>
                <img src="/favicon.svg" alt="" className="size-6 shrink-0 rounded-sm" />
                <p className="text-foreground text-2xl font-bold">
                  Z<span className="text-primary">Scale</span>
                </p>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
            <p className="text-muted-foreground px-2 pt-1 text-xs">Cliente</p>
            <p className="truncate px-2 text-sm font-semibold" title={client.name}>
              {client.name}
            </p>
          </SidebarMenuItem>
          {!isMobile && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={"Encolher"}>
                <button onClick={toggleSidebar}>
                  <PanelLeftIcon />
                  <span>Encolher</span>
                </button>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-0">
        <SidebarGroup className="py-1">
          <SidebarMenu className="gap-1">{mainItems.filter(isVisible).map(renderItem)}</SidebarMenu>
        </SidebarGroup>
        {visibleMore.length > 0 && (
          <SidebarGroup className="py-1">
            <SidebarMenu className="gap-1">
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={moreBadge > 0 ? `Mais · ${formatBadge(moreBadge)} pendentes` : "Mais"}
                  aria-expanded={showMore}
                  onClick={toggleMore}
                  className="text-muted-foreground"
                >
                  <FiMoreHorizontal />
                  <span>Mais</span>
                  <ChevronDown className={cn("ml-auto transition-transform", showMore && "rotate-180")} aria-hidden />
                </SidebarMenuButton>
                {!showMore && moreBadge > 0 && (
                  <span
                    aria-hidden
                    className="bg-primary pointer-events-none absolute top-1 right-1 size-2 rounded-full"
                  />
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
        {showMore &&
          visibleMore.map((section) => (
            <SidebarGroup key={section.label} className="py-1">
              <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
              <SidebarMenu className="gap-1">{section.items.map(renderItem)}</SidebarMenu>
            </SidebarGroup>
          ))}
      </SidebarContent>
      {/* Conta, troca de cliente e painéis num menu só: o rodapé ocupa uma linha e sobra espaço para o menu principal */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  tooltip={user?.name ?? "Conta"}
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-semibold">
                    {initialsOf(user?.name)}
                  </span>
                  <span className="grid min-w-0 flex-1 text-left leading-tight">
                    <span className="truncate text-sm font-medium">{user?.name ?? "Conta"}</span>
                    <span className="text-muted-foreground truncate text-xs">{user?.email}</span>
                  </span>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" sideOffset={8} className="min-w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-medium">{user?.name}</p>
                  <p className="text-muted-foreground truncate text-xs">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {canSwitchClient && (
                  <DropdownMenuItem asChild>
                    <Link to={`/auth/select_client`}>
                      <FiRepeat />
                      Trocar cliente
                    </Link>
                  </DropdownMenuItem>
                )}
                {user?.isImplanter && (
                  <DropdownMenuItem asChild>
                    <Link to={`/dashboard/implanter`}>
                      <FiBriefcase />
                      Painel do implantador
                    </Link>
                  </DropdownMenuItem>
                )}
                {user?.isOwner && (
                  <DropdownMenuItem asChild>
                    <Link to={`/dashboard/owner`}>
                      <FiTrendingUp />
                      Tela do dono
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link to={`${baseUrl}/configuration?tab=account`}>
                    <FiUser />
                    Minha conta
                  </Link>
                </DropdownMenuItem>
                {canOfferAndroidApp() && (
                  <DropdownMenuItem asChild>
                    <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer">
                      <FaGooglePlay />
                      Baixar no Google Play
                    </a>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild onClick={() => logout()}>
                  <Link to={`/auth/logout`}>
                    <FiLogOut />
                    Sair
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
