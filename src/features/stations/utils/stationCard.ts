import { canStartCharging, countConnectorGroups } from './connector';
import type { NearbyStation, StationDetails, StationPin } from '../types/stations.types';

type ChargerSummary = Pick<
  NearbyStation,
  | 'availableConnectors'
  | 'totalConnectors'
  | 'connectorGroups'
  | 'connectorTypes'
  | 'maxPowerKw'
  | 'pricePerKwhPaise'
>;

export function chargerSummary(details: StationDetails): ChargerSummary {
  const { chargers } = details;
  const connectors = chargers.flatMap(charger => charger.connectors);
  const powers = chargers.flatMap(c => (c.capacityKw !== null ? [c.capacityKw] : []));
  const prices = chargers.flatMap(c => (c.pricePerKwhPaise !== null ? [c.pricePerKwhPaise] : []));
  const types = connectors.flatMap(c => (c.portType ? [c.portType] : []));

  return {
    availableConnectors: connectors.filter(c => canStartCharging(c.state)).length,
    totalConnectors: connectors.length,
    connectorGroups: countConnectorGroups(connectors.map(c => c.state)),
    connectorTypes: [...new Set(types)],
    maxPowerKw: powers.length ? Math.max(...powers) : null,
    pricePerKwhPaise: prices.length ? Math.min(...prices) : null,
  };
}

// A full station card for a station outside the nearby list.
export function toStationCard(details: StationDetails, distanceKm: number | null): NearbyStation {
  return {
    id: details.id,
    name: details.name,
    address: details.address,
    latitude: details.latitude,
    longitude: details.longitude,
    distanceKm,
    access: details.access,
    status: details.status,
    lastUsedAt: details.lastUsedAt,
    open24x7: details.open24x7,
    openingHours: details.openingHours,
    ...chargerSummary(details),
  };
}

// What the map already knows about a pin, so its card shows at once; details fill in the rest.
export function pinToCard(pin: StationPin, distanceKm: number | null): NearbyStation {
  return {
    id: pin.id,
    name: pin.name,
    address: pin.address,
    latitude: pin.latitude,
    longitude: pin.longitude,
    distanceKm,
    access: pin.access,
    status: pin.status,
    availableConnectors: pin.availableConnectors,
    totalConnectors: pin.totalConnectors,
    connectorGroups: null,
    connectorTypes: [],
    maxPowerKw: null,
    pricePerKwhPaise: null,
    lastUsedAt: null,
    open24x7: null,
    openingHours: null,
  };
}
