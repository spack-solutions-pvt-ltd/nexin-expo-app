import { toStationAccess } from './access';
import { chargerSummary } from './stationCard';
import type { FavouriteStation, NearbyStation, StationDetails } from '../types/stations.types';

// Power, price and connectors fill in once the station's details load.
export function toFavouriteCard(
  favourite: FavouriteStation,
  details: StationDetails | null,
): NearbyStation {
  const summary = details
    ? chargerSummary(details)
    : {
        availableConnectors: null,
        totalConnectors: null,
        connectorGroups: null,
        connectorTypes: [],
        maxPowerKw: null,
        pricePerKwhPaise: null,
      };

  return {
    id: favourite.id,
    name: favourite.name,
    address: favourite.address,
    latitude: favourite.coordinates?.latitude ?? 0,
    longitude: favourite.coordinates?.longitude ?? 0,
    distanceKm: favourite.distanceKm,
    access: toStationAccess(favourite.stationType) ?? details?.access ?? null,
    status: details?.status ?? favourite.status,
    lastUsedAt: details?.lastUsedAt ?? null,
    open24x7: details?.open24x7 ?? null,
    openingHours: details?.openingHours ?? null,
    ...summary,
  };
}
