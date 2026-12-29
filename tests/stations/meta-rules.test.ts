import { toNearbyStation } from '@/features/stations/mappers/stations.mapper';
import {
  formatAgo,
  formatLastUsed,
  readLastUsed,
  readOpen24x7,
  stationMeta,
} from '@/features/stations/utils/meta';

const NOW = Date.parse('2026-12-07T10:00:00Z');
const MIN = 60_000;

describe('formatLastUsed', () => {
  it('reads minutes, hours and days ago', () => {
    expect(formatLastUsed(NOW - 20_000, NOW)).toBe('Last used just now');
    expect(formatLastUsed(NOW - MIN, NOW)).toBe('Last used 1 min ago');
    expect(formatLastUsed(NOW - 9 * MIN, NOW)).toBe('Last used 9 mins ago');
    expect(formatLastUsed(NOW - 60 * MIN, NOW)).toBe('Last used 1 hour ago');
    expect(formatLastUsed(NOW - 3 * 60 * MIN, NOW)).toBe('Last used 3 hours ago');
    expect(formatLastUsed(NOW - 24 * 60 * MIN, NOW)).toBe('Last used 1 day ago');
    expect(formatLastUsed(NOW - 3 * 24 * 60 * MIN, NOW)).toBe('Last used 3 days ago');
  });

  it('hides missing, future and older than 3 days', () => {
    expect(formatLastUsed(null, NOW)).toBeNull();
    expect(formatLastUsed(NOW + MIN, NOW)).toBeNull();
    expect(formatLastUsed(NOW - 3 * 24 * 60 * MIN - MIN, NOW)).toBeNull();
    expect(formatLastUsed(Date.parse('2026-10-14T12:01:26.000Z'), NOW)).toBeNull();
  });
});

describe('formatAgo', () => {
  it('is the bare time, for a labelled tile', () => {
    expect(formatAgo(NOW - 9 * MIN, NOW)).toBe('9 mins ago');
    expect(formatAgo(NOW - 20_000, NOW)).toBe('just now');
    expect(formatAgo(null, NOW)).toBeNull();
  });
});

describe('stationMeta', () => {
  it('is null when there is nothing to show', () => {
    expect(stationMeta({ lastUsedAt: null, open24x7: null }, NOW)).toBeNull();
    expect(stationMeta({ lastUsedAt: null, open24x7: false }, NOW)).toBeNull();
  });

  it('shows each field on its own', () => {
    expect(stationMeta({ lastUsedAt: null, open24x7: true }, NOW)).toEqual({
      lastUsed: null,
      ago: null,
      open24x7: true,
    });
    expect(stationMeta({ lastUsedAt: NOW - 10 * MIN, open24x7: null }, NOW)).toEqual({
      lastUsed: 'Last used 10 mins ago',
      ago: '10 mins ago',
      open24x7: false,
    });
  });
});

describe('toNearbyStation meta', () => {
  const base = { id: 1, stationLocation: { latitude: 1, longitude: 2 } };

  it('reads lastUsedDateTime and the 24/7 flag', () => {
    expect(
      toNearbyStation({ ...base, lastUsedDateTime: '2026-12-07T09:51:00Z', isOpen24x7: true }),
    ).toMatchObject({ lastUsedAt: NOW - 9 * MIN, open24x7: true });
  });

  it('keeps missing or bad values as null', () => {
    expect(toNearbyStation({ ...base, lastUsedDateTime: 'soon' })).toMatchObject({
      lastUsedAt: null,
      open24x7: null,
    });
  });
});

describe('readLastUsed', () => {
  it('reads the ISO time the station API sends', () => {
    expect(readLastUsed({ lastUsedDateTime: '2026-10-14T12:01:26.000Z' })).toBe(
      Date.parse('2026-10-14T12:01:26.000Z'),
    );
  });

  it('is null when missing, blank or not a date', () => {
    expect(readLastUsed({})).toBeNull();
    expect(readLastUsed({ lastUsedDateTime: '' })).toBeNull();
    expect(readLastUsed({ lastUsedDateTime: 'soon' })).toBeNull();
  });
});

describe('readOpen24x7', () => {
  it('takes the flag when sent', () => {
    expect(readOpen24x7({ isOpen24x7: true })).toBe(true);
    expect(readOpen24x7({ isOpen24x7: false, openingTime: '00:00', closingTime: '23:59' })).toBe(
      false,
    );
  });

  it('works it out from opening hours otherwise', () => {
    expect(readOpen24x7({ openingTime: '00:00', closingTime: '23:59' })).toBe(true);
    expect(readOpen24x7({ openingTime: '00:00:00', closingTime: '24:00' })).toBe(true);
    expect(readOpen24x7({ openingTime: '06:00', closingTime: '22:00' })).toBe(false);
    expect(readOpen24x7({ openingTime: '00:00' })).toBeNull();
    expect(readOpen24x7({})).toBeNull();
  });
  it('reads the 24/7 flag from openingTimes first', () => {
    // As the nearby list sends it: a JSON string.
    const allDay = JSON.stringify({
      twentyfourseven: true,
      exceptional_openings: [],
      exceptional_closings: [
        { period_begin: '2025-12-24T18:30:00.000Z', period_end: '2025-12-25T06:30:00.000Z' },
      ],
    });
    const weekdays = JSON.stringify({
      twentyfourseven: false,
      regular_hours: [{ weekday: 1, period_begin: '09:00', period_end: '21:00' }],
    });
    expect(readOpen24x7({ openingTimes: allDay })).toBe(true);
    expect(readOpen24x7({ openingTimes: weekdays, isOpen24x7: true })).toBe(false);
    expect(readOpen24x7({ openingTimes: null, isOpen24x7: true })).toBe(true);
  });
});
