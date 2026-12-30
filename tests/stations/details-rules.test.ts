import { toFavouriteIds, toStationDetails } from '@/features/stations/mappers/stations.mapper';
import type { Charger } from '@/features/stations/types/stations.types';
import {
  canStartCharging,
  batteryPercent,
  isOutOfService,
  timeLeft,
  sortChargers,
  statusInk,
  toConnectorStatus,
} from '@/features/stations/utils/connector';
import { mapsAppUrls } from '@/features/stations/utils/directions';
import { shareMessage } from '@/features/stations/utils/share';
import { buildTheme } from '@/shared/theme';

describe('toConnectorStatus (CruzeEV labels and colours)', () => {
  const { colors } = buildTheme('light');

  // [raw OCPP code, state, CruzeEV label, main colour, card tint]
  it.each([
    ['Available', 'available', 'Available', '#16A34A', '#22C55E'],
    ['Preparing', 'preparing', 'Preparing', '#0DD5E3', '#00C8D0'],
    ['Charging', 'charging', 'Charging', '#0DD5E3', '#00C8D0'],
    ['SuspendedEV', 'suspendedEv', 'Suspended EV', '#EAB308', '#FACC15'],
    ['SuspendedEVSE', 'suspendedEvse', 'Suspended EVSE', '#EAB308', '#FACC15'],
    ['Finishing', 'finishing', 'Finishing', '#16A34A', '#22C55E'],
    ['Reserved', 'reserved', 'Reserved', '#F59E0B', '#F59E0B'],
    ['Unavailable', 'unavailable', 'Unavailable', '#9CA3AF', '#9CA3AF'],
    ['Faulted', 'faulted', 'Faulted', '#9CA3AF', '#9CA3AF'],
    ['Faulted-DoorOpen', 'faulted', 'Faulted - Door Open', '#9CA3AF', '#9CA3AF'],
    ['Offline', 'offline', 'Offline', '#D32F2F', '#D32F2F'],
  ])('%s -> %s "%s"', (raw, state, label, main, tint) => {
    const status = toConnectorStatus(raw);
    expect(status).toEqual({ state, label });
    expect(colors.status.connector[status.state]).toEqual({ main, tint });
  });

  it('spelling and case do not matter', () => {
    expect(toConnectorStatus(' suspended_evse ').state).toBe('suspendedEvse');
    expect(toConnectorStatus('FAULTED').state).toBe('faulted');
  });

  it('a sub-status keeps its detail with the main colours, however it is written', () => {
    for (const raw of ['Faulted - Door Open', 'Faulted-DoorOpen', 'faulted:DoorOpen']) {
      expect(toConnectorStatus(raw)).toEqual({ state: 'faulted', label: 'Faulted - Door Open' });
    }
    expect(toConnectorStatus('Faulted -')).toEqual({ state: 'faulted', label: 'Faulted' });
  });

  it('text colour follows the dot colour family, the same on every screen', () => {
    expect(statusInk('available')).toBe('successText');
    expect(statusInk('charging')).toBe('accentText');
    expect(statusInk('finishing')).toBe('successText');
    expect(statusInk('preparing')).toBe('accentText');
    for (const s of ['suspendedEv', 'suspendedEvse'] as const) {
      expect(statusInk(s)).toBe('caution');
    }
    expect(statusInk('reserved')).toBe('warningText');
    expect(statusInk('unavailable')).toBe('textSecondary');
    expect(statusInk('faulted')).toBe('textSecondary');
    expect(statusInk('offline')).toBe('dangerText');
    for (const s of ['unavailable', 'offline'] as const) {
      expect(isOutOfService(s)).toBe(true);
    }
    expect(statusInk('unavailable')).toBe('textSecondary');
    expect(statusInk('faulted')).toBe('textSecondary');
    expect(statusInk('offline')).toBe('dangerText');
    expect(isOutOfService('charging')).toBe(false);
    expect(statusInk('unknown')).toBe('textSecondary');
  });

  it('unknown codes show their raw text in the unknown grey, never crash', () => {
    expect(toConnectorStatus('Exploded')).toEqual({ state: 'unknown', label: 'Exploded' });
    // Engaged is a station status and Power Loss is gone; as connector codes both are unknown.
    expect(toConnectorStatus('Engaged')).toEqual({ state: 'unknown', label: 'Engaged' });
    expect(toConnectorStatus('PowerLoss')).toEqual({ state: 'unknown', label: 'PowerLoss' });
    expect(toConnectorStatus(null)).toEqual({ state: 'unknown', label: 'Unknown' });
    expect(colors.status.connector.unknown).toEqual({ main: '#9CA3AF', tint: '#9CA3AF' });
  });

  it('only available and preparing connectors can start a session', () => {
    expect(canStartCharging('available')).toBe(true);
    expect(canStartCharging('preparing')).toBe(true);
    expect(canStartCharging('charging')).toBe(false);
    expect(canStartCharging('offline')).toBe(false);
  });
});

