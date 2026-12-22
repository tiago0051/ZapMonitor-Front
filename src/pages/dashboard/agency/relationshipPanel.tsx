import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { relationshipService } from "@/services/api/relationshipService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2, MessagesSquare, Users } from "lucide-react";
import type { FC } from "react";
import { toast } from "sonner";

const TEST_STATUS: Record<SalesScriptTestStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  RUNNING: { label: "Rodando", variant: "outline" },
  WON: { label: "Versão nova venceu", variant: "default" },
  LOST: { label: "Versão atual venceu", variant: "secondary" },
  INCONCLUSIVE: { label: "Sem conclusão", variant: "secondary" },
  CANCELLED: { label: "Cancelado", variant: "secondary" },
  ADOPTED: { label: "Adotado", variant: "default" },
  REVERTED: { label: "Desfeito sozinho", variant: "destructive" },
};

const pct = (part: number, total: number) => (total ? `${Math.round((part / total) * 100)}%` : "—");

const ValidatorNote: FC<{ status: string | null; reasons: string[] }> = ({ status, reasons }) => {
  if (!status || status === "PASSED") return null;
  return (
    <p className="text-xs text-amber-700 dark:text-amber-300">
      O validador {status === "UNSURE" ? "ficou em dúvida" : "apontou problemas"}: {reasons.slice(0, 2).join("; ") || "veja com cuidado"}
    </p>
  );
};

/**
 * Gestor de relacionamento (agência de IA, f5): o que as conversas ganhas têm de diferente das perdidas, a nota de cada
 * atendente comparada só com quem atende o mesmo tipo de lead, os testes de roteiro e as regras novas na sombra.
 */
