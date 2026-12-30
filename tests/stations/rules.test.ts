import {
  toConnectorGroups,
  toNearbyStation,
  toStationPin,
} from '@/features/stations/mappers/stations.mapper';
import {
  clusterExpansionRegion,
  createClusterIndex,
  mapItemsInRegion,
} from '@/features/stations/utils/clusters';
import {
  CONNECTOR_GROUP_COLOR,
  CONNECTOR_GROUP_ORDER,
  countConnectorGroups,
} from '@/features/stations/utils/connector';
import type { StationFilters, StationStatus } from '@/features/stations/types/stations.types';
import { directionsUrls } from '@/features/stations/utils/directions';
import {
  countActiveFilters,
  filterPins,
  matchesFilters,
  toFilterParams,
} from '@/features/stations/utils/filters';
import {
  distanceKm,
  formatDistance,
  formatEta,
  regionToBounds,
  regionToZoom,
} from '@/features/stations/utils/geo';
import {
  availabilityOf,
  liveStationStatus,
  isEngaged,
  withFreeCount,
  toStationStatus,
  stationColors,
  withNearbyStatus,
} from '@/features/stations/utils/status';
import { buildTheme } from '@/shared/theme';

describe('withFreeCount', () => {
  it('Available with 0 free connectors is Unavailable', () => {
    expect(withFreeCount('available', 0)).toBe('unavailable');
    expect(withFreeCount('available', 2)).toBe('available');
    expect(withFreeCount('available', null)).toBe('available');
    expect(withFreeCount('maintenance', 0)).toBe('maintenance');
  });

  it('applies to nearby stations', () => {
    const place = { stationLocation: { latitude: 1, longitude: 2 } };
    const dto = {
      id: 6,
      status: 'Available',
      availableConnectors: 0,
      totalConnectors: 2,
      ...place,
    };
    expect(toNearbyStation(dto)?.status).toBe('unavailable');
  });
});

describe('isEngaged', () => {
  const groups = { availableFinish: 0, chargingPreparing: 0, suspended: 0, unavailableFaulted: 0 };
  const full = (counts: Partial<typeof groups>, status: StationStatus = 'unavailable') => ({
    status,
    availableConnectors: 0,
    totalConnectors: 2,
    connectorGroups: { ...groups, ...counts },
  });

  it('all charging, or charging and suspended, reads as Engaged', () => {
    const engaged = { label: 'Engaged', tone: 'engaged' };
    expect(availabilityOf(full({ chargingPreparing: 2 }))).toEqual(engaged);
    expect(availabilityOf(full({ chargingPreparing: 1, suspended: 1 }))).toEqual(engaged);
  });

  it('a broken connector, another status or no counts does not', () => {
    expect(isEngaged(full({ chargingPreparing: 1, unavailableFaulted: 1 }))).toBe(false);
    expect(isEngaged(full({ chargingPreparing: 2 }, 'maintenance'))).toBe(false);
    expect(isEngaged({ ...full({}), connectorGroups: null })).toBe(false);
  });

  it('applies to a full nearby station', () => {
    const station = toNearbyStation({
      id: 7,
      status: 'Available',
      stationLocation: { latitude: 1, longitude: 2 },
      availableConnectors: 0,
      totalConnectors: 2,
      availableFinishConnectors: 0,
      chargingPreparingConnectors: 2,
      suspendedConnectors: 0,
      unavailableFaultedConnectors: 0,
    });
    expect(station && isEngaged(station)).toBe(true);
  });
});

describe('liveStationStatus', () => {
  it.each([
    ['Not Available', 3, 'available'],
    ['Not Available', 0, 'unavailable'],
    ['Not Available', null, 'unavailable'],
    ['Under Maintenance', 3, 'maintenance'],
    ['Up-Coming', 3, 'upcoming'],
  ])('%s with %s free connectors is %s', (raw, free, expected) => {
    expect(liveStationStatus(raw, free)).toBe(expected);
  });
});

describe('toStationStatus', () => {
  it.each([
    ['Available', 'available'],
    ['Up-Coming', 'upcoming'],
    ['Under_Maintenance', 'maintenance'],
    ['under maintainance', 'maintenance'],
    ['Inactive', 'unavailable'],
    ['Faulted', 'unavailable'],
    ['something new', 'unknown'],
    [null, 'unknown'],
  ])('%s -> %s', (raw, expected) => {
    expect(toStationStatus(raw)).toBe(expected);
  });

  it('one colour per station status, wherever a station shows', () => {
    const { colors } = buildTheme('light');
    expect(stationColors('available', colors).fill).toBe(colors.connector.Available);
    expect(stationColors('unavailable', colors).fill).toBe(
      colors.status.connector.unavailable.main,
    );
    expect(stationColors('maintenance', colors).fill).toBe(colors.warning);
    expect(stationColors('upcoming', colors).fill).toBe(colors.caution);
  });
});

