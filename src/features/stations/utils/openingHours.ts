import { MONTH_SHORT, OPENING_COPY, WEEKDAY_NAMES } from '../constants/stations.constants';
import type {
  OpeningException,
  OpeningHours,
  OpeningPeriod,
  OpeningTimesDto,
} from '../types/stations.types';

const MINUTE = 60_000;
const DAY_MINUTES = 24 * 60;
const DAY = DAY_MINUTES * MINUTE;
// How far ahead to look for the next opening or closing.
const LOOK_AHEAD_DAYS = 8;
const MAX_SPECIAL = 5;

export type OpeningState = 'open24' | 'open' | 'closed';

export type OpeningStatus = {
  state: OpeningState;
  // The next instant the station opens or closes; null when nothing changes in the next week.
  changeAt: number | null;
  // The next local midnight, when "tomorrow" and "today" move on.
  nextDayAt: number;
  // No open minute at all today, local time.
  closedToday: boolean;
  // Today in the station's zone, 1 = Monday … 7 = Sunday.
  weekday: number;
  offset: number;
};

export type DaySchedule = { weekday: number; name: string; periods: string[] };

export type SpecialHours = { open: boolean; label: string };

type Clock = { weekday: number; dayStart: number };

function toDto(raw: unknown): OpeningTimesDto | null {
  if (typeof raw === 'string') {
    if (!raw.trim()) return null;
    try {
      return toDto(JSON.parse(raw));
    } catch {
      return null;
    }
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw as OpeningTimesDto;
}

// "07:00", "7:00" or "07:00:00" to minutes after midnight; "24:00" is the end of the day.
function toMinutes(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value.trim());
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (minutes > 59 || hours > 24 || (hours === 24 && minutes > 0)) return null;
  return hours * 60 + minutes;
}

