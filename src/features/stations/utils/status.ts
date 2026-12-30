import { readableOn } from '@/shared/theme/color';
import type { Palette } from '@/shared/theme/palette';

import { LIST_COPY } from '../constants/stations.constants';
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

// "Available" with no free connector reads as Unavailable; null (count not sent) changes nothing.
export function withFreeCount(status: StationStatus, freeConnectors: number | null): StationStatus {
  return status === 'available' && freeConnectors === 0 ? 'unavailable' : status;
}

// Theme text colours for a station status, readable on the sheet (the status guide).
const STATION_INK = {
  available: 'successText',
  unavailable: 'textSecondary',
  maintenance: 'warningText',
  upcoming: 'caution',
  unknown: 'textSecondary',
} as const satisfies Record<StationStatus, string>;

export function stationInk(status: StationStatus) {
  return STATION_INK[status];
}

export type StationColors = { fill: string; ink: string; onFill: string };

// One colour set per station status everywhere; `ink` for text, `onFill` for text on the fill.
export function stationColors(status: StationStatus, colors: Palette): StationColors {
  const fill = {
    available: colors.connector.Available,
    unavailable: colors.status.connector.unavailable.main,
    maintenance: colors.warning,
    upcoming: colors.caution,
    unknown: colors.connector.Unknown,
  }[status];
  return { fill, ink: colors[STATION_INK[status]], onFill: readableOn(fill, colors.textPrimary) };
}

export type Availability = {
  label: string;
  tone: 'success' | 'engaged' | 'warning' | 'caution' | 'neutral';
};

// Nothing free because connectors are in use, not because any is broken.
export function isEngaged(
  station: Pick<NearbyStation, 'status' | 'connectorGroups' | 'totalConnectors'>,
): boolean {
  const groups = station.connectorGroups;
  if (station.status !== 'unavailable' || !groups || !station.totalConnectors) return false;
  return groups.unavailableFaulted === 0 && groups.chargingPreparing + groups.suspended > 0;
}

export function availabilityOf(
  station: Pick<
    NearbyStation,
    'status' | 'availableConnectors' | 'totalConnectors' | 'connectorGroups'
  >,
): Availability {
  if (isEngaged(station)) return { label: LIST_COPY.engaged, tone: 'engaged' };
  if (station.status === 'maintenance') return { label: STATUS_LABEL.maintenance, tone: 'warning' };
  if (station.status === 'upcoming') return { label: STATUS_LABEL.upcoming, tone: 'caution' };

  if (station.status === 'unavailable') {
    return { label: STATUS_LABEL.unavailable, tone: 'neutral' };
  }

  // Counts only for an available station; anything else is just its status.
  const { availableConnectors: available, totalConnectors: total } = station;
  if (station.status !== 'available' || available === null || total === null || total <= 0) {
    return { label: STATUS_LABEL[station.status], tone: 'neutral' };
  }

  const free = Math.max(0, Math.min(available, total));
  return { label: LIST_COPY.free(free, total), tone: free > 0 ? 'success' : 'neutral' };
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
