import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/confirm-dialog";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ExternalLink, GitCompare, Loader2, Scale, X } from "lucide-react";
import { useState, type FC } from "react";
import { useNavigate } from "react-router";
import { formatMoney } from "../adsUtils";

const TRIAL_STATUS: Record<AdStructureTrialStatus, { label: string; className: string }> = {
  PROPOSED: { label: "Rascunho criado: valide e publique", className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300" },
  RUNNING: { label: "Comparando", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  WON: { label: "A consolidada venceu", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  LOST: { label: "Testes e Escala venceram", className: "bg-muted text-muted-foreground" },
  INCONCLUSIVE: { label: "Sem conclusão", className: "bg-muted text-muted-foreground" },
  CANCELLED: { label: "Cancelada", className: "bg-muted text-muted-foreground" },
  ADOPTED: { label: "Consolidada adotada", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
};

const OUTCOME: Record<NonNullable<AdRuleShadow["outcome"]>, string> = {
  NEW_RIGHT: "A nova acertou",
  LEGACY_RIGHT: "A antiga acertou",
  UNKNOWN: "Sem como julgar",
};

const Side: FC<{ title: string; side: AdStructureTrialSide; currency: string }> = ({ title, side, currency }) => (
  <div className="rounded-md border p-2 text-sm">
    <p className="font-medium">{title}</p>
    <p className="text-muted-foreground text-xs">
      {formatMoney(side.spend, currency)} · {side.conversations} conversas · {side.qualified} qualificados · {side.sales} vendas
    </p>
    <p className="text-xs">Custo por qualificado: {side.qualified ? formatMoney(side.spend / side.qualified, currency) : "—"}</p>
  </div>
);

/**
 * Agência de IA (f4): as regras revistas dos anúncios rodam na sombra ao lado das antigas e só passam a valer quando acertam
 * mais; a estrutura consolidada é comparada com Testes e Escala antes de virar padrão.
 */
export const AdsAgencyRules: FC<{ account: AdAccount }> = ({ account }) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { confirm, confirmDialog } = useConfirm();
  const params = { clientId: client.id, accountId: account.id };
  const key = ["adAutonomy", "agencyRules", client.id, account.id];
  const [showRecent, setShowRecent] = useState(false);

  const query = useQuery({ queryKey: key, queryFn: () => adAutonomyService.findAgencyRules({ params }) });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: ["adAutonomy", "cycle", client.id, account.id] });
  };
  const openDraft = (draftId: string) => navigate(`/dashboard/client/${client.id}/ads?draft=${draftId}`);
  const propose = useMutation({
    mutationFn: () => adAutonomyService.proposeStructureTrial({ params }),
    onError: requestErrorHandling,
    onSuccess: (result) => {
      refresh();
      openDraft(result.draftId);
    },
  });
  const cancel = useMutation({
    mutationFn: () => adAutonomyService.cancelStructureTrial({ params }),
    onError: requestErrorHandling,
    onSuccess: refresh,
  });
  const adopt = useMutation({
    mutationFn: () => adAutonomyService.adoptStructureTrial({ params }),
    onError: requestErrorHandling,
    onSuccess: refresh,
  });

  const data = query.data;
  if (!data) return null;
  const trial = data.trial;
  const open = trial && ["PROPOSED", "RUNNING", "WON"].includes(trial.status);

  return (
    <div className="space-y-4">
      {confirmDialog}
      <div className="rounded-lg border p-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <Scale className="size-4" /> Regras revistas na sombra
        </h3>
        <p className="text-muted-foreground text-sm">
          Cada regra nova roda ao lado da antiga, que continua valendo. Quando as duas discordam, a IA anota e, dias depois, confere pelo
          que aconteceu quem acertou. A nova só passa a valer na conta depois de acertar na maioria (8 casos julgados e 60% de acerto).
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {data.rules.map((rule) => (
            <li key={rule.rule} className="rounded-md border p-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{rule.label}</p>
                <span
                  className={cn(
                    "rounded px-2 py-0.5 text-xs",
                    rule.active
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {rule.active ? "Nova vale" : "Antiga vale"}
                </span>
              </div>
              <p className="text-muted-foreground text-xs">
                {rule.judged ? `${rule.newRight} de ${rule.judged} divergências a favor da nova` : "Nenhuma divergência julgada ainda"}
                {!rule.active && rule.missing ? ` · faltam ${rule.missing} caso(s)` : ""}
              </p>
            </li>
          ))}
        </ul>
        {!!data.recent.length && (
          <div className="mt-3">
            <button type="button" className="text-sm font-medium" onClick={() => setShowRecent(!showRecent)}>
              {showRecent ? "▾" : "▸"} Divergências recentes ({data.recent.length})
            </button>
            {showRecent && (
              <ul className="mt-2 space-y-2">
                {data.recent.map((shadow) => (
                  <li key={shadow.id} className="rounded-md border p-2 text-sm">
                    <p className="font-medium">
                      {data.rules.find((rule) => rule.rule === shadow.rule)?.label} · {shadow.targetName}
                    </p>
                    <p className="text-xs">
                      <span className="text-muted-foreground">Antiga{shadow.applied === "LEGACY" ? " (valeu)" : ""}:</span>{" "}
                      {shadow.legacyDecision}
                    </p>
                    <p className="text-xs">
                      <span className="text-muted-foreground">Nova{shadow.applied === "NEW" ? " (valeu)" : ""}:</span> {shadow.newDecision}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {shadow.outcome
                        ? `${OUTCOME[shadow.outcome]}${shadow.outcomeReason ? `: ${shadow.outcomeReason}` : ""}`
                        : `Julga em ${format(new Date(shadow.judgeAfter), "dd/MM")}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-semibold">
              <GitCompare className="size-4" /> Estrutura consolidada
            </h3>
            <p className="text-muted-foreground text-sm">
              Uma campanha por objetivo e região, com a verba na campanha e os criativos no mesmo conjunto, para a Meta distribuir. Antes de
              virar padrão, roda ao lado de Testes e Escala com 30% da verba e é comparada pelo custo por lead qualificado (pelo menos 14
              dias e 15 qualificados de cada lado).
            </p>
          </div>
          {data.structureMode === "CONSOLIDATED" && (
            <span className={cn("rounded px-2 py-0.5 text-xs", TRIAL_STATUS.ADOPTED.className)}>Padrão da conta</span>
          )}
        </div>

        {trial && (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("rounded px-2 py-0.5 text-xs", TRIAL_STATUS[trial.status].className)}>
                {TRIAL_STATUS[trial.status].label}
              </span>
              <span className="text-muted-foreground text-xs">
                {formatMoney(trial.dailyBudget, account.currency)}/dia
                {trial.startedAt ? ` · desde ${format(new Date(trial.startedAt), "dd/MM")}` : ""}
              </span>
            </div>
            {trial.verdict && (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Side title="Consolidada" side={trial.verdict.consolidated} currency={account.currency} />
                  <Side title="Testes e Escala" side={trial.verdict.current} currency={account.currency} />
                </div>
                <p className="text-sm">{trial.verdict.reason}</p>
              </>
            )}
          </div>
        )}
        {data.blockReason && !open && data.structureMode !== "CONSOLIDATED" && (
          <p className="text-muted-foreground mt-3 text-sm">{data.blockReason}</p>
        )}

        {can("ads.approve") && (
          <div className="mt-3 flex flex-wrap gap-2">
            {!data.blockReason && (
              <Button variant="outline" disabled={propose.isPending} onClick={() => propose.mutate()}>
                {propose.isPending ? <Loader2 className="size-4 animate-spin" /> : <GitCompare className="size-4" />}
                Comparar com a consolidada
              </Button>
            )}
            {trial?.draftId && trial.status === "PROPOSED" && (
              <Button variant="outline" onClick={() => openDraft(trial.draftId!)}>
                <ExternalLink className="size-4" />
                Abrir o rascunho
              </Button>
            )}
            {trial?.status === "WON" && (
              <Button
                disabled={adopt.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: "Adotar a estrutura consolidada?",
                    description:
                      "Os conceitos novos do ciclo passam a entrar como anúncios no conjunto da consolidada, e a escala mexe na verba da campanha. Os testes que já rodam terminam como estão.",
                    confirmLabel: "Adotar",
                  });
                  if (ok) adopt.mutate();
                }}
              >
                {adopt.isPending && <Loader2 className="size-4 animate-spin" />}
                Adotar como padrão
              </Button>
            )}
            {open && (
              <Button variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
                <X className="size-4" />
                Cancelar a comparação
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
