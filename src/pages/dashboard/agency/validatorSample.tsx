import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { agencyService } from "@/services/api/agencyService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { FC } from "react";

const STATUS_LABEL: Record<ValidatorSampleItem["status"], string> = {
  PASSED: "O validador aprovou",
  FAILED: "O validador barrou",
  UNSURE: "O validador ficou em dúvida",
};

/**
 * Amostra da semana: algumas entregas que os validadores da agência aprovaram ou barraram, para a pessoa dizer se estavam
 * boas. A resposta mede se o validador acerta e decide quando ele pode valer no autônomo.
 */
export const ValidatorSample: FC = () => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const queryKey = ["agency", client.id, "validatorSample"];
  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey,
    queryFn: () => agencyService.findValidatorSample(client.id),
    retry: false,
  });
  const review = useMutation({
    mutationFn: ({ id, good }: { id: string; good: boolean }) => agencyService.reviewValidatorSample(client.id, id, good),
    onError: requestErrorHandling,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  const items = query.data ?? [];
  if (!items.length || !can("agency.manage")) return null;

  return (
    <section className="space-y-3" aria-labelledby="agency-validator-sample">
      <div>
        <h2 id="agency-validator-sample" className="text-lg font-semibold">
          Confira os validadores
        </h2>
        <p className="text-muted-foreground text-sm">
          {items.length} entrega(s) da semana. Diga se cada uma estava boa: é assim que a agência mede se a IA que valida acerta.
        </p>
      </div>
      <ul className="divide-y rounded-lg border">
        {items.map((item) => (
          <li key={item.id} className="space-y-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={item.status === "PASSED" ? "default" : "secondary"}>{STATUS_LABEL[item.status]}</Badge>
              <span className="text-muted-foreground text-xs">{item.validatorLabel}</span>
            </div>
            {item.delivery && (
              <pre className="bg-muted/40 max-h-40 overflow-auto rounded p-2 text-xs whitespace-pre-wrap">{item.delivery}</pre>
            )}
            {(item.summary || item.reasons.length > 0) && (
              <p className="text-muted-foreground text-xs">{[item.summary, ...item.reasons].filter(Boolean).join(" · ")}</p>
            )}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ id: item.id, good: true })}>
                <ThumbsUp className="h-4 w-4" /> Estava boa
              </Button>
              <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ id: item.id, good: false })}>
                <ThumbsDown className="h-4 w-4" /> Não estava
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
