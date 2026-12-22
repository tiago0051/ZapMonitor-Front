import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { metaAdsService } from "@/services/api/metaAdsService";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Loader2, MapPin, X } from "lucide-react";
import { useEffect, useState, type FC } from "react";
import {
  ADDRESS_RADIUS_KM,
  CITY_RADIUS_KM,
  LOCATION_TYPE_LABEL,
  WHOLE_BRAZIL,
  describeLocation,
  locationError,
  locationId,
} from "./locationUtils";

type LocationPickerProps = {
  clientId: string;
  // Conta usada na busca da Meta; sem ela, a busca vem de onSearch (ex.: região da empresa)
  accountId?: string;
  onSearch?: (query: string) => Promise<AdPlanLocation[]>;
  selected: AdPlanLocation[];
  disabled: boolean;
  onChange: (locations: AdPlanLocation[]) => void;
  // Texto do botão sem nenhum local escolhido
  emptyLabel?: string;
  // Aviso embaixo dos locais escolhidos
  hint?: string;
  // Oferece o Brasil todo como opção (região da empresa)
  allowWholeCountry?: boolean;
};

/**
 * Locais do conjunto: estados e municípios pela busca da Meta (município com raio opcional) e endereço com raio.
 * Com locais escolhidos, o país deles não vai inteiro para a Meta.
 */
export const LocationPicker: FC<LocationPickerProps> = ({
  clientId,
  accountId,
  onSearch,
  selected,
  disabled,
  onChange,
  emptyLabel = "País inteiro",
  hint = "Com locais escolhidos, o país deles não entra inteiro.",
  allowWholeCountry = false,
}) => {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [address, setAddress] = useState("");
  const [addressRadius, setAddressRadius] = useState(5);

  // Espera a pessoa parar de digitar antes de buscar na Meta
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const results = useQuery({
    queryKey: ["meta-ads-locations", clientId, accountId ?? "brand", query],
    queryFn: () => (onSearch ? onSearch(query) : metaAdsService.searchLocations({ params: { clientId, accountId: accountId! }, query })),
    enabled: query.length >= 2,
    staleTime: 10 * 60 * 1000,
  });

  const ids = new Set(selected.map(locationId));
  const add = (location: AdPlanLocation) => {
    if (ids.has(locationId(location))) return;
    // Escolher um lugar troca o Brasil todo por ele
    onChange([...selected.filter((item) => item.type !== "COUNTRY"), location]);
  };
  const remove = (id: string) => onChange(selected.filter((location) => locationId(location) !== id));
  const setRadius = (id: string, radiusKm: number | null) =>
    onChange(selected.map((location) => (locationId(location) === id ? { ...location, radiusKm } : location)));
  const addAddress = () => {
    if (!address.trim()) return;
    add({ type: "ADDRESS", name: address.trim(), countryCode: "BR", radiusKm: addressRadius });
    setAddress("");
  };

  const summary =
    selected.length === 0
      ? emptyLabel
      : selected.length <= 2
        ? selected.map(describeLocation).join("; ")
        : `${describeLocation(selected[0])} e mais ${selected.length - 1}`;
  const hasError = selected.some((location) => locationError(location));

  return (
    <Popover onOpenChange={(open) => !open && setSearch("")}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={`Locais: ${selected.length ? selected.map(describeLocation).join("; ") : emptyLabel.toLowerCase()}`}
          className={`h-8 max-w-64 justify-between gap-1 text-xs font-normal ${hasError ? "border-amber-500 text-amber-700 dark:text-amber-400" : ""}`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-60" />
          <span className="truncate">{summary}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-3 p-2">
        {selected.length > 0 && (
          <div className="space-y-1" role="group" aria-label="Locais escolhidos">
            {selected.map((location) => {
              const id = locationId(location);
              const error = locationError(location);
              return (
                <div key={id} className="bg-muted space-y-1 rounded px-2 py-1.5 text-xs">
                  <div className="flex items-start gap-1">
                    <span className="text-muted-foreground shrink-0">{LOCATION_TYPE_LABEL[location.type]}</span>
                    <span className="min-w-0 flex-1 font-medium break-words">{location.name}</span>
                    <button type="button" aria-label={`Tirar ${location.name}`} onClick={() => remove(id)}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {(location.type === "CITY" || location.type === "ADDRESS") && (
                    <label className="flex items-center gap-1">
                      Raio
                      <Input
                        type="number"
                        aria-label={`Raio em km de ${location.name}`}
                        min={location.type === "CITY" ? CITY_RADIUS_KM.min : ADDRESS_RADIUS_KM.min}
                        max={80}
                        placeholder={location.type === "CITY" ? "só a cidade" : undefined}
                        className="h-7 w-24 text-xs"
                        value={location.radiusKm ?? ""}
                        onChange={(event) => setRadius(id, Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber)}
                      />
                      km
                    </label>
                  )}
                  {error && <p className="text-amber-700 dark:text-amber-400">{error}</p>}
                </div>
              );
            })}
            {hint && <p className="text-muted-foreground text-[11px]">{hint}</p>}
          </div>
        )}

        {allowWholeCountry && !selected.some((location) => location.type === "COUNTRY") && (
          <Button type="button" size="sm" variant="secondary" className="h-8 w-full text-xs" onClick={() => onChange([WHOLE_BRAZIL])}>
            {selected.length > 0 ? "Trocar pelo Brasil todo" : "Brasil todo"}
          </Button>
        )}

        <div className="space-y-1">
          <Input
            autoFocus
            aria-label="Buscar estado ou município"
            placeholder="Buscar estado ou município…"
            className="h-8 text-sm"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="max-h-48 overflow-y-auto" role="group" aria-label="Resultados">
            {results.isFetching && (
              <p className="text-muted-foreground flex items-center gap-1 px-1 py-2 text-xs">
                <Loader2 className="h-3 w-3 animate-spin" /> Buscando na Meta…
              </p>
            )}
            {!results.isFetching && query.length >= 2 && (results.data ?? []).length === 0 && (
              <p className="text-muted-foreground px-1 py-2 text-xs">
                {results.isError ? "Não foi possível buscar agora." : "Nada encontrado."}
              </p>
            )}
            {(results.data ?? []).map((location) => (
              <button
                key={locationId(location)}
                type="button"
                disabled={ids.has(locationId(location))}
                onClick={() => add(location)}
                className="hover:bg-muted flex w-full items-center gap-2 rounded px-1 py-1 text-left text-sm disabled:opacity-50"
              >
                <span className="text-muted-foreground w-16 shrink-0 text-xs">{LOCATION_TYPE_LABEL[location.type]}</span>
                <span className="truncate">{location.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1 border-t pt-2">
          <p className="text-xs font-medium">Endereço com raio</p>
          <Input
            aria-label="Endereço"
            placeholder="Rua, número, cidade, estado"
            className="h-8 text-sm"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), addAddress())}
          />
          <div className="flex items-center gap-1 text-xs">
            Raio
            <Input
              type="number"
              aria-label="Raio do endereço em km"
              min={ADDRESS_RADIUS_KM.min}
              max={ADDRESS_RADIUS_KM.max}
              className="h-7 w-20 text-xs"
              value={addressRadius}
              onChange={(event) => setAddressRadius(event.target.valueAsNumber || ADDRESS_RADIUS_KM.min)}
            />
            km
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="ml-auto h-7 text-xs"
              disabled={!address.trim()}
              onClick={addAddress}
            >
              Adicionar
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
