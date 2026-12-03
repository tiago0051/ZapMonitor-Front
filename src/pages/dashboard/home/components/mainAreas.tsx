import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { ArrowRight, Columns3, Megaphone, Plus, Settings2 } from "lucide-react";
import type { ComponentType, FC } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { FiInstagram } from "react-icons/fi";
import { Link } from "react-router";

type AreaId = keyof HomeAreaSetup;

type AreaState = { kind: "ready" } | { kind: "setup" };

type Area = {
  id: AreaId;
  title: string;
  icon: ComponentType<{ className?: string }>;
  // Cor do ícone: o atendimento é o principal e ganha o verde do WhatsApp
  iconClassName: string;
  url: string;
  action: string;
  setupTitle: string;
  setupText: string;
  setupAction: string;
  setupUrl: string;
};

const areas: Area[] = [
  {
    id: "whatsapp",
    title: "Atendimento",
    icon: FaWhatsapp,
    iconClassName: "bg-green-600 text-white",
    url: "whatsapp",
    action: "Abrir atendimento",
    setupTitle: "Atendimento no WhatsApp",
    setupText: "Conecte o número da empresa para a equipe atender pelo sistema.",
    setupAction: "Conectar WhatsApp",
    setupUrl: "configuration?tab=numbers",
  },
  {
    id: "posts",
    title: "Postagens",
    icon: FiInstagram,
    iconClassName: "bg-pink-600 text-white",
    url: "posts",
    action: "Ver postagens",
    setupTitle: "Postagens",
    setupText: "Ligue a página do Facebook e o Instagram para criar e agendar posts com IA.",
    setupAction: "Conectar Facebook e Instagram",
    setupUrl: "configuration?tab=brandIdentity",
  },
  {
    id: "crm",
    title: "CRM",
    icon: Columns3,
    iconClassName: "bg-blue-600 text-white",
    url: "crm",
    action: "Abrir funil",
    setupTitle: "CRM",
    setupText: "Crie o funil com as etapas da venda para acompanhar cada negócio.",
    setupAction: "Criar funil",
    setupUrl: "configuration?tab=pipeline",
  },
  {
    id: "ads",
    title: "Tráfego pago",
    icon: Megaphone,
    iconClassName: "bg-amber-500 text-white",
    url: "ads",
    action: "Ver anúncios",
    setupTitle: "Tráfego pago",
    setupText: "Conecte a conta de anúncios para ver resultados e ajustar campanhas com IA.",
    setupAction: "Conectar conta de anúncio",
    setupUrl: "configuration?tab=metaAds",
  },
];

/** Quem vê cada área (plano + permissão) e quem pode configurá-la quando ainda não está pronta. */
const useAreaState = (setup: HomeAreaSetup | undefined) => {
  const { can, access } = useClientContext();

  const allowed: Record<AreaId, boolean> = {
    whatsapp: can("whatsapp.chat"),
    posts: access.organicEnabled && can("posts.view"),
    crm: access.crmEnabled && can("crm.view"),
    ads: access.adsEnabled && can("ads.view"),
  };
  const canConfigure: Record<AreaId, boolean> = {
    whatsapp: can("channels.manage"),
    posts: can("brand.manage"),
    crm: can("crm.manage"),
    ads: can("ads.manage"),
  };

  return (id: AreaId): AreaState | null => {
    if (!allowed[id] || !setup) return null;
    if (setup[id]) return { kind: "ready" };
    // Sem configurar: só quem pode configurar vê o atalho; para os outros a área não existe ainda
    return canConfigure[id] ? { kind: "setup" } : null;
  };
};

const plural = (count: number, one: string, many: string) => `${formatNumber(count)} ${count === 1 ? one : many}`;

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: value >= 1000 ? 0 : 2 });