describe('availabilityOf', () => {
  const station = {
    status: 'available' as const,
    availableConnectors: 2,
    totalConnectors: 4,
    connectorGroups: null,
  };

  it('shows the free count when connectors are free', () => {
    expect(availabilityOf(station)).toEqual({ label: '2/4 Free', tone: 'success' });
  });

  it('keeps the API status when nothing is free, with the count in grey', () => {
    expect(availabilityOf({ ...station, availableConnectors: 0 })).toEqual({
      label: '0/4 Free',
      tone: 'neutral',
    });
  });

  it('shows no counts unless the station is available', () => {
    expect(availabilityOf({ ...station, status: 'unavailable' })).toEqual({
      label: 'Unavailable',
      tone: 'neutral',
    });
  });

  it('offline statuses win over counts', () => {
    expect(availabilityOf({ ...station, status: 'maintenance' }).label).toBe('Under Maintenance');
    expect(availabilityOf({ ...station, status: 'maintenance' }).tone).toBe('warning');
    expect(availabilityOf({ ...station, status: 'upcoming' }).tone).toBe('caution');
  });

  it('missing counts are not shown as busy', () => {
    expect(availabilityOf({ ...station, totalConnectors: null })).toEqual({
      label: 'Available',
      tone: 'neutral',
    });
  });
});

describe('filters', () => {
  it('no filters by default: nothing is sent and nothing is counted', () => {
    const none = { minPowerKw: null, access: 'any' as const, connectorTypes: [] };
    expect(toFilterParams(none)).toEqual({});
    expect(countActiveFilters(none)).toBe(0);
  });

  it('maps every filter to the old query names', () => {
    const filters = {
      minPowerKw: 22,
      access: 'private' as const,
      connectorTypes: ['CCS2' as const, 'Type 2' as const],
    };
    expect(toFilterParams(filters)).toEqual({
      min_power_output: 22,
      stationType: 'Private',
      connectorTypes: 'CCS2,Type 2',
    });
    expect(countActiveFilters(filters)).toBe(4);
  });
});

describe('mappers', () => {
  it('toStationPin reads status or stationStatus and drops rows without coordinates', () => {
    expect(
      toStationPin({
        id: 7,
        name: ' Hub ',
        stationStatus: 'Available',
        stationLocation: { latitude: '12.5', longitude: 77.1, address: ' MG Road ', city: 'Pune' },
      }),
    ).toEqual({
      id: '7',
      name: 'Hub',
      address: 'MG Road, Pune',
      latitude: 12.5,
      longitude: 77.1,
      status: 'available',
      access: null,
      availableConnectors: null,
      totalConnectors: null,
    });

    expect(toStationPin({ id: 8, stationLocation: { latitude: null, longitude: 77 } })).toBeNull();
  });

  it('toNearbyStation keeps money in paise and missing numbers as null', () => {
    expect(
      toNearbyStation({
        id: 3,
        name: 'Mall',
        distance: '2.456',
        totalConnectors: 4,
        availableConnectors: '1',
        connectorTypes: 'CCS2, Type 2,',
        maxPowerOutput: 60,
        minStartingPrice: '18.5',
        status: 'Up-Coming',
        stationLocation: { latitude: 12, longitude: 77, address: 'MG Road', city: 'Bengaluru' },
      }),
    ).toEqual({
      id: '3',
      name: 'Mall',
      address: 'MG Road, Bengaluru',
      latitude: 12,
      longitude: 77,
      distanceKm: 2.456,
      access: null,
      availableConnectors: 1,
      totalConnectors: 4,
      connectorTypes: ['CCS2', 'Type 2'],
      maxPowerKw: 60,
      pricePerKwhPaise: 1850,
      status: 'upcoming',
      lastUsedAt: null,
      open24x7: null,
      openingHours: null,
      connectorGroups: null,
    });

    const bare = toNearbyStation({ id: 4, stationLocation: { latitude: 1, longitude: 2 } });
    expect(bare).toMatchObject({
      distanceKm: null,
      access: null,
      availableConnectors: null,
      totalConnectors: null,
      pricePerKwhPaise: null,
      maxPowerKw: null,
      address: '',
    });
  });

  it('toNearbyStation reads the opening hours the list sends', () => {
    const station = toNearbyStation({
      id: 16,
      stationLocation: { latitude: 1, longitude: 2 },
      openingTimes: JSON.stringify({
        twentyfourseven: false,
        regular_hours: [{ weekday: 1, period_begin: '09:00', period_end: '21:00' }],
      }),
    });
    expect(station?.open24x7).toBe(false);
    expect(station?.openingHours?.regular).toHaveLength(1);
  });
});