describe('toStationDetails', () => {
  it('Available with every listed connector busy is Unavailable', () => {
    const busy = {
      id: 3,
      status: 'Available',
      chargers: [{ id: 1, connectors: [{ id: 1, status: 'Charging' }] }],
    };
    expect(toStationDetails(busy).status).toBe('unavailable');
    expect(toStationDetails({ ...busy, chargers: [] }).status).toBe('available');
  });

  const dto = {
    id: 9,
    name: ' Hub ',
    status: 'Available',
    helpNumber: ' ',
    amenities: [{ name: 'Wifi' }, { name: '' }],
    stationMedia: [],
    stationLocation: { latitude: '17.4', longitude: 78.3, address: 'MG Road', city: 'Hyd' },
    chargers: [
      {
        id: 1,
        chargerId: 'CRZ_01',
        capacity: '60',
        powerType: 'dc',
        tariff: [{ price: '18' }],
        connectors: [
          { id: 11, connectorId: 1, portType: 'CCS2', status: 'Charging', currentSoc: 45 },
          { id: 12, connectorId: 2, portType: 'CCS2', status: 'Available' },
        ],
      },
      { id: 2, chargerId: 'CRZ_02', capacity: 22, powerType: 'AC', tariff: [], connectors: [] },
    ],
  };

  it('maps chargers with paise and keeps a charger without a tariff (the old app crashed)', () => {
    const station = toStationDetails(dto);

    expect(station).toMatchObject({
      id: '9',
      name: 'Hub',
      address: 'MG Road, Hyd',
      phone: null,
      amenities: ['Wifi'],
      imageUrls: [],
      status: 'available',
      rawStatus: 'Available',
      accessType: null,
    });
    expect(station.chargers[0]).toMatchObject({
      chargerId: 'CRZ_01',
      capacityKw: 60,
      powerType: 'DC',
      pricePerKwhPaise: 1800,
    });
    expect(station.chargers[0]?.connectors[0]).toMatchObject({
      connectorId: '1',
      state: 'charging',
      socPercent: 45,
      minutesToFull: null,
      minutesToSessionEnd: null,
    });
    expect(station.chargers[1]?.pricePerKwhPaise).toBeNull();
  });

  it('groups connectors under their own charger with the real ids from the API', () => {
    const station = toStationDetails({
      id: 19,
      status: 'Available',
      stationType: 'Public',
      stationLocation: { latitude: 17.39, longitude: 77.83 },
      chargers: [
        {
          id: 58,
          chargerId: 'CRZ_60kW_01',
          capacity: 60,
          powerType: 'DC',
          connectors: [
            { id: 164, connectorId: '1', portType: 'CCS2', status: 'Unavailable' },
            { id: 165, connectorId: '2', portType: 'CCS2', status: 'Charging' },
          ],
        },
        {
          id: 59,
          chargerId: 'CRZ_22kW_02',
          capacity: 22,
          powerType: 'AC',
          connectors: [{ id: 170, connectorId: '1', portType: 'Type 2', status: 'Available' }],
        },
      ],
    });

    expect(station.accessType).toBe('Public');
    expect(
      station.chargers.map(charger => ({
        id: charger.chargerId,
        connectors: charger.connectors.map(item => `${item.connectorId}:${item.label}`),
      })),
    ).toEqual([
      { id: 'CRZ_60kW_01', connectors: ['1:Unavailable', '2:Charging'] },
      { id: 'CRZ_22kW_02', connectors: ['1:Available'] },
    ]);
  });

  it('keeps only real image links, in order, and the station status as sent', () => {
    const station = toStationDetails({
      id: 1,
      status: 'Up-Coming',
      stationLocation: { latitude: 1, longitude: 2 },
      stationMedia: [
        { url: 'https://cdn.example/a.jpg' },
        { url: '' },
        { url: 'not a url' },
        { url: null },
        { url: 'https://cdn.example/b.jpg' },
      ],
    });

    expect(station.imageUrls).toEqual(['https://cdn.example/a.jpg', 'https://cdn.example/b.jpg']);
    expect(station.rawStatus).toBe('Up-Coming');
    expect(station.status).toBe('upcoming');
  });

  it('free connectors win over a "Not Available" station', () => {
    const withConnector = (status: string) =>
      toStationDetails({
        id: 11,
        status: 'Not Available',
        chargers: [{ id: 36, connectors: [{ id: 89, connectorId: '1', status }] }],
      });

    expect(withConnector('Available')).toMatchObject({ status: 'available', rawStatus: '' });
    expect(withConnector('Unavailable')).toMatchObject({
      status: 'unavailable',
      rawStatus: 'Not Available',
    });
  });

  it('favourite ids are strings and skip rows without one', () => {
    expect(toFavouriteIds([{ stationId: 9 }, { stationId: null }, { stationId: '12' }])).toEqual([
      '9',
      '12',
    ]);
  });
});

