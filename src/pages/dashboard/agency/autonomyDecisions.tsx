import { Badge } from "@/components/ui/badge";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { tenantAutonomyService } from "@/services/api/tenantAutonomyService";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import type { FC } from "react";

const DECISIONS_SHOWN = 8;

/**
 * Histórico do maestro: o que as regras de autonomia decidiram (seguiu sozinha ou ficou para você), com o motivo. Some para
 * quem não pode ver ou quando ainda não há decisões.
 */
export const AutonomyDecisions: FC = () => {
  const { client } = useClientContext();
  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["tenantAutonomy", client.id, "decisions"],
    queryFn: () => tenantAutonomyService.findDecisions(client.id),
    retry: false,
  });
  const decisions = (query.data ?? []).slice(0, DECISIONS_SHOWN);
  if (!decisions.length) return null;

  return (
    <section className="space-y-3" aria-labelledby="agency-decisions">
      <div>
        <h2 id="agency-decisions" className="text-lg font-semibold">
          Decisões da agência
        </h2>
        <p className="text-muted-foreground text-sm">O que seguiu sozinho e o que ficou para você, com o motivo.</p>
      </div>
      <ul className="divide-y rounded-lg border">
        {decisions.map((decision) => (
          <li key={decision.id} className="space-y-1 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={decision.alone ? "default" : "secondary"}>{decision.alone ? "Seguiu sozinha" : "Ficou para você"}</Badge>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{decision.title}</span>
              <span className="text-muted-foreground text-xs">{format(new Date(decision.createdAt), "dd/MM HH:mm")}</span>
            </div>
            {decision.reasons.length > 0 && (
              <ul className="text-muted-foreground list-disc pl-5 text-xs">
                {decision.reasons.slice(0, 3).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
