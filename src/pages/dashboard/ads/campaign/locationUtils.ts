// Raios que a Meta aceita, em km
export const CITY_RADIUS_KM = { min: 17, max: 80 };
export const ADDRESS_RADIUS_KM = { min: 1, max: 80 };

export const LOCATION_TYPE_LABEL: Record<AdPlanLocationType, string> = {
  REGION: "Estado",
  CITY: "Município",
  ADDRESS: "Endereço",
  COUNTRY: "País",
};

/** O país inteiro como região da empresa. */
export const WHOLE_BRAZIL: AdPlanLocation = { type: "COUNTRY", name: "Brasil todo", countryCode: "BR" };

/** Problema do local (raio fora do que a Meta aceita, endereço vazio), ou nulo. */
export function locationError(location: AdPlanLocation): string | null {
  if (
    location.type === "CITY" &&
    location.radiusKm != null &&
    (location.radiusKm < CITY_RADIUS_KM.min || location.radiusKm > CITY_RADIUS_KM.max)
  )
    return `${location.name}: o raio em volta de um município vai de ${CITY_RADIUS_KM.min} a ${CITY_RADIUS_KM.max} km`;
  if (location.type === "ADDRESS") {
    if (!location.name.trim()) return "Endereço vazio";
    const radius = location.radiusKm ?? 0;
    if (radius < ADDRESS_RADIUS_KM.min || radius > ADDRESS_RADIUS_KM.max)
      return `${location.name}: o raio em volta de um endereço vai de ${ADDRESS_RADIUS_KM.min} a ${ADDRESS_RADIUS_KM.max} km`;
  }
  return null;
}

export const locationId = (location: AdPlanLocation) => `${location.type}:${location.key ?? location.name}`;

export const describeLocation = (location: AdPlanLocation) =>
  location.radiusKm ? `${location.name} (+${location.radiusKm} km)` : location.name;