// OCPI sends UTC; a time with no zone is read as UTC too, never as the phone's zone.
function toInstant(value: unknown): number | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const iso = value.trim();
  const zoned = /(z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`;
  const ms = Date.parse(zoned);
  return Number.isFinite(ms) ? ms : null;
}

function toPeriods(list: unknown): OpeningPeriod[] {
  if (!Array.isArray(list)) return [];

  return list.flatMap((item: unknown) => {
    if (item === null || typeof item !== 'object') return [];
    const { weekday, period_begin, period_end } = item as Record<string, unknown>;
    const day = Number(weekday);
    const begin = toMinutes(period_begin);
    const end = toMinutes(period_end);
    if (!Number.isInteger(day) || day < 1 || day > 7 || begin === null || end === null) return [];

    // An end at or before the start runs past midnight.
    return [{ weekday: day, begin, end: end <= begin ? end + DAY_MINUTES : end }];
  });
}

function toExceptions(list: unknown): OpeningException[] {
  if (!Array.isArray(list)) return [];

  return list.flatMap((item: unknown) => {
    if (item === null || typeof item !== 'object') return [];
    const { period_begin, period_end } = item as Record<string, unknown>;
    const begin = toInstant(period_begin);
    const end = toInstant(period_end);
    return begin !== null && end !== null && end > begin ? [{ begin, end }] : [];
  });
}

// Null for missing, malformed or empty hours, so the UI shows nothing rather than a guess.
export function parseOpeningTimes(raw: unknown, timeZone: string): OpeningHours | null {
  const dto = toDto(raw);
  if (!dto) return null;

  const twentyFourSeven = dto.twentyfourseven === true;
  const regular = toPeriods(dto.regular_hours);
  const openings = toExceptions(dto.exceptional_openings);
  const closings = toExceptions(dto.exceptional_closings);
  if (!twentyFourSeven && !regular.length && !openings.length) return null;

  return { twentyFourSeven, regular, openings, closings, timeZone };
}

// Minutes the zone is ahead of UTC at `ms`; the phone's own offset if the zone is unknown.
export function zoneOffset(ms: number, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(new Date(ms));
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find(item => item.type === type)?.value);
    const local = Date.UTC(
      part('year'),
      part('month') - 1,
      part('day'),
      part('hour') % 24,
      part('minute'),
    );
    const offset = Math.round((local - Math.floor(ms / MINUTE) * MINUTE) / MINUTE);
    if (Number.isFinite(offset)) return offset;
  } catch {
    // Falls through to the phone's zone.
  }
  return -new Date(ms).getTimezoneOffset();
}

function clockAt(ms: number, offset: number): Clock {
  const local = ms + offset * MINUTE;
  const localMidnight = Math.floor(local / DAY) * DAY;
  return {
    weekday: ((new Date(localMidnight).getUTCDay() + 6) % 7) + 1,
    dayStart: localMidnight - offset * MINUTE,
  };
}

const weekdayAfter = (weekday: number, days: number) => ((((weekday - 1 + days) % 7) + 7) % 7) + 1;

const inside = (list: OpeningException[], ms: number) =>
  list.some(item => ms >= item.begin && ms < item.end);

// The regular hours as instants, from yesterday (for overnight periods) to a week ahead.
function regularIntervals(hours: OpeningHours, today: Clock): OpeningException[] {
  const first = today.dayStart - DAY;
  if (hours.twentyFourSeven) {
    return [{ begin: first, end: today.dayStart + LOOK_AHEAD_DAYS * DAY }];
  }

  const intervals: OpeningException[] = [];
  for (let day = -1; day <= LOOK_AHEAD_DAYS; day += 1) {
    const dayStart = today.dayStart + day * DAY;
    const weekday = weekdayAfter(today.weekday, day);
    for (const period of hours.regular) {
      if (period.weekday !== weekday) continue;
      intervals.push({
        begin: dayStart + period.begin * MINUTE,
        end: dayStart + period.end * MINUTE,
      });
    }
  }
  return intervals;
}

// A closing beats everything, a special opening beats the regular hours.
function openAt(hours: OpeningHours, regular: OpeningException[], ms: number): boolean {
  if (inside(hours.closings, ms)) return false;
  if (inside(hours.openings, ms)) return true;
  return inside(regular, ms);
}

export function openingStatus(hours: OpeningHours, now: number): OpeningStatus {
  const offset = zoneOffset(now, hours.timeZone);
  const today = clockAt(now, offset);
  const regular = regularIntervals(hours, today);
  const isOpen = (ms: number) => openAt(hours, regular, ms);
  const horizon = today.dayStart + LOOK_AHEAD_DAYS * DAY;
  const edges = [...regular, ...hours.openings, ...hours.closings]
    .flatMap(item => [item.begin, item.end])
    .sort((a, b) => a - b);

  const open = isOpen(now);
  const changeAt = edges.find(ms => ms > now && ms < horizon && isOpen(ms) !== open) ?? null;
  const nextDayAt = today.dayStart + DAY;
  const openToday =
    isOpen(today.dayStart) || edges.some(ms => ms > today.dayStart && ms < nextDayAt && isOpen(ms));

  return {
    state: open ? (hours.twentyFourSeven ? 'open24' : 'open') : 'closed',
    changeAt,
    nextDayAt,
    closedToday: !openToday,
    weekday: today.weekday,
    offset,
  };
}

// Today's open stretches as fractions of the local day (0 to 1), for the timeline bar.
export function todaySegments(hours: OpeningHours, now: number): { from: number; to: number }[] {
  const offset = zoneOffset(now, hours.timeZone);
  const today = clockAt(now, offset);
  const regular = regularIntervals(hours, today);
  const end = today.dayStart + DAY;
  const cuts = [...regular, ...hours.openings, ...hours.closings]
    .flatMap(item => [item.begin, item.end])
    .filter(ms => ms > today.dayStart && ms < end);
  const points = [today.dayStart, ...new Set(cuts), end].sort((a, b) => a - b);

  const segments: { from: number; to: number }[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i]!;
    const to = points[i + 1]!;
    if (!openAt(hours, regular, from)) continue;
    const last = segments[segments.length - 1];
    const start = (from - today.dayStart) / DAY;
    if (last && last.to === start) last.to = (to - today.dayStart) / DAY;
    else segments.push({ from: start, to: (to - today.dayStart) / DAY });
  }
  return segments;
}

// Where "now" sits on today's timeline, 0 to 1.
export function dayProgress(status: OpeningStatus, now: number): number {
  return (now - (status.nextDayAt - DAY)) / DAY;
}

// "6 AM", for the timeline's tick labels.
export function formatHour(hour: number): string {
  return `${hour % 12 || 12} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
}

export function formatClock(minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = String(minutes % 60).padStart(2, '0');
  const twelve = hours % 12 || 12;
  return `${twelve}:${mins} ${hours < 12 ? 'AM' : 'PM'}`;
}

const localMinutes = (ms: number, offset: number) =>
  Math.floor(((((ms + offset * MINUTE) % DAY) + DAY) % DAY) / MINUTE);

