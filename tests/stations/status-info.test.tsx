import { fireEvent, screen } from '@testing-library/react-native';

import StatusInfoSheet from '@/features/stations/components/StatusInfoSheet';

import { renderWithApp } from '../helpers/render';

jest.mock('@gorhom/bottom-sheet', () => ({
  __esModule: true,
  ...jest.requireActual('@gorhom/bottom-sheet/mock'),
}));

const openSheet = () => renderWithApp(<StatusInfoSheet open onClose={jest.fn()} />);

describe('StatusInfoSheet', () => {
  it('opens on the connector statuses', async () => {
    await openSheet();

    expect(screen.getByText('Status guide')).toBeTruthy();
    for (const label of [
      'Available',
      'Preparing',
      'Charging',
      'Suspended EV',
      'Suspended EVSE',
      'Finishing',
      'Reserved',
      'Unavailable',
      'Faulted',
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByLabelText('Suspended EV. Paused by vehicle')).toBeTruthy();
    expect(screen.queryByText('Engaged')).toBeNull();
  });

  it('the Station tab lists the station statuses', async () => {
    await openSheet();
    await fireEvent.press(screen.getByRole('tab', { name: 'Station' }));

    for (const label of ['Not Available', 'Under Maintenance', 'Up-Coming']) {
      expect(await screen.findByText(label)).toBeTruthy();
    }
    expect(screen.queryByText('Reserved')).toBeNull();
    expect(screen.queryByText('Out of Service')).toBeNull();
  });

  it('the Type tab shows Public and Private', async () => {
    await openSheet();
    await fireEvent.press(screen.getByRole('tab', { name: 'Type' }));

    expect(await screen.findByLabelText('Public. Open to every driver')).toBeTruthy();
    expect(screen.getByLabelText('Private. Approved drivers only')).toBeTruthy();
  });
});
