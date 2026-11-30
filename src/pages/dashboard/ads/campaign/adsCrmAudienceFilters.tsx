import { SegmentPicker } from "@/components/segment/segmentPicker";
import { emptySegmentRules, segmentOriginLabel } from "@/components/segment/segmentUtils";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { crmSelectClassName } from "@/pages/dashboard/crm/crmUtils";
import { memberService } from "@/services/api/memberService";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState, type FC, type ReactNode } from "react";
import {
  audienceFilterChips,
  audienceFilterRules,
  cleanAudienceFilters,
  daysLabel,
  REENGAGE_DEFAULT_DAYS,
} from "./adsCrmAudienceFiltersUtils";

const periodOptions = [7, 15, 30, 60, 90, 180, 365];
const reengageOptions = [15, 30, 60, 90, 180, 365];
const aiScoreOptions = [30, 50, 70, 85];
const origins = Object.keys(segmentOriginLabel) as SegmentOrigin[];

const selectClassName = cn(crmSelectClassName, "h-8 text-xs");

const toggle = <T,>(list: T[], item: T, checked: boolean) => (checked ? [...list, item] : list.filter((value) => value !== item));

const CheckList: FC<{ children: ReactNode }> = ({ children }) => <div className="grid gap-1 sm:grid-cols-2">{children}</div>;

const CheckItem: FC<{ checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }> = ({
  checked,
  onChange,
  children,
}) => (
  <label className="flex cursor-pointer items-center gap-2 text-sm">
    <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />
    <span className="truncate">{children}</span>
  </label>
);

type AudienceFiltersFieldsProps = {
  source: AdCrmAudienceSource;
  pipeline: Pipeline | null;
  value: AdCrmAudienceFilters;
  onChange: (value: AdCrmAudienceFilters) => void;
};

