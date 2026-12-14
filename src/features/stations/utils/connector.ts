import { formatRate } from '@/shared/utils/money';
import type { ConnectorState } from '@brand/schema';

import { CARD_COPY } from '../constants/stations.constants';
import type { Charger, Connector } from '../types/stations.types';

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
  engaged: { state: 'engaged', label: 'Engaged' },
  unavailable: { state: 'unavailable', label: 'Unavailable' },
  faulted: { state: 'faulted', label: 'Faulted' },
  powerloss: { state: 'powerLoss', label: 'Power Loss' },
};

// No heartbeat; the old app showed "Unavailable" here.
const OFFLINE_KEYS = ['offline', 'inactive', 'outoforder', 'inoperative', 'removed'];
const OFFLINE: ConnectorStatus = { state: 'offline', label: 'Offline' };

const UNKNOWN_LABEL = 'Unknown';

const key = (value: string) => value.toLowerCase().replace(/[\s_-]/g, '');

const words = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').trim();

/**
 * Raw OCPP status -> what the driver sees. A sub-status ("Faulted - Door Open",
 * "Faulted-DoorOpen") keeps its detail with the main status's colours; codes nobody knows show
 * their raw text in the unknown grey.
 */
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
  engaged: 'accentText',
  preparing: 'warningText',
  suspendedEv: 'warningText',
  suspendedEvse: 'warningText',
  reserved: 'warningText',
  unavailable: 'dangerText',
  faulted: 'caution',
  powerLoss: 'caution',
  offline: 'dangerText',
  unknown: 'textSecondary',
};

export function statusInk(state: ConnectorState): StatusInk {
  return INK[state];
}

export function isOutOfService(state: ConnectorState): boolean {
  return (
    state === 'unavailable' || state === 'faulted' || state === 'powerLoss' || state === 'offline'
  );
}

// Grey in the guide and the connector grid, but a connector card still flags it in red.
export function alertOnCard(state: ConnectorState): boolean {
  return state === 'unavailable';
}

// Shown solid (not faded) in the "Connectors free" grid, so a broken connector stands out.
export function solidInGrid(state: ConnectorState): boolean {
  return alertOnCard(state) || state === 'faulted' || state === 'powerLoss';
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

export function timeToFull(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0 || minutes > MAX_MINUTES_TO_FULL) return null;

  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest} min to full`;
  return rest ? `${hours} h ${rest} min to full` : `${hours} h to full`;
}

// The car's battery on a charging connector; 0% is real, anything outside 0-100 is not.
export function batteryPercent(connector: Connector): number | null {
  if (connector.state !== 'charging') return null;

  const soc = connector.socPercent;
  if (soc === null || !Number.isFinite(soc) || soc < 0 || soc > 100) return null;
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
