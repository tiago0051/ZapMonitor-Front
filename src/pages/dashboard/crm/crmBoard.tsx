import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useUserContext } from "@/context/UserContext/userContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { cn } from "@/lib/utils";
import { crmService } from "@/services/api/crmService";
import { whatsappService } from "@/services/api/whatsappService";
import { useQuery } from "@tanstack/react-query";
import { endOfDay, startOfDay, subDays } from "date-fns";
import { ChevronDown, Columns3, List, SlidersHorizontal, Users, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { useLocalStorage } from "usehooks-ts";
import { DEAL_DRAG_TYPE, DealCard } from "./components/dealCard";
import { DealSheet } from "./components/dealSheet";
import { DealList } from "./components/dealList";
import { NewDealDialog } from "./components/newDealDialog";
import { useCrmRealtime } from "./useCrmRealtime";
import { crmSelectClassName, formatCurrency, staleDays, sumDealValues } from "./crmUtils";
import { useCrmOptions } from "./useCrmOptions";
import { useDealActions } from "./useDealActions";

// Data do campo (aaaa-mm-dd) no fuso do navegador, para o período cobrir o dia inteiro de quem filtra
const parseDateInput = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

// Filtros lembrados por cliente, como o funil e os grupos
type CrmBoardFilters = {
  ownerUserId: string;
  onlyMine: boolean;
  categoryId: string;
  startDate: string;
  endDate: string;
  // "" todas; NONE sem anúncio; AD_MESSAGE e LEAD_FORM pelo tipo; campaign:<id> uma campanha
  origin: string;
  // "" todos; id do motivo cadastrado; AGENT (agente de IA), FLOW (fluxo) ou OTHER (escrito à mão). Só traz perdidos
  lostReason: string;
};

// Janelas dos ganhos/perdidos no quadro; 0 = todos. Fechados antigos pesam e quase nunca são consultados
const closedWindows = [30, 90, 365, 0] as const;
const closedWindowLabel = (days: number) => (days === 365 ? "no último ano" : `nos últimos ${days} dias`);

// Ganhos e perdidos mostrados por etapa a cada "Carregar mais", e o máximo que o servidor entrega
const CLOSED_PAGE_SIZE = 30;
const MAX_CLOSED_TAKE = 990;

const emptyFilters: CrmBoardFilters = {
  ownerUserId: "",
  onlyMine: false,
  categoryId: "",
  startDate: "",
  endDate: "",
  origin: "",
  lostReason: "",
};

export const CrmBoard = () => {
  const { client, can } = useClientContext();
  const { user } = useUserContext();
  const baseUrl = useBaseUrl();
  const { canViewAll, activePipelines, visibleServiceGroups, members, isLoading } = useCrmOptions();
  const actions = useDealActions();

  const [storedPipelineId, setStoredPipelineId] = useLocalStorage<string | null>(`crm:pipeline:${client.id}`, null);
  // Vazio = todos os grupos que o usuário pode ver
  const [storedServiceGroupIds, setStoredServiceGroupIds] = useLocalStorage<string[]>(`crm:serviceGroups:${client.id}`, []);
  const [storedFilters, setStoredFilters] = useLocalStorage<CrmBoardFilters>(`crm:filters:${client.id}`, emptyFilters);
  const { ownerUserId, onlyMine, categoryId, startDate, endDate, origin, lostReason } = { ...emptyFilters, ...storedFilters };
  const setFilter = <K extends keyof CrmBoardFilters>(key: K, value: CrmBoardFilters[K]) =>
    setStoredFilters((current) => ({ ...emptyFilters, ...current, [key]: value }));
  const [selectedDealId, setOpenDealId] = useState<string | null>(null);
  // ?dealId= (lembrete de tarefa, link da agenda) abre a ficha do negócio direto
  const [searchParams, setSearchParams] = useSearchParams();
  const openDealId = selectedDealId ?? searchParams.get("dealId");
  const closeDeal = () => {
    setOpenDealId(null);
    if (searchParams.has("dealId"))
      setSearchParams(
        (current) => {
          current.delete("dealId");
          return current;
        },
        { replace: true },
      );
  };
  const [dropStageId, setDropStageId] = useState<string | null>(null);
  const [view, setView] = useLocalStorage<"board" | "list">(`crm:view:${client.id}`, "board");
  const [closedWindowIndex, setClosedWindowIndex] = useState(0);
  // Vale só para os filtros em que foi pedido: trocar de funil ou de filtro volta à primeira página
  const [closedPaging, setClosedPaging] = useState({ filterKey: "", take: CLOSED_PAGE_SIZE });
  useCrmRealtime();

  const pipeline = activePipelines.find((item) => item.id === storedPipelineId) ?? activePipelines[0];
  // Grupos lembrados que deixaram de existir ou de ser do usuário saem do filtro
  const selectedServiceGroupIds = storedServiceGroupIds.filter((id) => visibleServiceGroups.some((group) => group.id === id));
  const hasNoServiceGroup = !canViewAll && !isLoading && visibleServiceGroups.length === 0;

  const categoriesQuery = useQuery({
    queryKey: ["whatsappCategories", client.id, "crm"],
    queryFn: () =>
      whatsappService.findAllMessageCategoriesByClient({ params: { clientId: client.id }, queries: { page: 1, take: 100, text: "" } }),
  });

  // Com período de criação escolhido, os fechados seguem esse período
  const closedDays = startDate || endDate ? 0 : closedWindows[closedWindowIndex];
  const queries: Omit<FindDealBoardRequestQuery, "stageType" | "closedSince"> = {
    pipelineId: pipeline?.id ?? "",
    serviceGroupIds: selectedServiceGroupIds.length ? selectedServiceGroupIds.join(",") : undefined,
    ownerUserId: onlyMine ? user?.id : ownerUserId || undefined,
    categoryId: categoryId || undefined,
    startDate: startDate ? startOfDay(parseDateInput(startDate)).toISOString() : undefined,
    endDate: endDate ? endOfDay(parseDateInput(endDate)).toISOString() : undefined,
    lostReason: lostReason || undefined,
    ...(origin.startsWith("campaign:")
      ? { originMetaCampaignId: origin.substring("campaign:".length) }
      : origin && { originType: origin as DealOriginType | "NONE" }),
  };

  const lostReasonsQuery = useQuery({
    queryKey: ["crm", "lostReasons", client.id],
    queryFn: () => crmService.findAllLostReasons({ params: { clientId: client.id } }),
  });

  const originCampaignsQuery = useQuery({
    queryKey: ["crm", "originCampaigns", client.id, pipeline?.id],
    queryFn: () => crmService.findOriginCampaigns({ params: { clientId: client.id, pipelineId: pipeline!.id } }),
    enabled: !!pipeline && !hasNoServiceGroup,
  });

  // Em aberto vem tudo; ganhos e perdidos, que só crescem, vêm à parte e em páginas para não travar o quadro
  const openQueries: FindDealBoardRequestQuery = { ...queries, stageType: "OPEN" };
  const boardQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["crm", "deals", "board", client.id, openQueries],
    queryFn: () => crmService.findBoard({ params: { clientId: client.id }, queries: openQueries }),
    enabled: !!pipeline && !hasNoServiceGroup,
  });

  const closedQueries = {
    ...queries,
    // Início do dia, para a chave da consulta não mudar a cada render
    closedSince: closedDays ? startOfDay(subDays(new Date(), closedDays)).toISOString() : undefined,
  };
  const closedFilterKey = JSON.stringify([client.id, closedQueries]);
  const closedTake = closedPaging.filterKey === closedFilterKey ? closedPaging.take : CLOSED_PAGE_SIZE;
  const closedQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["crm", "deals", "closed", client.id, closedFilterKey, closedTake],
    queryFn: () => crmService.findClosedDeals({ params: { clientId: client.id }, queries: { ...closedQueries, take: closedTake } }),
    enabled: !!pipeline && !hasNoServiceGroup,
    // Ao carregar mais, os já carregados continuam na tela; com outro filtro, não
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[4] === closedFilterKey ? previous : undefined),
  });

  const openDeals = boardQuery.data ?? [];
  const closedPages = closedQuery.data ?? [];
  const findDeal = (dealId: string) => openDeals.find((deal) => deal.id === dealId);

  const toggleServiceGroup = (serviceGroupId: string, checked: boolean) =>
    setStoredServiceGroupIds(
      checked ? [...selectedServiceGroupIds, serviceGroupId] : selectedServiceGroupIds.filter((id) => id !== serviceGroupId),
    );

  const handleDrop = (event: DragEvent<HTMLDivElement>, stage: PipelineStage) => {
    event.preventDefault();
    setDropStageId(null);

    const deal = findDeal(event.dataTransfer.getData(DEAL_DRAG_TYPE));
    if (deal?.status === "OPEN") actions.requestMove(deal, stage);
  };

  if (isLoading) return <LoadingState className="h-full" />;

  if (activePipelines.length === 0)
    return (
      <EmptyState
        className="h-full"
        icon={Columns3}
        title="Nenhum funil ativo"
        description={
          can("crm.manage") ? "Crie um funil para começar a acompanhar os negócios." : "Peça a um administrador para criar um funil."
        }
        action={
          can("crm.manage") && (
            <Button asChild>
              <Link to={`${baseUrl}/configuration?tab=pipeline`}>Criar funil</Link>
            </Button>
          )
        }
      />
    );

  if (hasNoServiceGroup)
    return (
      <EmptyState
        className="h-full"
        icon={Users}
        title="Você não participa de nenhum grupo de atendimento"
        description="Os negócios aparecem para os membros do grupo de cada um. Peça para ser incluído em um grupo."
      />
    );

  const serviceGroupLabel =
    selectedServiceGroupIds.length === 0
      ? canViewAll
        ? "Todos os negócios"
        : "Todos os meus grupos"
      : selectedServiceGroupIds.length === 1
        ? visibleServiceGroups.find((group) => group.id === selectedServiceGroupIds[0])?.name
        : `${selectedServiceGroupIds.length} grupos`;

  // Filtros guardados em "Mais filtros", contados no botão
  const extraFilterCount = [categoryId, origin, lostReason, startDate || endDate].filter(Boolean).length;
  const clearExtraFilters = () =>
    setStoredFilters((current) => ({
      ...emptyFilters,
      ...current,
      categoryId: "",
      origin: "",
      lostReason: "",
      startDate: "",
      endDate: "",
    }));
  // Tudo que não é funil nem visualização, contado no botão "Filtros" do celular
  const activeFilterCount = (selectedServiceGroupIds.length > 0 ? 1 : 0) + (onlyMine || ownerUserId ? 1 : 0) + extraFilterCount;
  const clearAllFilters = () => {
    setStoredFilters(emptyFilters);
    setStoredServiceGroupIds([]);
  };

  const showOlderClosed = () => setClosedWindowIndex((current) => Math.min(current + 1, closedWindows.length - 1));
  const closedNotice = (className?: string) =>
    closedDays > 0 && (
      <p className={cn("text-muted-foreground text-xs", className)}>
        Ganhos e perdidos fechados {closedWindowLabel(closedDays)}.{" "}
        <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={showOlderClosed}>
          Ver mais antigos
        </Button>
      </p>
    );

  const loadMoreClosed = () => setClosedPaging({ filterKey: closedFilterKey, take: closedTake + CLOSED_PAGE_SIZE });

  /** Rodapé dos fechados: erro, quantos faltam carregar ou, com todos na tela, o aviso do período. */
  const closedFooter = (pages: DealStagePage[], className?: string) => {
    if (closedQuery.isError)
      return (
        <p className={cn("text-muted-foreground text-xs", className)}>
          Não foi possível carregar ganhos e perdidos.{" "}
          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => closedQuery.refetch()}>
            Tentar de novo
          </Button>
        </p>
      );

    const shown = pages.reduce((sum, page) => sum + page.deals.length, 0);
    const total = pages.reduce((sum, page) => sum + page.total, 0);
    if (shown >= total) return closedNotice(className);

    return (
      <div className={cn("text-muted-foreground space-y-1 text-xs", className)}>
        <p>
          {view === "list" ? "Ganhos e perdidos: os" : "Os"} {shown} mais recentes de {total}
          {closedDays > 0 && `, fechados ${closedWindowLabel(closedDays)}`}.
        </p>
        {closedTake < MAX_CLOSED_TAKE ? (
          <Button variant="outline" size="sm" onClick={loadMoreClosed} disabled={closedQuery.isFetching}>
            {closedQuery.isPlaceholderData ? "Carregando…" : "Carregar mais"}
          </Button>
        ) : (
          <p>Use os filtros para encontrar os demais.</p>
        )}
      </div>
    );
  };

  const serviceGroupOptions = (
    <>
      {visibleServiceGroups.length === 0 && <p className="text-muted-foreground text-sm">Nenhum grupo cadastrado.</p>}
      {visibleServiceGroups.map((group) => (
        <label key={group.id} className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={selectedServiceGroupIds.includes(group.id)}
            onCheckedChange={(checked) => toggleServiceGroup(group.id, checked === true)}
          />
          <span className="truncate">{group.name}</span>
        </label>
      ))}
      {selectedServiceGroupIds.length > 0 && (
        <Button variant="link" size="sm" className="h-auto justify-self-start px-0" onClick={() => setStoredServiceGroupIds([])}>
          Limpar seleção
        </Button>
      )}
      <p className="text-muted-foreground text-xs">
        {canViewAll
          ? "Sem seleção, aparecem todos os negócios, inclusive os sem grupo."
          : "Sem seleção, aparecem os negócios de todos os seus grupos."}
      </p>
    </>
  );

  const ownerSelect = (className: string) => (
    <select
      aria-label="Responsável"
      title="Responsável"
      value={onlyMine ? "" : ownerUserId}
      disabled={onlyMine}
      onChange={(event) => setFilter("ownerUserId", event.target.value)}
      className={cn(crmSelectClassName, className)}
    >
      <option value="">Todos os responsáveis</option>
      {members.map((member) => (
        <option key={member.id} value={member.id}>
          {member.name ?? member.email}
        </option>
      ))}
    </select>
  );

  const onlyMineCheckbox = (
    <label className="flex h-9 cursor-pointer items-center gap-2 px-1 text-sm whitespace-nowrap">
      <Checkbox checked={onlyMine} onCheckedChange={(checked) => setFilter("onlyMine", checked === true)} />
      Só os meus
    </label>
  );

  const extraFilterFields = (
    <>
      <div className="grid gap-1">
        <Label htmlFor="crm-category" className="text-xs">
          Categoria
        </Label>
        <select
          id="crm-category"
          value={categoryId}
          onChange={(event) => setFilter("categoryId", event.target.value)}
          className={crmSelectClassName}
        >
          <option value="">Todas</option>
          {categoriesQuery.data?.items.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-1">
        <Label htmlFor="crm-origin" className="text-xs">
          Origem
        </Label>
        <select id="crm-origin" value={origin} onChange={(event) => setFilter("origin", event.target.value)} className={crmSelectClassName}>
          <option value="">Todas</option>
          <option value="AD_MESSAGE">Anúncio no WhatsApp</option>
          <option value="LEAD_FORM">Formulário de cadastro</option>
          <option value="BROADCAST">Disparo de WhatsApp</option>
          <option value="EMAIL_CAMPAIGN">Campanha de e-mail</option>
          <option value="NONE">Sem origem registrada</option>
          {!!originCampaignsQuery.data?.length && (
            <optgroup label="Campanha">
              {originCampaignsQuery.data.map((campaign) => (
                <option key={campaign.metaCampaignId} value={`campaign:${campaign.metaCampaignId}`}>
                  {campaign.name ?? `Campanha ${campaign.metaCampaignId}`}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>

      <div className="grid gap-1">
        <Label htmlFor="crm-lost-reason" className="text-xs">
          Motivo da perda
        </Label>
        <select
          id="crm-lost-reason"
          value={lostReason}
          onChange={(event) => setFilter("lostReason", event.target.value)}
          className={crmSelectClassName}
        >
          <option value="">Todos os negócios</option>
          <option value="AGENT">Encerrado pela IA</option>
          <option value="FLOW">Encerrado pelo fluxo</option>
          {!!lostReasonsQuery.data?.length && (
            <optgroup label="Motivos cadastrados">
              {lostReasonsQuery.data.map((reason) => (
                <option key={reason.id} value={reason.id}>
                  {reason.active ? reason.name : `${reason.name} (inativo)`}
                </option>
              ))}
            </optgroup>
          )}
          <option value="OTHER">Outro motivo (escrito à mão)</option>
        </select>
        {lostReason && <p className="text-muted-foreground text-xs">Mostra só os negócios perdidos por este motivo.</p>}
      </div>

      <div className="grid gap-1">
        <span className="text-xs font-medium">Criados entre</span>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="date"
            aria-label="Criados a partir de"
            value={startDate}
            onChange={(event) => setFilter("startDate", event.target.value)}
          />
          <Input type="date" aria-label="Criados até" value={endDate} onChange={(event) => setFilter("endDate", event.target.value)} />
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <select
          aria-label="Funil"
          title="Funil"
          value={pipeline?.id}
          onChange={(event) => setStoredPipelineId(event.target.value)}
          className={cn(crmSelectClassName, "w-full font-medium sm:w-44")}
        >
          {activePipelines.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        {/* Celular: os filtros ficam numa gaveta para o funil e a visualização caberem na barra */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="font-normal sm:hidden">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[11px] font-semibold tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto">
            <SheetHeader className="pr-10">
              <SheetTitle>Filtros</SheetTitle>
              <SheetDescription>Ficam guardados neste aparelho para a próxima vez.</SheetDescription>
            </SheetHeader>
            <div className="grid gap-5 px-4">
              <fieldset className="grid gap-2">
                <legend className="mb-2 text-xs font-medium">Grupos de atendimento</legend>
                {serviceGroupOptions}
              </fieldset>
              <div className="grid gap-1">
                <span className="text-xs font-medium">Responsável</span>
                {ownerSelect("w-full")}
                {onlyMineCheckbox}
              </div>
              {extraFilterFields}
            </div>
            <SheetFooter>
              {activeFilterCount > 0 && (
                <Button variant="outline" onClick={clearAllFilters}>
                  Limpar filtros
                </Button>
              )}
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <div className="hidden sm:contents">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-44 justify-between font-normal" aria-label="Grupos de atendimento">
                <span className="flex min-w-0 items-center gap-1.5">
                  <Users className="text-muted-foreground h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{serviceGroupLabel}</span>
                </span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="grid w-64 gap-2">
              {serviceGroupOptions}
            </PopoverContent>
          </Popover>

          {ownerSelect("w-44")}

          {onlyMineCheckbox}

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="font-normal">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Mais filtros
                {extraFilterCount > 0 && (
                  <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[11px] font-semibold tabular-nums">
                    {extraFilterCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 space-y-3">
              {extraFilterFields}

              {extraFilterCount > 0 && (
                <Button variant="link" size="sm" className="h-auto px-0" onClick={clearExtraFilters}>
                  Limpar estes filtros
                </Button>
              )}
            </PopoverContent>
          </Popover>

          {activeFilterCount > 0 && (
            <Button variant="ghost" className="text-muted-foreground font-normal" onClick={clearAllFilters}>
              <X className="h-3.5 w-3.5" />
              Limpar filtros
            </Button>
          )}
        </div>

        {/* Busca a ficha (crm + contatos); quem não vê contatos cria o negócio pelo atendimento */}
        {pipeline && can("contacts.view") && !hasNoServiceGroup && (
          <NewDealDialog defaultPipelineId={pipeline.id} onCreated={(deal) => setOpenDealId(deal.id)} />
        )}

        <div className="ml-auto flex rounded-md border p-0.5" role="group" aria-label="Visualização">
          {(["board", "list"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn(
                "flex items-center gap-1.5 rounded px-2.5 py-1 text-sm",
                view === option ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option === "board" ? <Columns3 className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
              {option === "board" ? "Quadro" : "Lista"}
            </button>
          ))}
        </div>
      </div>

      {boardQuery.isError ? (
        <ErrorState
          message="Não foi possível carregar os negócios."
          onRetry={() => boardQuery.refetch()}
          isRetrying={boardQuery.isFetching}
        />
      ) : view === "list" && pipeline ? (
        boardQuery.isLoading || closedQuery.isLoading ? (
          <LoadingState />
        ) : (
          <DealList
            deals={[...openDeals, ...closedPages.flatMap((page) => page.deals)]}
            pipeline={pipeline}
            onOpen={(deal) => setOpenDealId(deal.id)}
            footer={closedFooter(closedPages, "mt-3 text-center")}
          />
        )
      ) : (
        <div className="flex flex-1 gap-3 overflow-x-auto p-4">
          {pipeline?.stages.map((stage) => {
            const isClosedStage = stage.type !== "OPEN";
            const closedPage = isClosedStage ? closedPages.find((page) => page.stageId === stage.id) : undefined;
            const stageDeals = isClosedStage ? (closedPage?.deals ?? []) : openDeals.filter((deal) => deal.stageId === stage.id);
            const total = closedPage?.totalValue ?? sumDealValues(stageDeals);
            const isStageLoading = isClosedStage ? closedQuery.isLoading : boardQuery.isLoading;
            const staleCount = stageDeals.filter((deal) => staleDays(deal, stage) !== null).length;

            return (
              <div
                key={stage.id}
                onDragOver={(event) => {
                  if (!event.dataTransfer.types.includes(DEAL_DRAG_TYPE)) return;
                  event.preventDefault();
                  setDropStageId(stage.id);
                }}
                onDragLeave={() => setDropStageId((current) => (current === stage.id ? null : current))}
                onDrop={(event) => handleDrop(event, stage)}
                className={cn(
                  "bg-muted/40 flex w-72 shrink-0 flex-col rounded-xl border transition-colors",
                  dropStageId === stage.id && "border-primary bg-primary/5",
                )}
              >
                <div
                  className="border-b px-3 py-2.5"
                  style={{ borderTopColor: stage.color, borderTopWidth: 3, borderTopLeftRadius: 12, borderTopRightRadius: 12 }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold">{stage.name}</p>
                    <span className="text-muted-foreground bg-background rounded-full px-2 text-xs">
                      {closedPage?.total ?? stageDeals.length}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {formatCurrency(total)}
                    {staleCount > 0 && <span className="text-sky-700 dark:text-sky-300"> · {staleCount} esfriando</span>}
                  </p>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto p-2">
                  {isStageLoading && <LoadingState className="py-4" />}
                  {stageDeals.map((deal) => (
                    <DealCard
                      key={deal.id}
                      deal={deal}
                      stage={stage}
                      draggable={deal.status === "OPEN"}
                      onOpen={(item) => setOpenDealId(item.id)}
                      stages={pipeline.stages}
                      onMove={(target) => actions.requestMove(deal, target)}
                    />
                  ))}
                  {isClosedStage && !isStageLoading && closedFooter(closedPage ? [closedPage] : [], "px-1 py-2 text-center")}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DealSheet dealId={openDealId} onClose={closeDeal} />
      {actions.dialogs}
    </div>
  );
};
