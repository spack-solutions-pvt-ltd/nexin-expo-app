import { toStationAccess } from './access';
import { canStartCharging } from './connector';
import type { FavouriteStation, NearbyStation, StationDetails } from '../types/stations.types';

// Power, price and connectors fill in once the station's details load (#43).

export function toFavouriteCard(
  favourite: FavouriteStation,
  details: StationDetails | null,
): NearbyStation {
  const chargers = details?.chargers ?? [];
  const connectors = chargers.flatMap(charger => charger.connectors);
  const powers = chargers.flatMap(c => (c.capacityKw !== null ? [c.capacityKw] : []));
  const prices = chargers.flatMap(c => (c.pricePerKwhPaise !== null ? [c.pricePerKwhPaise] : []));
  const types = connectors.flatMap(c => (c.portType ? [c.portType] : []));

  return {
    id: favourite.id,
    name: favourite.name,
    address: favourite.address,
    latitude: favourite.coordinates?.latitude ?? 0,
    longitude: favourite.coordinates?.longitude ?? 0,
    distanceKm: favourite.distanceKm,
    access: toStationAccess(favourite.stationType) ?? details?.access ?? null,
    status: details?.status ?? favourite.status,
    availableConnectors: details ? connectors.filter(c => canStartCharging(c.state)).length : null,
    totalConnectors: details ? connectors.length : null,
    connectorTypes: [...new Set(types)],
    maxPowerKw: powers.length ? Math.max(...powers) : null,
    pricePerKwhPaise: prices.length ? Math.min(...prices) : null,
    lastUsedAt: details?.lastUsedAt ?? null,
    open24x7: details?.open24x7 ?? null,
  };
}
