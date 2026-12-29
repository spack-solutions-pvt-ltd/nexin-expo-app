import { useEffect } from 'react';
import { AppState } from 'react-native';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import type MapView from 'react-native-maps';

import { usePermissionBlocked } from '@/core/permissions';
import { MapScreen, useStationFilters } from '@/features/stations';
import { stationsApi } from '@/features/stations/api/stations.api';
import { useMapScreen } from '@/features/stations/hooks/useMapScreen';
import { clearStationCache } from '@/features/stations/utils/stationCache';
import { toast } from '@/shared/utils/toast';

import { renderWithApp } from '../helpers/render';

// Lets a test switch back to the tab, which stays mounted.
const mockFocus = new Set<() => void | (() => void)>();
const refocus = () => act(async () => mockFocus.forEach(effect => effect()));

jest.mock('@/core/log');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(() => {
      mockFocus.add(effect);
      const blur = effect();
      return () => {
        mockFocus.delete(effect);
        blur?.();
      };
    }, [effect]),
}));
// The closed sheet takes no taps on its cards, so tests open it the way a drag would.
let mockSheetChange: (index: number) => void = () => undefined;
const openSheet = () => act(async () => mockSheetChange(1));

jest.mock('@gorhom/bottom-sheet', () => {
  const mock = jest.requireActual('@gorhom/bottom-sheet/mock');
  const { createElement } = jest.requireActual('react');
  const MockSheet = (props: { children: unknown; onChange: (index: number) => void }) => {
    mockSheetChange = props.onChange;
    return createElement(mock.default, null, props.children);
  };
  return { __esModule: true, ...mock, default: MockSheet };
});
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: false })),
  getLastKnownPositionAsync: jest.fn(async () => ({
    coords: { latitude: 17.42, longitude: 78.37 },
  })),
  getCurrentPositionAsync: jest.fn(),
}));

const pin = (id: string, name: string, latitude: number, longitude: number) => ({
  id,
  name,
  address: `${name} Road`,
  latitude,
  longitude,
  status: 'available' as const,
  access: null,
  availableConnectors: null,
  totalConnectors: null,
});

const nearby = (id: string, name: string, latitude: number, longitude: number) => ({
  id,
  name,
  address: 'MG Road, Hyderabad',
  latitude,
  longitude,
  distanceKm: 1.2,
  access: null,
  availableConnectors: 2,
  totalConnectors: 4,
  connectorTypes: ['CCS2'],
  maxPowerKw: 60,
  pricePerKwhPaise: 1800,
  status: 'available' as const,
  lastUsedAt: null,
  open24x7: null,
  openingHours: null,
  connectorGroups: null,
});

jest.mock('@/features/stations/api/stations.api', () => ({
  ...jest.requireActual('@/features/stations/api/stations.api'),
  stationsApi: {
    getLocations: jest.fn(),
    getNearby: jest.fn(),
    getFavouriteIds: jest.fn(async () => []),
    setFavourite: jest.fn(async () => undefined),
    getDetails: jest.fn(() => new Promise(() => undefined)),
  },
}));

const getLocations = jest.mocked(stationsApi.getLocations);
const getNearby = jest.mocked(stationsApi.getNearby);

// Far enough apart that none of them cluster at the brand's default zoom.
const PINS = [
  pin('1', 'Hub One', 17.42, 78.37),
  pin('2', 'Hub Two', 17.44, 78.39),
  pin('3', 'Far Hub', 17.4, 78.355),
];
const NEARBY = [nearby('1', 'Hub One', 17.42, 78.37), nearby('2', 'Hub Two', 17.44, 78.39)];

type Permission = Awaited<ReturnType<typeof Location.getForegroundPermissionsAsync>>;
const permission = (granted: boolean, canAskAgain = true) =>
  ({ granted, canAskAgain }) as Permission;

// Location off: the screen's own check and the one made before asking both say no.
const locationOff = () =>
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(false));

