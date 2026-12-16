import { toConnectorType } from '@/shared/components/connectors/types';

import type { NearbyStation, StationFilterParams, StationFilters } from '../types/stations.types';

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
// A value the server didn't send keeps the station.
export function matchesFilters(station: NearbyStation, filters: StationFilters): boolean {
  const { minPowerKw, access, connectorTypes } = filters;

  if (minPowerKw && station.maxPowerKw !== null && station.maxPowerKw < minPowerKw) return false;
  if (access !== 'any' && station.access !== null && station.access !== access) return false;
  if (!connectorTypes.length || !station.connectorTypes.length) return true;

  return station.connectorTypes.some(raw => {
    const type = toConnectorType(raw);
    return type !== null && connectorTypes.includes(type);
  });
}
