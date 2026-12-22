import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { LocationPicker } from "@/pages/dashboard/ads/campaign/locationPicker";
import { describeLocation, locationError } from "@/pages/dashboard/ads/campaign/locationUtils";
import { brandIdentityService } from "@/services/api/socialPostService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";

/**
 * Região dos anúncios: onde a empresa atende. Todo conjunto da Meta usa esses locais quando não escolhe outros, nenhum
 * pode passar deles. Sem região cadastrada, cada campanha precisa dizer onde anunciar.
 */
export const AdAreaCard: FC<{ locations: AdPlanLocation[]; excluded: AdPlanLocation[] }> = ({
  locations: saved,
  excluded: savedExcluded,
}) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const canEdit = can("brand.manage");
  const [locations, setLocations] = useState(saved);
  const [excluded, setExcluded] = useState(savedExcluded);
  const search = (query: string) => brandIdentityService.searchLocations(client.id, query);
  const changed = JSON.stringify([locations, excluded]) !== JSON.stringify([saved, savedExcluded]);
  const invalid = [...locations, ...excluded].some((location) => locationError(location));

  const save = useMutation({
    mutationFn: () => brandIdentityService.saveAdArea(client.id, locations, excluded),
    onError: requestErrorHandling,
    onSuccess: (brand) => {
      queryClient.setQueryData(["brandIdentity", client.id], brand);
      toast.success("Região dos anúncios salva");
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Região dos anúncios</CardTitle>
        <CardDescription>
          Onde a empresa atende. Toda campanha da Meta usa esses locais quando não escolhe outros, e nenhum conjunto pode anunciar fora
          deles. Para anunciar em outro lugar, amplie a região aqui.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {saved.length === 0 && (
          <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Sem região cadastrada, cada campanha precisa escolher os locais. Se a empresa atende o país inteiro, escolha “Brasil todo”.
          </p>
        )}

        <AreaField
          label="Onde a empresa atende"
          description="Brasil todo, estados, municípios (com raio de 17 a 80 km) ou endereços com raio (1 a 80 km)."
          emptyLabel="Nenhum local"
          allowWholeCountry
          clientId={client.id}
          selected={locations}
          disabled={!canEdit || save.isPending}
          onSearch={search}
          onChange={setLocations}
        />
        <AreaField
          label="Fora da área (opcional)"
          description="Bairros, cidades ou endereços que ficam de fora de todo anúncio."
          emptyLabel="Nada excluído"
          clientId={client.id}
          selected={excluded}
          disabled={!canEdit || save.isPending || locations.length === 0}
          onSearch={search}
          onChange={setExcluded}
        />

        {canEdit && (
          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} disabled={!changed || invalid || save.isPending}>
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar região
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const AreaField: FC<{
  label: string;
  description: string;
  emptyLabel: string;
  allowWholeCountry?: boolean;
  clientId: string;
  selected: AdPlanLocation[];
  disabled: boolean;
  onSearch: (query: string) => Promise<AdPlanLocation[]>;
  onChange: (locations: AdPlanLocation[]) => void;
}> = ({ label, description, emptyLabel, allowWholeCountry, clientId, selected, disabled, onSearch, onChange }) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <p className="text-muted-foreground text-xs">{description}</p>
    <LocationPicker
      clientId={clientId}
      onSearch={onSearch}
      selected={selected}
      disabled={disabled}
      onChange={onChange}
      emptyLabel={emptyLabel}
      allowWholeCountry={allowWholeCountry}
      hint=""
    />
    {selected.length > 0 && (
      <ul className="text-muted-foreground list-inside list-disc text-xs">
        {selected.map((location) => (
          <li key={`${location.type}:${location.key ?? location.name}`}>{describeLocation(location)}</li>
        ))}
      </ul>
    )}
  </div>
);