describe('matchesFilters', () => {
  const none = { minPowerKw: null, access: 'any' as const, connectorTypes: [] };
  const near = toNearbyStation({
    id: 1,
    stationType: 'Public',
    connectorTypes: 'CCS 2, Type-2',
    maxPowerOutput: 60,
    stationLocation: { latitude: 1, longitude: 2 },
  })!;

  it('keeps every station with no filters', () => {
    expect(matchesFilters(near, none)).toBe(true);
  });

  it('keeps a station with any picked connector, whatever the spelling', () => {
    expect(matchesFilters(near, { ...none, connectorTypes: ['Type 2'] })).toBe(true);
    expect(matchesFilters(near, { ...none, connectorTypes: ['CHAdeMO', 'CCS2'] })).toBe(true);
    expect(matchesFilters(near, { ...none, connectorTypes: ['CHAdeMO'] })).toBe(false);
  });

  it('drops a station below the power or with the other access', () => {
    expect(matchesFilters(near, { ...none, minPowerKw: 120 })).toBe(false);
    expect(matchesFilters(near, { ...none, minPowerKw: 50 })).toBe(true);
    expect(matchesFilters(near, { ...none, access: 'private' })).toBe(false);
  });

  it('drops a station with no connectors once a power or connector filter is on', () => {
    // As /station/nearby sends a station with no chargers yet.
    const bare = toNearbyStation({
      id: 2,
      stationType: 'Public',
      totalConnectors: 0,
      maxPowerOutput: null,
      connectorTypes: null,
      stationLocation: { latitude: 1, longitude: 2 },
    })!;
    expect(matchesFilters(bare, none)).toBe(true);
    expect(matchesFilters(bare, { ...none, access: 'public' })).toBe(true);
    expect(matchesFilters(bare, { ...none, connectorTypes: ['CCS2'] })).toBe(false);
    expect(matchesFilters(bare, { ...none, minPowerKw: 30 })).toBe(false);
  });
});

describe('filterPins', () => {
  const none: StationFilters = { minPowerKw: null, access: 'any', connectorTypes: [] };
  const pin = (id: string, stationType: string) =>
    toStationPin({ id, stationType, stationLocation: { latitude: 1, longitude: 2 } })!;
  const pins = [pin('1', 'Public'), pin('2', 'Public'), pin('3', 'Private')];
  const nearby = [
    toNearbyStation({
      id: 1,
      stationType: 'Public',
      connectorTypes: 'CCS2',
      maxPowerOutput: 60,
      stationLocation: { latitude: 1, longitude: 2 },
    })!,
    toNearbyStation({
      id: 2,
      stationType: 'Public',
      stationLocation: { latitude: 1, longitude: 2 },
    })!,
  ];
  const ids = (filters: StationFilters) => filterPins(pins, nearby, filters).map(p => p.id);

  it('keeps every pin with no filters', () => {
    expect(ids(none)).toEqual(['1', '2', '3']);
  });

  it('drops pins the nearby list rules out and keeps pins it knows nothing about', () => {
    expect(ids({ ...none, connectorTypes: ['CCS2'] })).toEqual(['1', '3']);
  });

  it('drops pins with the other access', () => {
    expect(ids({ ...none, access: 'private' })).toEqual(['3']);
  });
});

describe('connector groups', () => {
  const place = { id: 1, stationLocation: { latitude: 1, longitude: 2 } };

  it('reads the four colour counts from /station/nearby', () => {
    expect(
      toConnectorGroups({
        ...place,
        availableFinishConnectors: 1,
        chargingPreparingConnectors: '1',
        suspendedConnectors: 0,
        unavailableFaultedConnectors: 3,
      }),
    ).toEqual({ availableFinish: 1, chargingPreparing: 1, suspended: 0, unavailableFaulted: 3 });
  });

  it('is null when any count is missing', () => {
    expect(toConnectorGroups(place)).toBeNull();
    expect(
      toConnectorGroups({ ...place, availableFinishConnectors: 1, suspendedConnectors: 0 }),
    ).toBeNull();
  });

  it('counts details connectors into the same groups', () => {
    expect(
      countConnectorGroups([
        'available',
        'finishing',
        'charging',
        'preparing',
        'suspendedEv',
        'suspendedEvse',
        'faulted',
        'unavailable',
        'reserved',
      ]),
    ).toEqual({ availableFinish: 2, chargingPreparing: 2, suspended: 2, unavailableFaulted: 2 });
  });

  it('paints green, then blue, then yellow, then grey', () => {
    expect(CONNECTOR_GROUP_ORDER.map(group => CONNECTOR_GROUP_COLOR[group])).toEqual([
      'available',
      'charging',
      'suspendedEv',
      'unavailable',
    ]);
  });
});

