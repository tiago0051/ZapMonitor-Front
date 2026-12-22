import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { brandIdentityService } from "@/services/api/socialPostService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { WHOLE_BRAZIL } from "./locationUtils";

/**
 * Campanha sem local escolhido e empresa sem região cadastrada: a pessoa resolve aqui mesmo, liberando o Brasil todo ou
 * indo cadastrar a região.
 */
export const MissingAreaNotice: FC<{ adSets: AdPlanAdSet[] }> = ({ adSets }) => {
  const { client, can } = useClientContext();
  const baseUrl = useBaseUrl();
  const queryClient = useQueryClient();
  const withoutPlace = adSets.some((adSet) => !adSet.locations?.length && (!adSet.countries.length || adSet.countries.includes("BR")));
  const brandQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["brandIdentity", client.id],
    queryFn: () => brandIdentityService.find(client.id),
    enabled: withoutPlace,
  });
  const allowBrazil = useMutation({
    mutationFn: () => brandIdentityService.saveAdArea(client.id, [WHOLE_BRAZIL], brandQuery.data?.adExcludedLocations ?? []),
    onError: requestErrorHandling,
    onSuccess: (brand) => {
      queryClient.setQueryData(["brandIdentity", client.id], brand);
      queryClient.invalidateQueries({ queryKey: ["metaAds", "draft", client.id] });
      toast.success("Região dos anúncios salva: Brasil todo");
    },
  });
  if (!withoutPlace || !brandQuery.data || brandQuery.data.adLocations?.length) return null;

  return (
    <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
      <p className="flex items-start gap-2">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
        Falta dizer onde anunciar. Escolha os locais nos conjuntos acima ou defina a região da empresa, que vale para todas as campanhas.
      </p>
      {can("brand.manage") && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" disabled={allowBrazil.isPending} onClick={() => allowBrazil.mutate()}>
            {allowBrazil.isPending && <Loader2 className="h-4 w-4 animate-spin" />}A empresa atende o Brasil todo
          </Button>
          <Button type="button" size="sm" variant="ghost" asChild>
            <Link to={`${baseUrl}/configuration?tab=brandIdentity`}>Cadastrar outra região</Link>
          </Button>
        </div>
      )}
    </div>
  );
};
