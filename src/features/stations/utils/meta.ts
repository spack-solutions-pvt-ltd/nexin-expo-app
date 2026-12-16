import { parseOpeningTimes } from './openingHours';
import { CARD_COPY, LAST_USED_MAX_DAYS } from '../constants/stations.constants';
import type { NearbyStation, StationMetaDto } from '../types/stations.types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const MIDNIGHT = ['00:00', '0:00'];
const DAY_END = ['23:59', '24:00', ...MIDNIGHT];

export type StationMeta = {
  lastUsed: string | null;
  ago: string | null;
  open24x7: boolean;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many} ago`;

// Null for a missing, future or stale time, so the UI hides it.
export function formatAgo(lastUsedAt: number | null, now: number): string | null {
  if (lastUsedAt === null) return null;

  const ago = now - lastUsedAt;
  if (ago < 0 || ago > LAST_USED_MAX_DAYS * DAY) return null;
  if (ago < MINUTE) return CARD_COPY.justNow;
  if (ago < HOUR) return plural(Math.floor(ago / MINUTE), 'min', 'mins');
  if (ago < DAY) return plural(Math.floor(ago / HOUR), 'hour', 'hours');
  return plural(Math.floor(ago / DAY), 'day', 'days');
}

export function formatLastUsed(lastUsedAt: number | null, now: number): string | null {
  const ago = formatAgo(lastUsedAt, now);
  return ago ? `${CARD_COPY.lastUsed} ${ago}` : null;
}

export function stationMeta(
  station: Pick<NearbyStation, 'lastUsedAt' | 'open24x7'>,
  now: number,
): StationMeta | null {
  const ago = formatAgo(station.lastUsedAt, now);
  const lastUsed = formatLastUsed(station.lastUsedAt, now);
  const open24x7 = station.open24x7 === true;
  return lastUsed || open24x7 ? { lastUsed, ago, open24x7 } : null;
}

export function readLastUsed(dto: StationMetaDto): number | null {
  if (!dto.lastUsedDateTime) return null;
  const ms = Date.parse(dto.lastUsedDateTime);
  return Number.isFinite(ms) ? ms : null;
}

const hhmm = (value: string | null | undefined) => value?.trim().slice(0, 5) ?? '';

// openingTimes decides first; without it, midnight to midnight (or 23:59) also means 24/7.
export function readOpen24x7(dto: StationMetaDto): boolean | null {
  // The 24/7 flag does not depend on the zone.
  const hours = parseOpeningTimes(dto.openingTimes, 'UTC');
  if (hours) return hours.twentyFourSeven;
  if (typeof dto.isOpen24x7 === 'boolean') return dto.isOpen24x7;

  const open = hhmm(dto.openingTime);
  const close = hhmm(dto.closingTime);
  if (!open || !close) return null;
  return MIDNIGHT.includes(open) && DAY_END.includes(close);
}
