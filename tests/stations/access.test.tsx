import { screen } from '@testing-library/react-native';

import { AccessBadge } from '@/features/stations';
import { toNearbyStation, toStationPin } from '@/features/stations/api/stations.api';
import { toStationAccess } from '@/features/stations/utils/access';

import { renderWithApp } from '../helpers/render';

describe('toStationAccess', () => {
  it('reads Public and Private whatever the case or spacing', () => {
    expect(toStationAccess('Public')).toBe('public');
    expect(toStationAccess(' PRIVATE ')).toBe('private');
  });

  it('anything else shows no badge', () => {
    expect(toStationAccess('Semi-public')).toBeNull();
    expect(toStationAccess('')).toBeNull();
    expect(toStationAccess(null)).toBeNull();
    expect(toStationAccess(undefined)).toBeNull();
  });

  it('map pins and nearby cards carry it from stationType', () => {
    const place = { stationLocation: { latitude: 1, longitude: 2 } };
    expect(toStationPin({ id: 1, stationType: 'Private', ...place })?.access).toBe('private');
    expect(toNearbyStation({ id: 1, stationType: 'Public', ...place })?.access).toBe('public');
    expect(toNearbyStation({ id: 1, ...place })?.access).toBeNull();
  });
});

describe('AccessBadge', () => {
  it('shows the label for a known type', async () => {
    await renderWithApp(<AccessBadge access="public" />);
    expect(screen.getByText('Public')).toBeTruthy();
  });

  it('renders nothing without a type', async () => {
    await renderWithApp(<AccessBadge access={null} />);
    expect(screen.queryByText('Public')).toBeNull();
    expect(screen.queryByText('Private')).toBeNull();
  });
});
