import { toNearbyStation } from '@/features/stations/mappers/stations.mapper';
import {
  formatAgo,
  formatLastUsed,
  previewMeta,
  readLastUsed,
  readOpen24x7,
  stationMeta,
} from '@/features/stations/utils/meta';

const NOW = Date.parse('2026-12-07T10:00:00Z');
const MIN = 60_000;

describe('formatLastUsed', () => {
  it('reads minutes, hours and days ago', () => {
    expect(formatLastUsed(NOW - 20_000, NOW)).toBe('Last used just now');
    expect(formatLastUsed(NOW - 9 * MIN, NOW)).toBe('Last used 9 min ago');
    expect(formatLastUsed(NOW - 3 * 60 * MIN, NOW)).toBe('Last used 3 h ago');
    expect(formatLastUsed(NOW - 24 * 60 * MIN, NOW)).toBe('Last used 1 day ago');
    expect(formatLastUsed(NOW - 5 * 24 * 60 * MIN, NOW)).toBe('Last used 5 days ago');
  });

  it('hides missing, future and stale times', () => {
    expect(formatLastUsed(null, NOW)).toBeNull();
    expect(formatLastUsed(NOW + MIN, NOW)).toBeNull();
    expect(formatLastUsed(NOW - 31 * 24 * 60 * MIN, NOW)).toBeNull();
  });
});

describe('formatAgo', () => {
  it('is the bare time, for a labelled tile', () => {
    expect(formatAgo(NOW - 9 * MIN, NOW)).toBe('9 min ago');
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
      lastUsed: 'Last used 10 min ago',
      ago: '10 min ago',
      open24x7: false,
    });
  });

  it('preview keeps real values and is stable per station', () => {
    const real = { id: '7', lastUsedAt: NOW - MIN, open24x7: false };
    expect(previewMeta(real, NOW)).toEqual({ lastUsedAt: NOW - MIN, open24x7: false });
    const blank = { id: '7', lastUsedAt: null, open24x7: null };
    expect(previewMeta(blank, NOW)).toEqual(previewMeta(blank, NOW));
  });
});

describe('toNearbyStation meta', () => {
  const base = { id: 1, stationLocation: { latitude: 1, longitude: 2 } };

  it('reads an ISO or epoch last-used time and a boolean 24/7 flag', () => {
    expect(
      toNearbyStation({ ...base, lastUsedAt: '2026-12-07T09:51:00Z', isOpen24x7: true }),
    ).toMatchObject({ lastUsedAt: NOW - 9 * MIN, open24x7: true });
    expect(toNearbyStation({ ...base, lastUsedAt: NOW })).toMatchObject({ lastUsedAt: NOW });
  });

  it('keeps missing or bad values as null', () => {
    expect(toNearbyStation({ ...base, lastUsedAt: 'soon' })).toMatchObject({
      lastUsedAt: null,
      open24x7: null,
    });
  });
});

describe('readLastUsed', () => {
  it('takes ISO, epoch ms, epoch seconds and numeric strings, under any known name', () => {
    expect(readLastUsed({ lastUsedAt: '2026-12-07T09:51:00Z' })).toBe(NOW - 9 * MIN);
    expect(readLastUsed({ lastChargedAt: NOW })).toBe(NOW);
    expect(readLastUsed({ lastSessionAt: NOW / 1000 })).toBe(NOW);
    expect(readLastUsed({ lastTransactionAt: String(NOW) })).toBe(NOW);
  });

  it('skips blanks and junk, and is null when nothing is sent', () => {
    expect(readLastUsed({ lastUsedAt: '', lastUsed: NOW })).toBe(NOW);
    expect(readLastUsed({ lastUsedAt: 'soon' })).toBeNull();
    expect(readLastUsed({ lastUsedAt: 0 })).toBeNull();
    expect(readLastUsed({})).toBeNull();
  });
});

describe('readOpen24x7', () => {
  it('reads a flag as a boolean, 1/0 or "true"/"false"', () => {
    expect(readOpen24x7({ isOpen24x7: true })).toBe(true);
    expect(readOpen24x7({ is24x7: 1 })).toBe(true);
    expect(readOpen24x7({ alwaysOpen: 'false' })).toBe(false);
  });

  it('works it out from opening hours when there is no flag', () => {
    expect(readOpen24x7({ openingTime: '00:00', closingTime: '23:59' })).toBe(true);
    expect(readOpen24x7({ openTime: '00:00:00', closeTime: '24:00' })).toBe(true);
    expect(readOpen24x7({ openingTime: '06:00', closingTime: '22:00' })).toBe(false);
  });

  it('a flag wins over hours, and nothing sent is null', () => {
    expect(readOpen24x7({ is24Hours: false, openingTime: '00:00', closingTime: '23:59' })).toBe(
      false,
    );
    expect(readOpen24x7({ openingTime: '00:00' })).toBeNull();
    expect(readOpen24x7({})).toBeNull();
  });
});