describe('MapScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useStationFilters.getState().clear();
    getLocations.mockResolvedValue(PINS);
    getNearby.mockResolvedValue(NEARBY);
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(true));
  });

  it('location off: loads no nearby stations and offers to enable location', async () => {
    locationOff();
    await renderWithApp(<MapScreen />);

    expect(await screen.findByText('Location is off')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Enable location' })).toBeTruthy();
    expect(screen.getByLabelText('Hub One, Available')).toBeTruthy();
    await refocus();
    expect(getNearby).not.toHaveBeenCalled();
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('Enable location asks, then shows the stations around the user', async () => {
    locationOff();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce(permission(true));
    await renderWithApp(<MapScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Enable location' }));

    expect(await screen.findByLabelText('Hub One, 2/4 Free')).toBeTruthy();
    expect(screen.queryByText('Location is off')).toBeNull();
    expect(screen.getByRole('link', { name: 'View all' })).toBeTruthy();
    expect(getNearby).toHaveBeenCalledTimes(1);
    expect(getNearby).toHaveBeenCalledWith(
      { latitude: 17.42, longitude: 78.37 },
      expect.anything(),
      expect.anything(),
    );
  });

  it('location allowed in Settings: nearby stations load on coming back to the app', async () => {
    locationOff();
    await renderWithApp(<MapScreen />);
    await screen.findByText('Location is off');

    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission(true));
    await act(async () => {
      for (const [event, listener] of jest.mocked(AppState.addEventListener).mock.calls) {
        if (event === 'change') listener('active');
      }
    });

    expect(await screen.findByLabelText('Hub One, 2/4 Free')).toBeTruthy();
  });

  it('a failed location read offers Enable location instead of the brand region', async () => {
    jest.mocked(Location.getLastKnownPositionAsync).mockRejectedValueOnce(new Error('GPS off'));
    await renderWithApp(<MapScreen />);

    expect(await screen.findByRole('button', { name: 'Enable location' })).toBeTruthy();
    expect(getNearby).not.toHaveBeenCalled();
  });

  it('GPS off: coming back to the app does not read the location again', async () => {
    jest.mocked(Location.getLastKnownPositionAsync).mockRejectedValueOnce(new Error('GPS off'));
    await renderWithApp(<MapScreen />);
    await screen.findByText('Location is off');

    const reads = jest.mocked(Location.getLastKnownPositionAsync).mock.calls.length;
    await act(async () => {
      for (const [event, listener] of jest.mocked(AppState.addEventListener).mock.calls) {
        if (event === 'change') listener('active');
      }
    });

    expect(Location.getLastKnownPositionAsync).toHaveBeenCalledTimes(reads);
    expect(screen.getByText('Location is off')).toBeTruthy();
  });

  it('allowed but GPS off: Enable location ends on "Location is off", not on loading', async () => {
    locationOff();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce(permission(true));
    jest.mocked(Location.getLastKnownPositionAsync).mockRejectedValueOnce(new Error('GPS off'));
    await renderWithApp(<MapScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Enable location' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't find your location. Please try again."),
    );
    expect(screen.getByText('Location is off')).toBeTruthy();
    expect(getNearby).not.toHaveBeenCalled();
  });

  it('Retry with location off reloads the pins only', async () => {
    locationOff();
    getLocations.mockRejectedValueOnce(new Error('down'));
    await renderWithApp(<MapScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(getLocations).toHaveBeenCalledTimes(2));
    expect(getNearby).not.toHaveBeenCalled();
  });

  it('shows pins and the nearby sheet without asking for location', async () => {
    await renderWithApp(<MapScreen />);

    expect(
      await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Far Hub, Available')).toBeTruthy();
    expect(screen.getByRole('header', { name: '2 charging stations near you' })).toBeTruthy();
    expect(screen.getByLabelText('Hub Two, 2/4 Free')).toBeTruthy();

    await fireEvent.press(screen.getByRole('link', { name: 'View all' }));
    expect(router.navigate).toHaveBeenCalledWith('/(app)/(tabs)/stations');
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(getLocations).toHaveBeenCalledWith({
      minPowerKw: null,
      access: 'any',
      connectorTypes: [],
    });
  });

  it('location first: the map is usable at once, then pans to the fix and loads nearby once', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValueOnce({
      granted: true,
      canAskAgain: true,
    } as Awaited<ReturnType<typeof Location.getForegroundPermissionsAsync>>);
    let fix: (value: unknown) => void = () => undefined;
    jest
      .mocked(Location.getLastKnownPositionAsync)
      .mockImplementationOnce(() => new Promise(resolve => (fix = resolve)) as never);
    await renderWithApp(<MapScreen />);

    expect(await screen.findByLabelText('Finding your location')).toBeTruthy();
    expect(screen.getByTestId('station-map').props.minZoomLevel).toBeUndefined();
    expect(getNearby).not.toHaveBeenCalled();
    expect(screen.getByText('Finding stations around you')).toBeTruthy();

    await act(async () => fix({ coords: { latitude: 12.97, longitude: 77.59 } }));

    await waitFor(() => expect(screen.queryByLabelText('Finding your location')).toBeNull());
    await waitFor(() => expect(screen.queryByLabelText('Loading stations')).toBeNull());
    expect(getNearby).toHaveBeenCalledTimes(1);
    expect(getNearby).toHaveBeenCalledWith(
      { latitude: 12.97, longitude: 77.59 },
      expect.anything(),
      expect.anything(),
    );
  });

  it('no fix in time: the map stops waiting, but nearby never uses the brand region', async () => {
    jest.useFakeTimers();
    try {
      jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValueOnce({
        granted: true,
        canAskAgain: true,
      } as Awaited<ReturnType<typeof Location.getForegroundPermissionsAsync>>);
      jest
        .mocked(Location.getLastKnownPositionAsync)
        .mockImplementationOnce(() => new Promise(() => undefined) as never);
      await renderWithApp(<MapScreen />);
      expect(screen.getByLabelText('Finding your location')).toBeTruthy();

      expect(screen.getByTestId('station-map')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      expect(await screen.findByTestId('station-map')).toBeTruthy();
      expect(screen.getByText('Finding stations around you')).toBeTruthy();
      expect(screen.queryByText('Location is off')).toBeNull();
      expect(getNearby).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('switching back to the map reloads it, keeping the stations on screen meanwhile', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, 2/4 Free');
    expect(getLocations).toHaveBeenCalledTimes(1);
    expect(getNearby).toHaveBeenCalledTimes(1);

    let answer: (value: typeof NEARBY) => void = () => undefined;
    getNearby.mockImplementationOnce(() => new Promise(resolve => (answer = resolve)));
    await refocus();
    expect(getLocations).toHaveBeenCalledTimes(2);
    expect(getNearby).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText('Hub One, 2/4 Free')).toBeTruthy();

    await act(async () => answer([{ ...NEARBY[0]!, availableConnectors: 1 }, NEARBY[1]!]));
    expect(screen.getByLabelText('Hub One, 1/4 Free')).toBeTruthy();
  });

  it('the search pill opens the Stations tab with the search field focused', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await fireEvent.press(screen.getByLabelText('Search stations'));
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/(app)/(tabs)/stations',
      params: { focus: '1' },
    });
  });

  it('the info button opens the status guide sheet', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await fireEvent.press(screen.getByRole('button', { name: 'Status guide' }));
    expect(await screen.findByLabelText('Charging. Charging now')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('a pin outside the nearby list shows a full card at once; the card opens the station', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await fireEvent.press(screen.getByLabelText('Far Hub, Available'));
    expect(screen.queryByRole('button', { name: 'Directions to Far Hub' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Far Hub, Available' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/station/[stationId]',
      params: { stationId: '3' },
    });
  });

  it('pressing a pin outside the nearby list makes no details call', async () => {
    clearStationCache();
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await fireEvent.press(screen.getByLabelText('Far Hub, Available'));

    expect(screen.getByRole('button', { name: 'Far Hub, Available' })).toBeTruthy();
    expect(screen.getByText('Far Hub Road')).toBeTruthy();
    expect(stationsApi.getDetails).not.toHaveBeenCalled();
  });

  it('a pin in the nearby list floats its card above the sheet; the card opens the station', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await fireEvent.press(screen.getByLabelText('Hub Two, Available, 2 of 4 connectors available'));
    expect(screen.queryByText('View details')).toBeNull();
    expect(router.push).not.toHaveBeenCalled();

    // The floating card and the sheet's list card read the same; the card comes first.
    await fireEvent.press(screen.getAllByLabelText('Hub Two, 2/4 Free')[0]!);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/station/[stationId]',
      params: { stationId: '2' },
    });
  });

  it('a station in the sheet opens its details', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await openSheet();
    await fireEvent.press(screen.getByLabelText('Hub One, 2/4 Free'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/station/[stationId]',
      params: { stationId: '1' },
    });
  });

  it('a failed load shows a toast and Retry loads again', async () => {
    getLocations.mockRejectedValueOnce(new Error('down'));
    await renderWithApp(<MapScreen />);

    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(toast.error).toHaveBeenCalledWith("Couldn't load charging stations. Please try again.");

    await fireEvent.press(retry);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull());
    expect(getLocations).toHaveBeenCalledTimes(2);
  });

  it('my-location asks only on tap, and a denial explains how to turn it on', async () => {
    locationOff();
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await fireEvent.press(screen.getByRole('button', { name: 'Go to my location' }));

    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(usePermissionBlocked.getState().kind).toBe('location'));
    await act(async () => usePermissionBlocked.getState().close(false));
    expect(screen.getByRole('button', { name: 'Go to my location' })).not.toBeDisabled();
  });

  it('my-location moves the map once, even for the first fix', async () => {
    locationOff();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce(permission(true));
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValueOnce(null);
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValueOnce({
      coords: { latitude: 12.97, longitude: 77.59 },
    } as Awaited<ReturnType<typeof Location.getCurrentPositionAsync>>);

    const animateToRegion = jest.fn();
    let map: ReturnType<typeof useMapScreen> | undefined;
    const Probe = () => {
      const current = useMapScreen();
      useEffect(() => {
        current.mapRef.current = { animateToRegion } as unknown as MapView;
        map = current;
      });
      return null;
    };
    await renderWithApp(<Probe />);
    await waitFor(() => expect(map?.located).toBe(true));
    await act(async () => map?.onMapReady());

    await act(async () => map?.onLocate());
    expect(animateToRegion).toHaveBeenCalledTimes(1);
  });

  it('applied filters reload the map and show a count on the filter button', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available, 2 of 4 connectors available');

    await act(async () =>
      useStationFilters.getState().apply({ minPowerKw: 50, access: 'public', connectorTypes: [] }),
    );

    await waitFor(() =>
      expect(getLocations).toHaveBeenLastCalledWith({
        minPowerKw: 50,
        access: 'public',
        connectorTypes: [],
      }),
    );
    expect(screen.getByRole('button', { name: 'Filters, 2 active' })).toBeTruthy();
  });

  it('no stations nearby with filters on offers to clear them', async () => {
    useStationFilters.getState().apply({ minPowerKw: 120, access: 'any', connectorTypes: [] });
    getNearby.mockResolvedValue([]);
    await renderWithApp(<MapScreen />);

    await screen.findByRole('button', { name: 'Clear filters' });
    await openSheet();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear filters' }));
    expect(useStationFilters.getState().filters.minPowerKw).toBeNull();
  });
});