/** A linha de status de cada área: só o que pede ação ou ajuda a decidir para onde ir. */
const areaStatus = (id: AreaId, metrics: HomeMetrics | undefined, badges: MenuBadges | null): { text: string; alert: boolean } => {
  switch (id) {
    case "whatsapp": {
      const queue = metrics?.queueWaiting ?? 0;
      const mine = metrics?.myConversations ?? 0;
      if (queue > 0) return { text: `${plural(queue, "esperando", "esperando")} na fila · ${formatNumber(mine)} com você`, alert: true };
      if (mine > 0) return { text: `${plural(mine, "conversa", "conversas")} com você`, alert: false };
      return { text: "Ninguém esperando na fila", alert: false };
    }
    case "posts": {
      const pending = badges?.postsApprovals ?? 0;
      if (pending > 0) return { text: `${plural(pending, "postagem esperando", "postagens esperando")} aprovação`, alert: true };
      return { text: "Crie com IA, revise e agende", alert: false };
    }
    case "crm": {
      const tasks = badges?.crmTasksDue ?? 0;
      if (tasks > 0) return { text: `${plural(tasks, "tarefa", "tarefas")} para hoje`, alert: true };
      const deals = metrics?.openDeals;
      if (deals && deals.count > 0)
        return {
          text: `${plural(deals.count, "negócio", "negócios")} em aberto${deals.value > 0 ? ` · ${formatCurrency(deals.value)}` : ""}`,
          alert: false,
        };
      return { text: "Funil de vendas e negócios", alert: false };
    }
    case "ads": {
      const pending = badges?.adsApprovals ?? 0;
      if (pending > 0) return { text: `${plural(pending, "mudança", "mudanças")} para aprovar`, alert: true };
      return { text: "Resultados e ajustes com IA", alert: false };
    }
  }
};

type MainAreasProps = {
  setup: HomeAreaSetup | undefined;
  metrics: HomeMetrics | undefined;
  badges: MenuBadges | null;
  isLoading: boolean;
};

/** As quatro áreas principais: atendimento, postagens, CRM e tráfego pago, conforme plano, permissão e configuração. */
export const MainAreas: FC<MainAreasProps> = ({ setup, metrics, badges, isLoading }) => {
  const baseUrl = useBaseUrl();
  const { can } = useClientContext();
  const stateOf = useAreaState(setup);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-44 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const visible = areas.map((area) => ({ area, state: stateOf(area.id) })).filter((item) => item.state !== null);

  if (visible.length === 0) {
    return (
      <p className="text-muted-foreground bg-card rounded-xl border p-6 text-sm">
        Use o menu ao lado para abrir o que você tem acesso. Se faltar algo, fale com o administrador da empresa.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {visible.map(({ area, state }) => {
        if (state?.kind === "setup") {
          return (
            <section
              key={area.id}
              aria-labelledby={`area-${area.id}`}
              className="flex flex-col gap-3 rounded-xl border border-dashed p-5"
            >
              <span className="bg-muted text-muted-foreground flex h-11 w-11 items-center justify-center rounded-lg">
                <area.icon className="h-5 w-5" />
              </span>
              <div className="flex-1 space-y-1">
                <h2 id={`area-${area.id}`} className="font-semibold">
                  {area.setupTitle}
                </h2>
                <p className="text-muted-foreground text-sm">{area.setupText}</p>
              </div>
              <Button asChild variant="outline" className="justify-between">
                <Link to={`${baseUrl}/${area.setupUrl}`}>
                  <span className="flex items-center gap-2">
                    <Settings2 className="h-4 w-4" aria-hidden />
                    {area.setupAction}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </section>
          );
        }

        const status = areaStatus(area.id, metrics, badges);
        const canCreatePost = area.id === "posts" && can("posts.manage");
        return (
          <section
            key={area.id}
            aria-labelledby={`area-${area.id}`}
            className="bg-card relative flex flex-col gap-3 rounded-xl border p-5 shadow-xs transition-shadow focus-within:shadow-md hover:shadow-md"
          >
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-lg", area.iconClassName)}>
              <area.icon className="h-5 w-5" />
            </span>
            <div className="flex-1 space-y-1">
              <h2 id={`area-${area.id}`} className="text-lg font-semibold">
                {/* O cartão inteiro leva para a área; o botão de novo post fica por cima */}
                <Link to={`${baseUrl}/${area.url}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
                  {area.title}
                </Link>
              </h2>
              <p className={cn("flex items-center gap-2 text-sm", status.alert ? "font-medium" : "text-muted-foreground")}>
                {status.alert && <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" aria-hidden />}
                {status.text}
              </p>
            </div>
            {canCreatePost ? (
              <div className="relative z-10 flex gap-2">
                <Button asChild className="flex-1">
                  <Link to={`${baseUrl}/posts?new=1`}>
                    <Plus className="h-4 w-4" aria-hidden />
                    Novo post
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={`${baseUrl}/${area.url}`}>Ver todos</Link>
                </Button>
              </div>
            ) : (
              <span className="text-primary flex items-center gap-1 text-sm font-medium" aria-hidden>
                {area.action}
                <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </section>
        );
      })}
    </div>
  );
};