// "at 9:00 PM", "tomorrow at 9:00 PM" or "Monday at 9:00 PM", in the station's zone.
function when(ms: number, status: OpeningStatus): string {
  const days = Math.floor((ms - (status.nextDayAt - DAY)) / DAY);
  const time = formatClock(localMinutes(ms, status.offset));
  if (days <= 0) return OPENING_COPY.at(time);
  if (days === 1) return OPENING_COPY.tomorrowAt(time);
  return OPENING_COPY.dayAt(WEEKDAY_NAMES[weekdayAfter(status.weekday, days) - 1]!, time);
}

// The line under the badge, e.g. "Closes at 9:00 PM" or "Opens tomorrow at 7:00 AM".
// Null while open all day: the 24/7 badge already says it.
export function openingInfo(status: OpeningStatus): string | null {
  const today = WEEKDAY_NAMES[status.weekday - 1]!;

  if (status.state !== 'closed') {
    if (status.changeAt === null) return null;
    // A 24/7 station says so until a closing is close.
    const soon = status.state === 'open' || status.changeAt < status.nextDayAt + DAY;
    return soon ? OPENING_COPY.closes(when(status.changeAt, status)) : null;
  }

  const opens = status.changeAt !== null ? OPENING_COPY.opens(when(status.changeAt, status)) : null;
  if (!status.closedToday) return opens ?? OPENING_COPY.closed;
  return opens ? `${OPENING_COPY.closedOn(today)} · ${opens}` : OPENING_COPY.closedOn(today);
}

// The short line inside the Station Details badge: "Closes 9:00 PM" or "Opens Thu 9:00 AM".
export function openingHint(status: OpeningStatus): string | null {
  if (status.changeAt === null) return null;
  // A 24/7 station only mentions a closing that is close.
  if (status.state === 'open24' && status.changeAt >= status.nextDayAt + DAY) return null;

  const days = Math.floor((status.changeAt - (status.nextDayAt - DAY)) / DAY);
  const time = formatClock(localMinutes(status.changeAt, status.offset));
  const day = WEEKDAY_NAMES[weekdayAfter(status.weekday, days) - 1]!.slice(0, 3);
  const at = days <= 0 ? time : `${day} ${time}`;
  return status.state === 'closed' ? OPENING_COPY.opens(at) : OPENING_COPY.closes(at);
}

const periodLabel = (period: OpeningPeriod) =>
  period.begin === 0 && period.end >= DAY_MINUTES
    ? OPENING_COPY.allDay
    : `${formatClock(period.begin)} – ${formatClock(period.end)}`;

// Monday to Sunday; no periods means closed that day.
export function weekSchedule(hours: OpeningHours): DaySchedule[] {
  return WEEKDAY_NAMES.map((name, index) => {
    const weekday = index + 1;
    const periods = hours.twentyFourSeven
      ? [OPENING_COPY.allDay]
      : hours.regular
          .filter(period => period.weekday === weekday)
          .sort((a, b) => a.begin - b.begin)
          .map(periodLabel);
    return { weekday, name, periods };
  });
}

function dateLabel(ms: number, offset: number): string {
  const local = new Date(ms + offset * MINUTE);
  const weekday = ((local.getUTCDay() + 6) % 7) + 1;
  const day = WEEKDAY_NAMES[weekday - 1]!.slice(0, 3);
  return `${day} ${local.getUTCDate()} ${MONTH_SHORT[local.getUTCMonth()]}`;
}

// Special openings and closings that haven't ended yet, soonest first.
export function upcomingExceptions(hours: OpeningHours, now: number): SpecialHours[] {
  const offset = zoneOffset(now, hours.timeZone);
  const items = [
    ...hours.openings.map(item => ({ ...item, open: true })),
    ...hours.closings.map(item => ({ ...item, open: false })),
  ]
    .filter(item => item.end > now)
    .sort((a, b) => a.begin - b.begin)
    .slice(0, MAX_SPECIAL);

  return items.map(item => {
    const from = `${dateLabel(item.begin, offset)}, ${formatClock(localMinutes(item.begin, offset))}`;
    const sameDay = dateLabel(item.end - 1, offset) === dateLabel(item.begin, offset);
    const until = sameDay
      ? formatClock(localMinutes(item.end, offset))
      : `${dateLabel(item.end, offset)}, ${formatClock(localMinutes(item.end, offset))}`;
    return { open: item.open, label: `${from} – ${until}` };
  });
}
