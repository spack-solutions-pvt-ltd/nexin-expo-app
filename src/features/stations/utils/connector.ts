import { formatRate } from '@/shared/utils/money';
import type { ConnectorState } from '@brand/schema';

import { CARD_COPY } from '../constants/stations.constants';
import type { Charger, Connector, ConnectorGroups } from '../types/stations.types';

export type ConnectorStatus = { state: ConnectorState; label: string };

// The CruzeEV app's mapping: OCPP code -> state.
const OCPP: Record<string, ConnectorStatus> = {
  available: { state: 'available', label: 'Available' },
  preparing: { state: 'preparing', label: 'Preparing' },
  charging: { state: 'charging', label: 'Charging' },
  suspendedev: { state: 'suspendedEv', label: 'Suspended EV' },
  suspendedevse: { state: 'suspendedEvse', label: 'Suspended EVSE' },
  finishing: { state: 'finishing', label: 'Finishing' },
  reserved: { state: 'reserved', label: 'Reserved' },
  unavailable: { state: 'unavailable', label: 'Unavailable' },
  faulted: { state: 'faulted', label: 'Faulted' },
};

// No heartbeat; the old app showed "Unavailable" here.
const OFFLINE_KEYS = ['offline', 'inactive', 'outoforder', 'inoperative', 'removed'];
const OFFLINE: ConnectorStatus = { state: 'offline', label: 'Offline' };

const UNKNOWN_LABEL = 'Unknown';

const key = (value: string) => value.toLowerCase().replace(/[\s_-]/g, '');

const words = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').trim();

// A sub-status ("Faulted - Door Open") keeps its detail; unknown codes show raw text in grey.
export function toConnectorStatus(raw: string | null | undefined): ConnectorStatus {
  const text = (raw ?? '').trim();
  const direct = OCPP[key(text)];
  if (direct) return direct;

  const [head = '', ...rest] = text.split(/\s*-\s*|:/);
  const prefix = OCPP[key(head)];
  if (prefix) {
    const detail = words(rest.filter(Boolean).join(' '));
    return { state: prefix.state, label: detail ? `${prefix.label} - ${detail}` : prefix.label };
  }

  if (OFFLINE_KEYS.includes(key(text))) return OFFLINE;
  return { state: 'unknown', label: text || UNKNOWN_LABEL };
}

export type StatusInk =
  'successText' | 'accentText' | 'warningText' | 'caution' | 'dangerText' | 'textSecondary';

// Shared by Station Details and Charging Summary, so a status reads the same.
const INK: Record<ConnectorState, StatusInk> = {
  available: 'successText',
  charging: 'accentText',
  finishing: 'successText',
  preparing: 'accentText',
  suspendedEv: 'caution',
  suspendedEvse: 'caution',
  reserved: 'warningText',
  unavailable: 'textSecondary',
  faulted: 'textSecondary',
  offline: 'dangerText',
  unknown: 'textSecondary',
};

export function statusInk(state: ConnectorState): StatusInk {
  return INK[state];
}

export function isOutOfService(state: ConnectorState): boolean {
  return state === 'unavailable' || state === 'faulted' || state === 'offline';
}

// Card cells run green, blue, yellow, grey; any other state is left out.
export const CONNECTOR_GROUP_ORDER = [
  'availableFinish',
  'chargingPreparing',
  'suspended',
  'unavailableFaulted',
] as const satisfies (keyof ConnectorGroups)[];

// The state whose colour each group's cells take.
export const CONNECTOR_GROUP_COLOR: Record<keyof ConnectorGroups, ConnectorState> = {
  availableFinish: 'available',
  chargingPreparing: 'charging',
  suspended: 'suspendedEv',
  unavailableFaulted: 'unavailable',
};

const GROUP_OF: Partial<Record<ConnectorState, keyof ConnectorGroups>> = {
  available: 'availableFinish',
  finishing: 'availableFinish',
  preparing: 'chargingPreparing',
  charging: 'chargingPreparing',
  suspendedEv: 'suspended',
  suspendedEvse: 'suspended',
  unavailable: 'unavailableFaulted',
  faulted: 'unavailableFaulted',
};

export function countConnectorGroups(states: ConnectorState[]): ConnectorGroups {
  const groups = { availableFinish: 0, chargingPreparing: 0, suspended: 0, unavailableFaulted: 0 };
  for (const state of states) {
    const group = GROUP_OF[state];
    if (group) groups[group]++;
  }
  return groups;
}

// Same rule as the old app.
export function canStartCharging(state: ConnectorState): boolean {
  return state === 'available' || state === 'preparing';
}

export function freeConnectors(charger: Charger): number {
  return charger.connectors.filter(connector => connector.state === 'available').length;
}

// Keeps the server's order otherwise.
export function sortChargers(chargers: Charger[]): Charger[] {
  return chargers
    .map((charger, index) => ({ charger, index, free: freeConnectors(charger) > 0 }))
    .sort((a, b) => Number(b.free) - Number(a.free) || a.index - b.index)
    .map(entry => entry.charger);
}

// Chargers sometimes report weeks; anything past a day is hidden.
const MAX_MINUTES_TO_FULL = 24 * 60;

const validMinutes = (minutes: number | null) =>
  minutes !== null && minutes > 0 && minutes <= MAX_MINUTES_TO_FULL ? minutes : null;

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

// Whichever ends first: a full battery or the session.
export function timeLeft(connector: Connector): string | null {
  if (connector.state !== 'charging') return null;

  const times = [connector.minutesToFull, connector.minutesToSessionEnd].flatMap(minutes => {
    const valid = validMinutes(minutes);
    return valid === null ? [] : [valid];
  });
  return times.length ? `ETA ${formatMinutes(Math.min(...times))}` : null;
}

// Chargers send 0 when they don't know the battery.
export function batteryPercent(connector: Connector): number | null {
  if (connector.state !== 'charging') return null;

  const soc = connector.socPercent;
  if (soc === null || !Number.isFinite(soc) || soc <= 0 || soc > 100) return null;
  return Math.round(soc);
}

export function chargerSpecs(charger: Charger): string {
  return [
    charger.powerType,
    charger.capacityKw !== null ? `${charger.capacityKw} kW` : null,
    charger.pricePerKwhPaise !== null
      ? `${formatRate(charger.pricePerKwhPaise)}${CARD_COPY.price}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
