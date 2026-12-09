import { STATUS_LABEL, type Availability } from './status';
import { LIST_COPY } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';

export function listAvailability(
  station: Pick<NearbyStation, 'status' | 'availableConnectors' | 'totalConnectors'>,
): Availability {
  if (station.status === 'upcoming' || station.status === 'maintenance') {
    return { label: STATUS_LABEL[station.status], tone: 'warning' };
  }

  if (station.status === 'unavailable') {
    return { label: LIST_COPY.unavailable, tone: 'danger' };
  }

  const { availableConnectors: available, totalConnectors: total } = station;
  if (available === null || total === null || total <= 0) {
    return { label: STATUS_LABEL[station.status], tone: 'neutral' };
  }

  if (available <= 0) return { label: LIST_COPY.unavailable, tone: 'danger' };
  return { label: LIST_COPY.free(Math.min(available, total), total), tone: 'success' };
}

// Pages can shift as stations change, so repeats are skipped.
export function appendPage(current: NearbyStation[], next: NearbyStation[]): NearbyStation[] {
  const seen = new Set(current.map(station => station.id));
  return [...current, ...next.filter(station => !seen.has(station.id))];
}

export const hasMorePages = (received: number, pageSize: number) => received >= pageSize;