describe('chargers', () => {
  const charger = (id: string, states: string[]): Charger => ({
    id,
    chargerId: id,
    capacityKw: 60,
    powerType: 'DC',
    pricePerKwhPaise: 1800,
    connectors: states.map((state, index) => ({
      id: `${id}-${index}`,
      connectorId: String(index + 1),
      portType: 'CCS2',
      ...toConnectorStatus(state),
      socPercent: null,
      minutesToFull: null,
      minutesToSessionEnd: null,
    })),
  });

  it('chargers with a free connector come first, otherwise server order', () => {
    const sorted = sortChargers([
      charger('busy', ['Charging']),
      charger('free', ['Available']),
      charger('down', ['Faulted']),
    ]);
    expect(sorted.map(item => item.id)).toEqual(['free', 'busy', 'down']);
  });

  it('battery shows on a charging connector', () => {
    const base = charger('c', ['Charging']).connectors[0]!;
    expect(batteryPercent({ ...base, socPercent: 45 })).toBe(45);
    expect(batteryPercent({ ...base, socPercent: 100 })).toBe(100);
    expect(batteryPercent({ ...base, socPercent: 64.6 })).toBe(65);
  });

  it('battery hides when not charging, missing, 0 (unknown) or out of range', () => {
    const base = charger('c', ['Charging']).connectors[0]!;
    expect(batteryPercent(base)).toBeNull();
    expect(batteryPercent({ ...base, socPercent: 0 })).toBeNull();
    expect(batteryPercent({ ...base, socPercent: -3 })).toBeNull();
    expect(batteryPercent({ ...base, socPercent: 140 })).toBeNull();
    expect(batteryPercent({ ...base, socPercent: Number.NaN })).toBeNull();
    expect(batteryPercent({ ...base, state: 'available', socPercent: 45 })).toBeNull();
    expect(batteryPercent({ ...base, state: 'suspendedEv', socPercent: 45 })).toBeNull();
  });

  it('time left reads in hours and minutes and drops nonsense', () => {
    const base = charger('c', ['Charging']).connectors[0]!;
    expect(timeLeft({ ...base, minutesToFull: 30 })).toBe('ETA 30 min');
    expect(timeLeft({ ...base, minutesToFull: 95 })).toBe('ETA 1 h 35 min');
    expect(timeLeft({ ...base, minutesToFull: 2237400 })).toBeNull();
    expect(timeLeft(base)).toBeNull();
  });

  it('time left shows whichever ends first: a full battery or the session', () => {
    const base = charger('c', ['Charging']).connectors[0]!;
    expect(timeLeft({ ...base, minutesToFull: 1, minutesToSessionEnd: 93 })).toBe('ETA 1 min');
    expect(timeLeft({ ...base, minutesToFull: 93, minutesToSessionEnd: 20 })).toBe('ETA 20 min');
    expect(timeLeft({ ...base, minutesToFull: null, minutesToSessionEnd: 75 })).toBe(
      'ETA 1 h 15 min',
    );
    expect(timeLeft({ ...base, minutesToFull: 40, minutesToSessionEnd: 2237400 })).toBe(
      'ETA 40 min',
    );
    expect(timeLeft({ ...base, minutesToFull: 30, minutesToSessionEnd: 30 })).toBe('ETA 30 min');
  });

  it('time left hides when the connector is not charging', () => {
    const base = charger('c', ['Available']).connectors[0]!;
    expect(timeLeft({ ...base, minutesToFull: 30, minutesToSessionEnd: 10 })).toBeNull();
  });
});

describe('share and directions', () => {
  const station = toStationDetails({
    id: 9,
    name: 'Hub',
    stationLocation: { latitude: 17.4, longitude: 78.3, address: 'MG Road' },
  });

  it("share text uses this brand's links, never another client's", () => {
    const message = shareMessage(station, {
      appUrl: 'cruzeev://station/9',
      webDomain: 'cruzeev.com',
    });
    expect(message).toContain('Open in app: cruzeev://station/9');
    expect(message).toContain('View online: https://cruzeev.com/station/9');
    expect(message).toContain('query=17.4,78.3');
    expect(message).not.toContain('lekha');

    expect(shareMessage(station, { appUrl: 'x://station/9', webDomain: null })).not.toContain(
      'View online',
    );
  });

  it('maps apps and the web fallback point at the station', () => {
    expect(mapsAppUrls(station)).toEqual({
      apple: 'maps://?daddr=17.4,78.3',
      googleIos: 'comgooglemaps://?daddr=17.4,78.3&directionsmode=driving',
      googleAndroid: 'google.navigation:q=17.4,78.3',
      web: 'https://www.google.com/maps/dir/?api=1&destination=17.4,78.3',
    });
  });
});
