import { appendPage, hasMorePages } from '@/features/stations/utils/list';
import { availabilityOf } from '@/features/stations/utils/status';
import type { NearbyStation } from '@/features/stations/types/stations.types';

const station = (id: string, overrides: Partial<NearbyStation> = {}): NearbyStation => ({
  id,
  name: `Hub ${id}`,
  address: 'MG Road',
  latitude: 17.4,
  longitude: 78.4,
  distanceKm: 1.2,
  access: null,
  availableConnectors: 2,
  totalConnectors: 4,
  connectorTypes: ['CCS2'],
  maxPowerKw: 60,
  pricePerKwhPaise: 1800,
  status: 'available',
  lastUsedAt: null,
  open24x7: null,
  openingHours: null,
  connectorGroups: null,
  ...overrides,
});

describe('availabilityOf (cards)', () => {
  it('free connectors read as "x/y Free"', () => {
    expect(availabilityOf(station('1'))).toEqual({ label: '2/4 Free', tone: 'success' });
  });

  it('never claims more free than there are', () => {
    expect(availabilityOf(station('1', { availableConnectors: 6 })).label).toBe('4/4 Free');
  });

  it('none free keeps the API status, with the count in grey', () => {
    expect(availabilityOf(station('1', { availableConnectors: 0 }))).toEqual({
      label: '0/4 Free',
      tone: 'neutral',
    });
  });

  it('a closed station reads "Unavailable" in grey, with no count', () => {
    expect(availabilityOf(station('1', { status: 'unavailable' }))).toEqual({
      label: 'Unavailable',
      tone: 'neutral',
    });
  });

  it('maintenance and upcoming show the status as a warning', () => {
    expect(availabilityOf(station('1', { status: 'maintenance' })).tone).toBe('warning');
    expect(availabilityOf(station('1', { status: 'upcoming' })).tone).toBe('caution');
  });

  it('unknown counts fall back to the station status', () => {
    expect(availabilityOf(station('1', { totalConnectors: null })).tone).toBe('neutral');
  });
});

describe('paging', () => {
  it('appends the next page without repeating stations', () => {
    const merged = appendPage([station('1'), station('2')], [station('2'), station('3')]);
    expect(merged.map(s => s.id)).toEqual(['1', '2', '3']);
  });

  it('a full page means there may be more; a short one is the end', () => {
    expect(hasMorePages(10, 10)).toBe(true);
    expect(hasMorePages(4, 10)).toBe(false);
  });
});
