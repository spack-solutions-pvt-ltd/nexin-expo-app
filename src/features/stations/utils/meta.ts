import { CARD_COPY, LAST_USED_MAX_DAYS } from '../constants/stations.constants';
import type { NearbyStation, StationMetaDto } from '../types/stations.types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Epoch seconds are under this; anything bigger is already milliseconds.
const SECONDS_LIMIT = 1e12;
const MIDNIGHT = new Set(['00:00', '0:00']);
const DAY_END = new Set(['23:59', '24:00', '00:00', '0:00']);

const LAST_USED_KEYS = [
  'lastUsedAt',
  'lastUsed',
  'lastChargedAt',
  'lastSessionAt',
  'lastTransactionAt',
] as const;
const ALWAYS_OPEN_KEYS = ['isOpen24x7', 'is24x7', 'open24x7', 'is24Hours', 'alwaysOpen'] as const;

export type StationMeta = {
  lastUsed: string | null;
  // The same time without the "Last used" prefix, for a labelled tile.
  ago: string | null;
  open24x7: boolean;
};

// "9 min ago". Null for a missing, future or stale time, so the UI hides it.
export function formatAgo(lastUsedAt: number | null, now: number): string | null {
  if (lastUsedAt === null) return null;

  const ago = now - lastUsedAt;
  if (ago < 0 || ago > LAST_USED_MAX_DAYS * DAY) return null;
  if (ago < MINUTE) return CARD_COPY.justNow;
  if (ago < HOUR) return `${Math.floor(ago / MINUTE)} min ago`;
  if (ago < DAY) return `${Math.floor(ago / HOUR)} h ago`;

  const days = Math.floor(ago / DAY);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

// "Last used 9 min ago", for the cards.
export function formatLastUsed(lastUsedAt: number | null, now: number): string | null {
  const ago = formatAgo(lastUsedAt, now);
  return ago ? `${CARD_COPY.lastUsed} ${ago}` : null;
}

export function stationMeta(
  station: Pick<NearbyStation, 'lastUsedAt' | 'open24x7'>,
  now: number,
): StationMeta | null {
  const ago = formatAgo(station.lastUsedAt, now);
  const lastUsed = ago ? `${CARD_COPY.lastUsed} ${ago}` : null;
  const open24x7 = station.open24x7 === true;
  return lastUsed || open24x7 ? { lastUsed, ago, open24x7 } : null;
}

export function toTimestamp(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number' || /^\d+$/.test(String(value))) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return null;
    return n < SECONDS_LIMIT ? n * 1000 : n;
  }

  const ms = Date.parse(String(value));
  return Number.isFinite(ms) ? ms : null;
}

function toFlag(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  return null;
}

const hhmm = (value: string | null | undefined) => value?.trim().slice(0, 5) ?? '';

// The first last-used time the backend sends, under any of the names it might use.
export function readLastUsed(dto: StationMetaDto): number | null {
  for (const key of LAST_USED_KEYS) {
    const ms = toTimestamp(dto[key]);
    if (ms !== null) return ms;
  }
  return null;
}

// A 24/7 flag wins; otherwise opening hours of midnight to midnight (or 23:59) mean 24/7, and
// any other hours mean not. Null when the backend says nothing.
export function readOpen24x7(dto: StationMetaDto): boolean | null {
  for (const key of ALWAYS_OPEN_KEYS) {
    const flag = toFlag(dto[key]);
    if (flag !== null) return flag;
  }

  const open = hhmm(dto.openingTime ?? dto.openTime);
  const close = hhmm(dto.closingTime ?? dto.closeTime);
  if (!open || !close) return null;
  return MIDNIGHT.has(open) && DAY_END.has(close);
}

// Sample values for STATION_META_PREVIEW, stable per station so cards don't jump on refresh.
export function previewMeta(
  station: Pick<NearbyStation, 'id' | 'lastUsedAt' | 'open24x7'>,
  now: number,
): Pick<NearbyStation, 'lastUsedAt' | 'open24x7'> {
  const seed = [...station.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return {
    lastUsedAt: station.lastUsedAt ?? now - ((seed % 50) + 2) * MINUTE,
    open24x7: station.open24x7 ?? seed % 3 !== 0,
  };
}
