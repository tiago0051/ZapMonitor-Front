import { ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { crmSelectClassName, stageOwnerDescription, stageOwnerLabel } from "@/pages/dashboard/crm/crmUtils";
import { aiAgentService } from "@/services/api/aiAgentService";
import { funnelMoldService } from "@/services/api/funnelMoldService";
import { serviceGroupService } from "@/services/api/serviceGroupService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Bot, Loader2, Plus, Sparkles, Wand2, X } from "lucide-react";
import { useState, type FC, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

type DialogMoldFunnelProps = {
  clientId: string;
  // Veio de uma estratégia: o funil vira o dela e o fluxo fica ligado ao passo "Montar a venda"
  strategyId?: string | null;
  offerIds?: string[];
  trigger?: ReactNode;
  onCreated?: (result: CreateMoldedFunnelResult) => void;
};

type Step = "briefing" | "preview" | "options" | "done";

const decisionTimeLabel: Record<FunnelDecisionTime, string> = {
  SAME_DAY: "No mesmo dia",
  DAYS: "Em poucos dias",
  WEEKS: "Em algumas semanas",
  MONTHS: "Em meses",
};

const attendanceLabel: Record<FunnelAttendance, string> = {
  BOTH: "A IA atende primeiro e passa para a equipe",
  AI: "A IA atende e a equipe só fecha",
  TEAM: "Só a equipe atende",
};

/**
 * Criar funil sob medida: escolhe o modelo de venda (ou deixa o indicado), responde o briefing e cria direto pelo modelo
 * ou deixa a IA adaptar; revisa a prévia e, se quiser, cria junto o fluxo de IA amarrado às etapas (em rascunho).
 */
export const DialogMoldFunnel: FC<DialogMoldFunnelProps> = ({ clientId, strategyId, offerIds, trigger, onCreated }) => {
  const { can } = useClientContext();
  const baseUrl = useBaseUrl();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<Step>("briefing");
  const [templateKey, setTemplateKey] = useState<string | null>(null);
  const [briefing, setBriefing] = useState<FunnelBriefing>({ attendance: "BOTH" });
  const [blueprint, setBlueprint] = useState<FunnelBlueprint | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const [newLostReason, setNewLostReason] = useState("");
  const [withFlow, setWithFlow] = useState(false);
  const [serviceGroupId, setServiceGroupId] = useState("");
  const [aiAgentId, setAiAgentId] = useState("");
  const [enableAutoTasks, setEnableAutoTasks] = useState(false);
  const [result, setResult] = useState<CreateMoldedFunnelResult | null>(null);

  const canFlows = can("flows.manage");
  const canAgents = can("aiAgents.manage");

  const optionsQuery = useQuery({
    queryKey: ["funnelMold", "options", clientId],
    queryFn: () => funnelMoldService.findOptions({ params: { clientId } }),
    enabled: isOpen,
  });
  const groupsQuery = useQuery({
    queryKey: ["serviceGroups", clientId],
    queryFn: () => serviceGroupService.findAll({ params: { clientId } }),
    enabled: isOpen && step === "options" && canFlows,
  });
  const agentsQuery = useQuery({
    queryKey: ["aiAgents", clientId],
    queryFn: () => aiAgentService.findAll({ params: { clientId } }),
    enabled: isOpen && step === "options" && canFlows,
  });

  const options = optionsQuery.data;
  const selectedKey = templateKey ?? options?.suggestedKey ?? null;

  const showPreview = (data: FunnelBlueprintResult) => {
    setBlueprint(data.blueprint);
    setIssues(data.issues);
    setStep("preview");
  };

  const fromTemplate = useMutation({
    mutationFn: () => funnelMoldService.previewTemplate({ params: { clientId, key: selectedKey! } }),
    onError: requestErrorHandling,
    onSuccess: showPreview,
  });
  const withAi = useMutation({
    mutationFn: () => funnelMoldService.moldWithAi({ params: { clientId }, body: { ...briefing, templateKey: selectedKey, offerIds } }),
    onError: requestErrorHandling,
    onSuccess: showPreview,
  });
  const validate = useMutation({
    mutationFn: (next: FunnelBlueprint) => funnelMoldService.validate({ params: { clientId }, body: { blueprint: next } }),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      setBlueprint(data.blueprint);
      setIssues(data.issues);
      if (!data.issues.length) setStep("options");
    },
  });
  const create = useMutation({
    mutationFn: () =>
      funnelMoldService.create({
        params: { clientId },
        body: {
          blueprint: blueprint!,
          enableAutoTasks,
          salesFlow: withFlow ? { serviceGroupId, aiAgentId: aiAgentId || null } : null,
          strategyId: strategyId ?? null,
        },
      }),
    onError: requestErrorHandling,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["crm"] });
      queryClient.invalidateQueries({ queryKey: ["flows", clientId] });
      queryClient.invalidateQueries({ queryKey: ["aiAgents", clientId] });
      if (strategyId) queryClient.invalidateQueries({ queryKey: ["marketingStrategy"] });
      setResult(data);
      setStep("done");
      toast.success(`Funil "${data.pipeline.name}" criado`);
      onCreated?.(data);
    },
  });

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setStep("briefing");
      setTemplateKey(null);
      setBriefing({ attendance: "BOTH" });
      setBlueprint(null);
      setIssues([]);
      setWithFlow(false);
      setServiceGroupId("");
      setAiAgentId("");
      setEnableAutoTasks(false);
      setResult(null);
    }
    setIsOpen(open);
  };

  const updateStage = (key: string, patch: Partial<FunnelBlueprintStage>) =>
    setBlueprint(
      (current) => current && { ...current, stages: current.stages.map((stage) => (stage.key === key ? { ...stage, ...patch } : stage)) },
    );
  const removeStage = (key: string) =>
    setBlueprint(
      (current) =>
        current && {
          ...current,
          stages: current.stages.filter((stage) => stage.key !== key),
        },
    );
  const updateRouting = (patch: Partial<FunnelBlueprint["aiRouting"]>) =>
    setBlueprint((current) => current && { ...current, aiRouting: { ...current.aiRouting, ...patch } });

  const openStages = blueprint?.stages.filter((stage) => stage.type === "OPEN") ?? [];
  const busy = fromTemplate.isPending || withAi.isPending || validate.isPending || create.isPending;
  const fieldName = (key: string) => blueprint?.fields.find((field) => field.key === key)?.name ?? key;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline">
            <Wand2 className="h-4 w-4" />
            Criar sob medida
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Funil sob medida</DialogTitle>
          <DialogDescription>
            {step === "briefing" &&
              "Escolha como a sua empresa vende. O funil já vem com as etapas, quem cuida de cada uma, prazos, campos e motivos de perda."}
            {step === "preview" && "Revise e ajuste antes de criar. Nada vai para o ar sozinho."}
            {step === "options" && "Últimos ajustes: o fluxo de IA e as tarefas automáticas nascem desligados até você revisar."}
            {step === "done" && "Pronto! Confira os próximos passos."}
          </DialogDescription>
        </DialogHeader>

        {step === "briefing" && (
          <div className="grid gap-4">
            {optionsQuery.isLoading && <LoadingState />}
            {optionsQuery.isError && <ErrorState message="Não foi possível carregar os modelos" onRetry={() => optionsQuery.refetch()} />}
            {options && (
              <>
                <div className="grid gap-2">
                  <Label>Como você vende?</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {options.templates.map((template) => (
                      <button
                        key={template.key}
                        type="button"
                        onClick={() => setTemplateKey(template.key)}
                        className={`rounded-lg border p-3 text-left transition-colors ${selectedKey === template.key ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
                        aria-pressed={selectedKey === template.key}
                      >
                        <span className="flex items-center gap-2 text-sm font-medium">
                          {template.name}
                          {template.key === options.suggestedKey && <Badge variant="secondary">Indicado</Badge>}
                        </span>
                        <span className="text-muted-foreground mt-1 block text-xs">{template.description}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {options.aiEnabled && (
                  <div className="grid gap-3 rounded-lg border p-3">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <Sparkles className="text-primary h-4 w-4" />
                      Para a IA adaptar ao seu negócio
                    </p>
                    <div className="grid gap-1.5">
                      <Label htmlFor="mold-product">O que você vende neste funil</Label>
                      <Input
                        id="mold-product"
                        maxLength={500}
                        value={briefing.product ?? ""}
                        placeholder="Ex.: crédito consignado para aposentados do INSS"
                        onChange={(event) => setBriefing({ ...briefing, product: event.target.value })}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="grid gap-1.5">
                        <Label htmlFor="mold-ticket">Ticket médio (R$)</Label>
                        <Input
                          id="mold-ticket"
                          type="number"
                          min={0}
                          value={briefing.averageTicket ?? ""}
                          onChange={(event) =>
                            setBriefing({
                              ...briefing,
                              averageTicket: Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber,
                            })
                          }
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="mold-decision">O cliente decide</Label>
                        <select
                          id="mold-decision"
                          className={crmSelectClassName}
                          value={briefing.decisionTime ?? ""}
                          onChange={(event) =>
                            setBriefing({ ...briefing, decisionTime: (event.target.value || null) as FunnelDecisionTime | null })
                          }
                        >
                          <option value="">Não sei</option>
                          {(Object.keys(decisionTimeLabel) as FunnelDecisionTime[]).map((value) => (
                            <option key={value} value={value}>
                              {decisionTimeLabel[value]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="mold-attendance">Quem atende</Label>
                        <select
                          id="mold-attendance"
                          className={crmSelectClassName}
                          value={briefing.attendance ?? "BOTH"}
                          onChange={(event) => setBriefing({ ...briefing, attendance: event.target.value as FunnelAttendance })}
                        >
                          {(Object.keys(attendanceLabel) as FunnelAttendance[]).map((value) => (
                            <option key={value} value={value}>
                              {attendanceLabel[value]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="mold-notes">Algo mais sobre como você vende (opcional)</Label>
                      <Input
                        id="mold-notes"
                        maxLength={1000}
                        value={briefing.notes ?? ""}
                        placeholder="Ex.: pedimos RG e extrato do INSS; a aprovação sai em até 5 dias"
                        onChange={(event) => setBriefing({ ...briefing, notes: event.target.value })}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {step === "preview" && blueprint && (
          <div className="grid gap-4">
            {issues.length > 0 && (
              <div className="border-destructive/40 bg-destructive/5 rounded-lg border p-3 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="text-destructive h-4 w-4" />
                  Ajuste antes de criar
                </p>
                <ul className="text-muted-foreground mt-1 list-disc pl-5 text-xs">
                  {issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-1.5">
              <Label htmlFor="mold-name">Nome do funil</Label>
              <Input
                id="mold-name"
                maxLength={80}
                value={blueprint.name}
                onChange={(event) => setBlueprint({ ...blueprint, name: event.target.value })}
              />
              {blueprint.summary && <p className="text-muted-foreground text-xs">{blueprint.summary}</p>}
            </div>

            <div className="grid gap-2">
              <Label>Etapas</Label>
              {blueprint.stages.map((stage) => (
                <div key={stage.key} className="bg-muted/30 grid gap-2 rounded-lg border p-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: stage.color }} />
                    <Input
                      aria-label="Nome da etapa"
                      maxLength={60}
                      value={stage.name}
                      onChange={(event) => updateStage(stage.key, { name: event.target.value })}
                      className="h-8"
                    />
                    {stage.type === "OPEN" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground h-8 w-8 shrink-0"
                        aria-label={`Remover a etapa ${stage.name}`}
                        disabled={openStages.length <= 3}
                        onClick={() => removeStage(stage.key)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    ) : (
                      <span className="text-muted-foreground w-16 shrink-0 text-xs">{stage.type === "WON" ? "Ganho" : "Perdido"}</span>
                    )}
                  </div>
                  {stage.type === "OPEN" && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-5 text-xs">
                      <label className="flex items-center gap-2" title={stageOwnerDescription[stage.owner]}>
                        <span className="text-muted-foreground">Quem cuida</span>
                        <select
                          aria-label={`Quem cuida da etapa ${stage.name}`}
                          className={`${crmSelectClassName} h-8 text-xs`}
                          value={stage.owner}
                          onChange={(event) => updateStage(stage.key, { owner: event.target.value as PipelineStageOwner })}
                        >
                          {(Object.keys(stageOwnerLabel) as PipelineStageOwner[]).map((owner) => (
                            <option key={owner} value={owner}>
                              {stageOwnerLabel[owner]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex items-center gap-2">
                        <span className="text-muted-foreground">Chance</span>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Chance de ganho na etapa ${stage.name}`}
                          value={stage.winProbability ?? ""}
                          onChange={(event) =>
                            updateStage(stage.key, {
                              winProbability: Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber,
                            })
                          }
                          className="h-8 w-16 text-xs"
                        />
                        <span className="text-muted-foreground">%</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <span className="text-muted-foreground">Esfria após</span>
                        <Input
                          type="number"
                          min={1}
                          max={365}
                          aria-label={`Dias para a etapa ${stage.name} esfriar`}
                          value={stage.staleAfterDays ?? ""}
                          onChange={(event) =>
                            updateStage(stage.key, {
                              staleAfterDays: Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber,
                            })
                          }
                          className="h-8 w-16 text-xs"
                        />
                        <span className="text-muted-foreground">dias</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2">
                        <Checkbox
                          checked={stage.countsAsMeeting}
                          onCheckedChange={(checked) => updateStage(stage.key, { countsAsMeeting: checked === true })}
                        />
                        <span className="text-muted-foreground">Conta como reunião</span>
                      </label>
                      {stage.requiredFieldKeys.length > 0 && (
                        <span className="text-muted-foreground">Exige: {stage.requiredFieldKeys.map(fieldName).join(", ")}</span>
                      )}
                      {stage.autoTasks.length > 0 && (
                        <span className="text-muted-foreground">Tarefas: {stage.autoTasks.map((task) => task.title).join("; ")}</span>
                      )}
                    </div>
                  )}
                  {stage.type === "OPEN" && stage.owner !== "TEAM" && (
                    <label className="flex items-center gap-2 pl-5 text-xs">
                      <Bot className="text-muted-foreground h-3.5 w-3.5 shrink-0" />
                      <Input
                        aria-label={`O que a IA faz na etapa ${stage.name}`}
                        maxLength={500}
                        value={stage.aiGoal ?? ""}
                        placeholder="O que a IA faz nesta etapa"
                        onChange={(event) => updateStage(stage.key, { aiGoal: event.target.value || null })}
                        className="h-8 text-xs"
                      />
                    </label>
                  )}
                </div>
              ))}
            </div>

            <div className="grid gap-3 rounded-lg border p-3">
              <p className="text-sm font-medium">Caminho da IA no funil</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ["entryStageKey", "O negócio nasce em", false],
                    ["qualifiedStageKey", "Qualificado vai para", false],
                    ["meetingStageKey", "Reunião marcada vai para", true],
                  ] as const
                ).map(([key, label, optional]) => (
                  <div key={key} className="grid gap-1.5">
                    <Label htmlFor={`mold-${key}`} className="text-xs">
                      {label}
                    </Label>
                    <select
                      id={`mold-${key}`}
                      className={crmSelectClassName}
                      value={blueprint.aiRouting[key] ?? ""}
                      onChange={(event) => updateRouting({ [key]: event.target.value || (optional ? null : "") })}
                    >
                      {optional && <option value="">Sem reunião</option>}
                      {openStages.map((stage) => (
                        <option key={stage.key} value={stage.key}>
                          {stage.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                Sem interesse vai sempre para Perdido. A IA só move negócios nas etapas da IA ou de ambos.
              </p>
            </div>

            {blueprint.fields.length > 0 && (
              <div className="grid gap-2">
                <Label>Campos do negócio</Label>
                <div className="flex flex-wrap gap-1.5">
                  {blueprint.fields.map((field) => (
                    <Badge key={field.key} variant="secondary" className="gap-1" title={field.aiInstruction ?? undefined}>
                      {field.name}
                      <button
                        type="button"
                        aria-label={`Remover o campo ${field.name}`}
                        onClick={() =>
                          setBlueprint({
                            ...blueprint,
                            fields: blueprint.fields.filter((item) => item.key !== field.key),
                            stages: blueprint.stages.map((stage) => ({
                              ...stage,
                              requiredFieldKeys: stage.requiredFieldKeys.filter((key) => key !== field.key),
                            })),
                          })
                        }
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <p className="text-muted-foreground text-xs">Campos com o mesmo nome de um que você já tem são aproveitados.</p>
              </div>
            )}

            <div className="grid gap-2">
              <Label>Motivos de perda</Label>
              <div className="flex flex-wrap gap-1.5">
                {blueprint.lostReasons.map((reason) => (
                  <Badge key={reason} variant="outline" className="gap-1">
                    {reason}
                    <button
                      type="button"
                      aria-label={`Remover o motivo ${reason}`}
                      onClick={() => setBlueprint({ ...blueprint, lostReasons: blueprint.lostReasons.filter((item) => item !== reason) })}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const reason = newLostReason.trim();
                  if (!reason || blueprint.lostReasons.includes(reason)) return;
                  setBlueprint({ ...blueprint, lostReasons: [...blueprint.lostReasons, reason] });
                  setNewLostReason("");
                }}
              >
                <Input
                  aria-label="Novo motivo de perda"
                  maxLength={100}
                  value={newLostReason}
                  placeholder="Novo motivo"
                  onChange={(event) => setNewLostReason(event.target.value)}
                  className="h-8"
                />
                <Button type="submit" variant="outline" size="sm" disabled={!newLostReason.trim() || blueprint.lostReasons.length >= 10}>
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}

        {step === "options" && blueprint && (
          <div className="grid gap-4">
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <Checkbox className="mt-0.5" checked={enableAutoTasks} onCheckedChange={(checked) => setEnableAutoTasks(checked === true)} />
              <span>
                Ligar já as tarefas automáticas das etapas
                <span className="text-muted-foreground block text-xs">Desligadas, você liga depois em cada etapa, na edição do funil.</span>
              </span>
            </label>

            {canFlows ? (
              <div className="grid gap-3 rounded-lg border p-3">
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <Checkbox className="mt-0.5" checked={withFlow} onCheckedChange={(checked) => setWithFlow(checked === true)} />
                  <span>
                    Criar o fluxo de atendimento com IA para este funil
                    <span className="text-muted-foreground block text-xs">
                      O negócio nasce na etapa de entrada, o agente conduz nas etapas dele e cada resultado leva o negócio à etapa certa. O
                      fluxo nasce desligado: você testa no simulador e publica.
                    </span>
                  </span>
                </label>
                {withFlow && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-1.5">
                      <Label htmlFor="mold-group">Grupo que recebe da IA</Label>
                      <select
                        id="mold-group"
                        className={crmSelectClassName}
                        value={serviceGroupId}
                        onChange={(event) => setServiceGroupId(event.target.value)}
                      >
                        <option value="">Escolha o grupo</option>
                        {(groupsQuery.data ?? []).map((group) => (
                          <option key={group.id} value={group.id}>
                            {group.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="mold-agent">Agente de IA</Label>
                      <select
                        id="mold-agent"
                        className={crmSelectClassName}
                        value={aiAgentId}
                        onChange={(event) => setAiAgentId(event.target.value)}
                      >
                        {canAgents && options?.aiEnabled ? (
                          <option value="">A IA cria um agente novo</option>
                        ) : (
                          <option value="">Escolha o agente</option>
                        )}
                        {(agentsQuery.data ?? []).map((agent) => (
                          <option key={agent.id} value={agent.id}>
                            {agent.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                Para criar o fluxo de IA junto, peça a quem tem permissão de gerenciar fluxos.
              </p>
            )}
          </div>
        )}

        {step === "done" && result && (
          <div className="grid gap-3 text-sm">
            <p>
              O funil <strong>{result.pipeline.name}</strong> foi criado com {result.pipeline.stages.length} etapas.
            </p>
            {result.salesFlow && (
              <div className="rounded-lg border p-3">
                <p>
                  Fluxo <strong>{result.salesFlow.name}</strong> criado em rascunho
                  {result.salesFlow.aiAgent.created
                    ? `, com o agente novo "${result.salesFlow.aiAgent.name}"`
                    : ` com o agente "${result.salesFlow.aiAgent.name}"`}
                  .
                </p>
                {result.salesFlow.issues.length > 0 && (
                  <ul className="text-muted-foreground mt-1 list-disc pl-5 text-xs">
                    {result.salesFlow.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                )}
                <Button
                  className="mt-2"
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`${baseUrl}/configuration/flow/${result.salesFlow!.id}`)}
                >
                  Abrir o fluxo para testar e publicar
                </Button>
              </div>
            )}
            {!enableAutoTasks && result.pipeline.stages.some((stage) => stage.autoTasks.length > 0) && (
              <p className="text-muted-foreground text-xs">As tarefas automáticas estão desligadas; ligue em cada etapa quando quiser.</p>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          {step === "briefing" && options && (
            <>
              <Button variant="outline" disabled={!selectedKey || busy} onClick={() => fromTemplate.mutate()}>
                {fromTemplate.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Usar o modelo como está
              </Button>
              {options.aiEnabled && (
                <Button disabled={!selectedKey || busy} onClick={() => withAi.mutate()}>
                  {withAi.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {withAi.isPending ? "A IA está montando..." : "Adaptar com IA"}
                </Button>
              )}
            </>
          )}
          {step === "preview" && (
            <>
              <Button variant="ghost" disabled={busy} onClick={() => setStep("briefing")}>
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
              <Button disabled={busy || !blueprint} onClick={() => validate.mutate(blueprint!)}>
                {validate.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Continuar
              </Button>
            </>
          )}
          {step === "options" && (
            <>
              <Button variant="ghost" disabled={busy} onClick={() => setStep("preview")}>
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
              <Button
                disabled={busy || (withFlow && (!serviceGroupId || (!aiAgentId && !(canAgents && options?.aiEnabled))))}
                onClick={() => create.mutate()}
              >
                {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Criar funil
              </Button>
            </>
          )}
          {step === "done" && <Button onClick={() => setIsOpen(false)}>Fechar</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