describe('geo', () => {
  it('distance and ETA', () => {
    const km = distanceKm(
      { latitude: 17.385, longitude: 78.4867 },
      { latitude: 17.4239, longitude: 78.3772 },
    );
    expect(km).toBeGreaterThan(12);
    expect(km).toBeLessThan(13);
    expect(formatDistance(2.456)).toBe('2.5 km');
    expect(formatDistance(12.4)).toBe('12 km');
    expect(formatEta(1)).toBe('2 min');
    expect(formatEta(45)).toBe('1h 30m');
  });

  it('region -> bounds and zoom', () => {
    const region = { latitude: 10, longitude: 20, latitudeDelta: 2, longitudeDelta: 4 };
    expect(regionToBounds(region)).toEqual({ west: 18, south: 9, east: 22, north: 11 });
    expect(regionToZoom(region)).toBe(6);
  });
});

describe('clusters', () => {
  const pin = (id: string, latitude: number, longitude: number) => ({
    id,
    name: id,
    address: '',
    latitude,
    longitude,
    status: 'available' as const,
    access: null,
    availableConnectors: null,
    totalConnectors: null,
  });
  const pins = [pin('a', 17.4, 78.4), pin('b', 17.4001, 78.4001), pin('far', 18.5, 79.5)];

  it('groups close pins when zoomed out and splits them when zoomed in', () => {
    const index = createClusterIndex(pins);

    const wide = mapItemsInRegion(index, {
      latitude: 17.9,
      longitude: 78.9,
      latitudeDelta: 3,
      longitudeDelta: 3,
    });
    expect(wide.filter(item => item.kind === 'cluster')).toHaveLength(1);
    expect(wide.filter(item => item.kind === 'pin').map(item => item.key)).toEqual(['pin-far']);

    const close = mapItemsInRegion(index, {
      latitude: 17.4,
      longitude: 78.4,
      latitudeDelta: 0.002,
      longitudeDelta: 0.002,
    });
    expect(close.map(item => item.key).sort()).toEqual(['pin-a', 'pin-b']);
  });

  it('a cluster tap zooms in past the clustering level of that group', () => {
    const index = createClusterIndex(pins);
    const [cluster] = mapItemsInRegion(index, {
      latitude: 17.4,
      longitude: 78.4,
      latitudeDelta: 1,
      longitudeDelta: 1,
    }).filter(item => item.kind === 'cluster');
    if (cluster?.kind !== 'cluster') throw new Error('expected a cluster');

    const region = clusterExpansionRegion(index, cluster.clusterId, cluster.coordinate);
    expect(region.longitudeDelta).toBeLessThan(1);
  });
});

describe('directions', () => {
  const point = { latitude: 17.42, longitude: 78.37 };

  it('opens the native maps app, with a Google Maps web fallback', () => {
    expect(directionsUrls(point, 'ios')).toEqual({
      app: 'maps://?daddr=17.42,78.37',
      web: 'https://www.google.com/maps/dir/?api=1&destination=17.42,78.37',
    });
    expect(directionsUrls(point, 'android').app).toBe('google.navigation:q=17.42,78.37');
  });
});

describe('withNearbyStatus', () => {
  const pin = {
    id: '7',
    name: 'Hub',
    address: '',
    latitude: 1,
    longitude: 2,
    status: 'unavailable' as const,
    access: null,
    availableConnectors: null,
    totalConnectors: null,
  };

  it('a pin takes the status of its nearby card, so both show the same colour', () => {
    const near = { ...toNearbyStation({ id: 7, stationLocation: { latitude: 1, longitude: 2 } })! };
    const [merged] = withNearbyStatus([pin], [{ ...near, status: 'available' }]);
    expect(merged.status).toBe('available');
  });

  it('a pin takes the connector counts of its nearby card', () => {
    const near = toNearbyStation({
      id: 7,
      availableConnectors: 2,
      totalConnectors: 6,
      stationLocation: { latitude: 1, longitude: 2 },
    })!;
    const [merged] = withNearbyStatus([pin], [near]);
    expect(merged.availableConnectors).toBe(2);
    expect(merged.totalConnectors).toBe(6);
  });

  it('a pin keeps its own count when the nearby card has none', () => {
    const near = toNearbyStation({ id: 7, stationLocation: { latitude: 1, longitude: 2 } })!;
    const [merged] = withNearbyStatus([{ ...pin, totalConnectors: 3 }], [near]);
    expect(merged.totalConnectors).toBe(3);
  });

  it('pins outside the nearby list keep their own status', () => {
    expect(withNearbyStatus([pin], [])).toEqual([pin]);
  });
});
