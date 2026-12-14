import type { NearbyStation } from '../types/stations.types';

// Pages can shift as stations change, so repeats are skipped.
export function appendPage(current: NearbyStation[], next: NearbyStation[]): NearbyStation[] {
  const seen = new Set(current.map(station => station.id));
  return [...current, ...next.filter(station => !seen.has(station.id))];
}

export const hasMorePages = (received: number, pageSize: number) => received >= pageSize;
