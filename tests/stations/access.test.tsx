import { screen } from '@testing-library/react-native';

import { AccessBadge } from '@/features/stations';
import { toNearbyStation, toStationPin } from '@/features/stations/mappers/stations.mapper';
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
  it('is icon only, with the type as its label', async () => {
    await renderWithApp(<AccessBadge access="public" />);
    expect(screen.getByLabelText('Public')).toBeTruthy();
    expect(screen.queryByText('Public')).toBeNull();
  });

  it('renders nothing without a type', async () => {
    await renderWithApp(<AccessBadge access={null} />);
    expect(screen.queryByLabelText('Public')).toBeNull();
    expect(screen.queryByLabelText('Private')).toBeNull();
  });
});
