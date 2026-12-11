import type { ConnectorStatus } from '@brand/schema';

import type { NearbyStation, StationPin, StationStatus } from '../types/stations.types';

const STATUS_BY_KEY: Record<string, StationStatus> = {
  available: 'available',
  active: 'available',
  operational: 'available',
  upcoming: 'upcoming',
  comingsoon: 'upcoming',
  planned: 'upcoming',
  undermaintenance: 'maintenance',
  undermaintainance: 'maintenance',
  maintenance: 'maintenance',
  unavailable: 'unavailable',
  notavailable: 'unavailable',
  inactive: 'unavailable',
  offline: 'unavailable',
  outoforder: 'unavailable',
  faulted: 'unavailable',
};

export const STATUS_LABEL: Record<StationStatus, string> = {
  available: 'Available',
  upcoming: 'Upcoming',
  maintenance: 'Under Maintenance',
  unavailable: 'Unavailable',
  unknown: 'Unknown',
};

// Pins reuse the brand's connector colours.
const PIN_COLOR_KEY: Record<StationStatus, ConnectorStatus> = {
  available: 'Available',
  upcoming: 'Reserved',
  maintenance: 'Faulted',
  unavailable: 'Unavailable',
  unknown: 'Unknown',
};

export function toStationStatus(raw: string | null | undefined): StationStatus {
  const key = (raw ?? '').toLowerCase().replace(/[\s_-]/g, '');
  return STATUS_BY_KEY[key] ?? 'unknown';
}

// A station marked "Not Available" with free connectors: the connectors win.
export function liveStationStatus(
  raw: string | null | undefined,
  freeConnectors: number | null,
): StationStatus {
  const status = toStationStatus(raw);
  return status === 'unavailable' && (freeConnectors ?? 0) > 0 ? 'available' : status;
}

export function pinColorKey(status: StationStatus): ConnectorStatus {
  return PIN_COLOR_KEY[status];
}

export type Availability = {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
};

export function availabilityOf(
  station: Pick<NearbyStation, 'status' | 'availableConnectors' | 'totalConnectors'>,
): Availability {
  if (station.status === 'upcoming' || station.status === 'maintenance') {
    return { label: STATUS_LABEL[station.status], tone: 'warning' };
  }

  if (station.status === 'unavailable') {
    return { label: STATUS_LABEL.unavailable, tone: 'danger' };
  }

  const { availableConnectors: available, totalConnectors: total } = station;
  if (available === null || total === null || total <= 0) {
    return { label: STATUS_LABEL[station.status], tone: 'neutral' };
  }

  if (available <= 0) return { label: 'Unavailable', tone: 'danger' };
  return { label: `${Math.min(available, total)} Available`, tone: 'success' };
}

// The two endpoints can disagree; the fresher nearby status and counts win, so pins match cards.
export function withNearbyStatus(pins: StationPin[], nearby: NearbyStation[]): StationPin[] {
  if (!nearby.length) return pins;

  const nearbyById = new Map(nearby.map(station => [station.id, station]));
  return pins.map(pin => {
    const station = nearbyById.get(pin.id);
    if (!station) return pin;

    const availableConnectors = station.availableConnectors ?? pin.availableConnectors;
    const totalConnectors = station.totalConnectors ?? pin.totalConnectors;
    const same =
      station.status === pin.status &&
      availableConnectors === pin.availableConnectors &&
      totalConnectors === pin.totalConnectors;
    if (same) return pin;
    return { ...pin, status: station.status, availableConnectors, totalConnectors };
  });
}

// "2/4" when both counts are known, "4" with only the total, null when there is nothing to show.
export function pinConnectorText(pin: StationPin): string | null {
  const { availableConnectors: available, totalConnectors: total } = pin;
  if (total === null || total <= 0) return null;
  if (available === null) return String(total);
  return `${Math.max(0, Math.min(available, total))}/${total}`;
}
