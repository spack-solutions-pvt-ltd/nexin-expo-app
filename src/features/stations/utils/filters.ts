import { toConnectorType } from '@/shared/components/connectors/types';

import type {
  NearbyStation,
  StationFilterParams,
  StationFilters,
  StationPin,
} from '../types/stations.types';

export function toFilterParams(filters: StationFilters): StationFilterParams {
  const params: StationFilterParams = {};

  if (filters.minPowerKw) params.min_power_output = filters.minPowerKw;
  if (filters.access === 'public') params.stationType = 'Public';
  if (filters.access === 'private') params.stationType = 'Private';
  if (filters.connectorTypes.length) params.connectorTypes = filters.connectorTypes.join(',');

  return params;
}

export function countActiveFilters(filters: StationFilters): number {
  let count = 0;

  if (filters.minPowerKw) count += 1;
  if (filters.access !== 'any') count += 1;
  count += filters.connectorTypes.length;

  return count;
}

// Checks the list again on the phone, so a station the server lets through still drops out.
// An active filter needs a match: a station with no connectors (null power, no types) drops out.
export function matchesFilters(station: NearbyStation, filters: StationFilters): boolean {
  const { minPowerKw, access, connectorTypes } = filters;

  if (minPowerKw && (station.maxPowerKw === null || station.maxPowerKw < minPowerKw)) return false;
  if (access !== 'any' && station.access !== access) return false;
  if (!connectorTypes.length) return true;

  return station.connectorTypes.some(raw => {
    const type = toConnectorType(raw);
    return type !== null && connectorTypes.includes(type);
  });
}

// Pins carry no power or connectors, so they borrow the answer from the unfiltered nearby list.
export function filterPins(
  pins: StationPin[],
  nearby: NearbyStation[],
  filters: StationFilters,
): StationPin[] {
  if (!countActiveFilters(filters)) return pins;

  const nearbyById = new Map(nearby.map(station => [station.id, station]));
  return pins.filter(pin => {
    if (filters.access !== 'any' && pin.access !== null && pin.access !== filters.access) {
      return false;
    }
    const station = nearbyById.get(pin.id);
    return station ? matchesFilters(station, filters) : true;
  });
}