export const RelationshipPanel: FC = () => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const canManage = can("agency.manage");
  const queryKey = ["relationship", client.id];
  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey,
    queryFn: () => relationshipService.findOverview(client.id),
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const learn = useMutation({
    mutationFn: () => relationshipService.learn(client.id),
    onError: requestErrorHandling,
    onSuccess: () => {
      toast.success("Conversas comparadas");
      refresh();
    },
  });
  const score = useMutation({
    mutationFn: () => relationshipService.scoreTeam(client.id),
    onError: requestErrorHandling,
    onSuccess: () => {
      toast.success("Equipe avaliada");
      refresh();
    },
  });
  const adopt = useMutation({
    mutationFn: (id: string) => relationshipService.adoptScriptTest(client.id, id),
    onError: requestErrorHandling,
    onSuccess: () => {
      toast.success("Versão nova adotada. Se o fechamento cair, ela volta sozinha.");
      refresh();
      queryClient.invalidateQueries({ queryKey: ["salesScripts", client.id] });
    },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => relationshipService.cancelScriptTest(client.id, id),
    onError: requestErrorHandling,
    onSuccess: refresh,
  });

  if (!query.data) return null;
  const { learning, attendants, tests, rules } = query.data;

  return (
    <section className="space-y-4" aria-labelledby="agency-relationship">
      <div>
        <h2 id="agency-relationship" className="text-lg font-semibold">
          Relacionamento
        </h2>
        <p className="text-muted-foreground text-sm">
          O que funciona nas conversas, como cada pessoa atende e o que está sendo testado no roteiro.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <article className="space-y-3 rounded-lg border p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-medium">
                <MessagesSquare className="h-4 w-4" /> Ganhas contra perdidas
              </h3>
              <p className="text-muted-foreground text-xs">
                {learning
                  ? `${learning.data.cohort} · ${learning.data.won} ganhas e ${learning.data.lost} perdidas · ${format(new Date(learning.createdAt), "dd/MM")}`
                  : "Compara conversas da mesma origem e oferta."}
              </p>
            </div>
            {canManage && (
              <Button size="sm" variant="outline" disabled={learn.isPending} onClick={() => learn.mutate()}>
                {learn.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {learning ? "Comparar de novo" : "Comparar"}
              </Button>
            )}
          </div>
          {learning && (
            <>
              {learning.data.patterns.length ? (
                <ul className="space-y-2 text-sm">
                  {learning.data.patterns.map((pattern) => (
                    <li key={pattern.pattern}>
                      <Badge variant={pattern.side === "WON" ? "default" : "secondary"} className="mr-2">
                        {pattern.side === "WON" ? "ganha" : "perde"}
                      </Badge>
                      {pattern.pattern}
                      <span className="text-muted-foreground block text-xs">{pattern.reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Nenhum padrão apareceu em conversas suficientes e bem mais de um lado do que do outro.
                </p>
              )}
              {[...learning.data.agentSuggestions, ...learning.data.scriptSuggestions].length > 0 && (
                <div className="text-sm">
                  <p className="font-medium">Sugestões</p>
                  <ul className="text-muted-foreground list-disc pl-5">
                    {[...learning.data.agentSuggestions, ...learning.data.scriptSuggestions].map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <ValidatorNote status={learning.validationStatus} reasons={learning.validationReasons} />
            </>
          )}
        </article>

        <article className="space-y-3 rounded-lg border p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-medium">
                <Users className="h-4 w-4" /> Atendentes
              </h3>
              <p className="text-muted-foreground text-xs">
                Fechamento comparado só com quem atende a mesma origem e oferta, e tempo da primeira resposta.
              </p>
            </div>
            {canManage && (
              <Button size="sm" variant="outline" disabled={score.isPending} onClick={() => score.mutate()}>
                {score.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Avaliar
              </Button>
            )}
          </div>
          {attendants.length ? (
            <ul className="divide-y text-sm">
              {attendants.map((item) => (
                <li key={item.id} className="space-y-1 py-2">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-medium">{item.data.name}</span>
                    <span className="tabular-nums">{item.data.score ?? "—"}</span>
                  </div>
                  <p className="text-muted-foreground text-xs">{item.data.reason}</p>
                  {item.data.review?.pontoMelhorar && <p className="text-xs">Melhorar: {item.data.review.pontoMelhorar}</p>}
                  <ValidatorNote status={item.validationStatus} reasons={item.validationReasons} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">Ainda sem avaliação.</p>
          )}
        </article>
      </div>

      {tests.length > 0 && (
        <article className="space-y-2 rounded-lg border p-4">
          <h3 className="font-medium">Testes de roteiro</h3>
          <p className="text-muted-foreground text-xs">
            Metade das conversas do agente segue a versão nova. Vence com 30 conversas qualificadas de cada lado; adotada, volta sozinha se
            o fechamento cair.
          </p>
          <ul className="divide-y text-sm">
            {tests.map((test) => {
              const control = test.verdict?.CONTROL;
              const variant = test.verdict?.VARIANT;
              return (
                <li key={test.id} className="flex flex-wrap items-center gap-2 py-2">
                  <Badge variant={TEST_STATUS[test.status].variant}>{TEST_STATUS[test.status].label}</Badge>
                  <span className="min-w-0 flex-1">
                    {test.reason ?? "Versão nova do roteiro"}
                    <span className="text-muted-foreground block text-xs">
                      Desde {format(new Date(test.startedAt), "dd/MM")}
                      {control && variant
                        ? ` · atual ${control.qualified} qualificadas, ${pct(control.won, control.qualified)} fecham · nova ${variant.qualified}, ${pct(variant.won, variant.qualified)}`
                        : ""}
                      {test.verdict?.reverted ? ` · ${test.verdict.reverted}` : test.verdict?.reason ? ` · ${test.verdict.reason}` : ""}
                    </span>
                  </span>
                  {canManage && test.status === "WON" && (
                    <Button size="sm" disabled={adopt.isPending} onClick={() => adopt.mutate(test.id)}>
                      Adotar
                    </Button>
                  )}
                  {canManage && (test.status === "RUNNING" || test.status === "WON") && (
                    <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(test.id)}>
                      Cancelar
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </article>
      )}

      <article className="space-y-2 rounded-lg border p-4">
        <h3 className="font-medium">Regras novas na sombra</h3>
        <p className="text-muted-foreground text-xs">
          Rodam ao lado das antigas e só passam a valer quando acertam mais nos casos em que as duas discordaram.
        </p>
        <ul className="divide-y text-sm">
          {rules.rules.map((rule) => (
            <li key={rule.rule} className="flex flex-wrap items-center gap-2 py-2">
              <span className="min-w-0 flex-1">{rule.label}</span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {rule.judged ? `nova acertou ${rule.newRight} de ${rule.judged}` : "sem divergência julgada"}
                {rule.missing > 0 && !rule.active ? ` · faltam ${rule.missing}` : ""}
              </span>
              <Badge variant={rule.active ? "default" : "outline"}>{rule.active ? "Valendo" : "Na sombra"}</Badge>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
};
