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
      'Finishing',
      'Engaged',
      'Unavailable',
      'Faulted',
      'Power Loss',
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    for (const label of ['Suspended EV', 'Suspended EVSE', 'Reserved']) {
      expect(screen.queryByText(label)).toBeNull();
    }
    expect(screen.getByLabelText('Power Loss. No power supply')).toBeTruthy();
  });

  it('the Station tab lists the station statuses', async () => {
    await openSheet();
    await fireEvent.press(screen.getByRole('tab', { name: 'Station' }));

    for (const label of ['Not Available', 'Under Maintenance', 'Up-Coming']) {
      expect(await screen.findByText(label)).toBeTruthy();
    }
    expect(screen.getByLabelText('2/4 Free. 2 of 4 connectors free')).toBeTruthy();
    expect(screen.getByLabelText('4/4 Engaged. All 4 connectors in use')).toBeTruthy();
    expect(screen.queryByText('Reserved')).toBeNull();
    expect(screen.queryByText('Out of Service')).toBeNull();
  });

  it('the Type tab shows Public and Private', async () => {
    await openSheet();
    await fireEvent.press(screen.getByRole('tab', { name: 'Type' }));

    expect(await screen.findByText('Public station')).toBeTruthy();
    expect(screen.getByText('Private station')).toBeTruthy();
    expect(screen.getByText('Anyone can charge here.')).toBeTruthy();
    expect(screen.getByText('Restricted access. Not open to the public.')).toBeTruthy();
    expect(screen.getByLabelText('Public')).toBeTruthy();
    expect(screen.getByLabelText('Private')).toBeTruthy();
  });
});