/** Etapas do funil e o painel "Mais filtros" do público do CRM. */
export const AudienceFiltersFields: FC<AudienceFiltersFieldsProps> = ({ source, pipeline, value, onChange }) => {
  const { client } = useClientContext();
  const [isOpen, setIsOpen] = useState(false);
  const rules = audienceFilterRules(source);
  const set = (changes: Partial<AdCrmAudienceFilters>) => onChange({ ...value, ...changes });

  const membersQuery = useQuery({
    queryKey: ["members", client.id, "active-list"],
    queryFn: () => memberService.findAll({ params: { clientId: client.id }, queries: { page: 1, take: 100, status: "ACTIVE" } }),
    enabled: isOpen,
  });
  const members = membersQuery.data?.items ?? [];

  // As etapas ficam fora do contador (sem funil elas somem): aparecem sempre que há funil
  const activeCount = audienceFilterChips(cleanAudienceFilters(value, source, null), source).length;
  const numberOrNull = (text: string) => (text.trim() === "" || Number.isNaN(Number(text)) ? null : Math.max(0, Number(text)));

  return (
    <>
      {pipeline && pipeline.stages.length > 0 && (
        <div className="grid gap-1 sm:col-span-2">
          <span className="text-xs font-medium">Etapas do funil (nenhuma marcada = todas)</span>
          <CheckList>
            {[...pipeline.stages]
              .sort((a, b) => a.order - b.order)
              .map((stage) => (
                <CheckItem
                  key={stage.id}
                  checked={value.stageIds.includes(stage.id)}
                  onChange={(checked) => set({ stageIds: toggle(value.stageIds, stage.id, checked) })}
                >
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: stage.color }} />
                  {stage.name}
                </CheckItem>
              ))}
          </CheckList>
        </div>
      )}

      <div className="sm:col-span-2">
        <button
          type="button"
          className="text-primary flex items-center gap-1.5 text-xs font-medium"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Mais filtros{activeCount > 0 && ` (${activeCount} ligado${activeCount > 1 ? "s" : ""})`}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-180")} />
        </button>
      </div>

      {isOpen && (
        <div className="bg-muted/40 grid gap-3 rounded-md p-3 sm:col-span-2 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="crm-audience-created" className="text-xs">
              {source === "REENGAGE" ? "Chegou pelos anúncios nos últimos" : "Negócio criado nos últimos"}
            </Label>
            <select
              id="crm-audience-created"
              className={selectClassName}
              value={value.createdWithinDays ?? (source === "REENGAGE" ? REENGAGE_DEFAULT_DAYS : "")}
              onChange={(event) => set({ createdWithinDays: event.target.value ? Number(event.target.value) : null })}
            >
              {source !== "REENGAGE" && <option value="">Qualquer data</option>}
              {(source === "REENGAGE" ? reengageOptions : periodOptions).map((days) => (
                <option key={days} value={days}>
                  {daysLabel(days)}
                  {source === "REENGAGE" && days === REENGAGE_DEFAULT_DAYS && " (padrão)"}
                </option>
              ))}
            </select>
          </div>

          {rules.closed && (
            <div className="grid gap-1">
              <Label htmlFor="crm-audience-closed" className="text-xs">
                {source === "WON" ? "Comprou nos últimos" : "Perdido nos últimos"}
              </Label>
              <select
                id="crm-audience-closed"
                className={selectClassName}
                value={value.closedWithinDays ?? ""}
                onChange={(event) => set({ closedWithinDays: event.target.value ? Number(event.target.value) : null })}
              >
                <option value="">Qualquer data</option>
                {periodOptions.map((days) => (
                  <option key={days} value={days}>
                    {daysLabel(days)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-1">
            <span className="text-xs font-medium">Valor do negócio (R$)</span>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Valor mínimo do negócio"
                type="number"
                min={0}
                inputMode="decimal"
                placeholder="Mínimo"
                className="h-8 text-xs"
                value={value.minValue ?? ""}
                onChange={(event) => set({ minValue: numberOrNull(event.target.value) })}
              />
              <span className="text-muted-foreground text-xs">a</span>
              <Input
                aria-label="Valor máximo do negócio"
                type="number"
                min={0}
                inputMode="decimal"
                placeholder="Máximo"
                className="h-8 text-xs"
                value={value.maxValue ?? ""}
                onChange={(event) => set({ maxValue: numberOrNull(event.target.value) })}
              />
            </div>
          </div>

          <div className="grid gap-1">
            <Label htmlFor="crm-audience-score" className="text-xs">
              Nota da IA no negócio
            </Label>
            <select
              id="crm-audience-score"
              className={selectClassName}
              value={value.minAiScore ?? ""}
              onChange={(event) => set({ minAiScore: event.target.value ? Number(event.target.value) : null })}
            >
              <option value="">Qualquer nota</option>
              {aiScoreOptions.map((score) => (
                <option key={score} value={score}>
                  {score} ou mais
                </option>
              ))}
            </select>
            <p className="text-muted-foreground text-xs">Negócio sem nota fica de fora quando há nota mínima.</p>
          </div>

          {rules.origins && (
            <div className="grid gap-1 sm:col-span-2">
              <span className="text-xs font-medium">De onde veio o negócio (nenhuma marcada = todas)</span>
              <CheckList>
                {origins.map((origin) => (
                  <CheckItem
                    key={origin}
                    checked={value.origins.includes(origin)}
                    onChange={(checked) => set({ origins: toggle(value.origins, origin, checked) })}
                  >
                    {segmentOriginLabel[origin]}
                  </CheckItem>
                ))}
              </CheckList>
            </div>
          )}

          <div className="grid gap-1 sm:col-span-2">
            <span className="text-xs font-medium">Responsável pelo negócio (nenhum marcado = todos)</span>
            {membersQuery.isLoading && <p className="text-muted-foreground text-xs">Carregando…</p>}
            <CheckList>
              {members.map((member) => (
                <CheckItem
                  key={member.id}
                  checked={value.ownerUserIds.includes(member.id)}
                  onChange={(checked) => set({ ownerUserIds: toggle(value.ownerUserIds, member.id, checked) })}
                >
                  {member.name ?? member.email}
                </CheckItem>
              ))}
            </CheckList>
          </div>

          {(rules.excludeBuyers || rules.excludeOptOuts) && (
            <div className="grid gap-1 sm:col-span-2">
              <span className="text-xs font-medium">Tirar do público</span>
              <CheckList>
                {rules.excludeBuyers && (
                  <CheckItem checked={value.excludeBuyers} onChange={(checked) => set({ excludeBuyers: checked })}>
                    Quem já comprou (tem negócio ganho)
                  </CheckItem>
                )}
                {rules.excludeOptOuts && (
                  <CheckItem checked={value.excludeOptOuts} onChange={(checked) => set({ excludeOptOuts: checked })}>
                    Quem pediu para não receber mensagens
                  </CheckItem>
                )}
              </CheckList>
            </div>
          )}

          <div className="grid gap-2 sm:col-span-2">
            <CheckItem
              checked={!!value.segment}
              onChange={(checked) => set({ segment: checked ? { segmentId: null, rules: emptySegmentRules() } : null })}
            >
              Filtrar também pelas regras do contato (etiquetas, campos, data de cadastro…)
            </CheckItem>
            {value.segment && (
              <div className="bg-background rounded-md border p-3">
                <SegmentPicker
                  value={{ segmentId: value.segment.segmentId, rules: value.segment.rules ?? emptySegmentRules() }}
                  onChange={(segment) => set({ segment })}
                  idPrefix="crm-audience-segment"
                />
                <p className="text-muted-foreground mt-2 text-xs">
                  Só entra quem também casar com essas regras. Com um segmento salvo, o público segue as mudanças dele a cada atualização.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
