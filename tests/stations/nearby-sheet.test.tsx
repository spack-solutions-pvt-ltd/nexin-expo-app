import { StyleSheet } from 'react-native';

import { act, screen } from '@testing-library/react-native';

import NearbySheet, { NEARBY_SHEET_PEEK } from '@/features/stations/components/NearbySheet';

import { renderWithApp } from '../helpers/render';

type SheetProps = {
  children: React.ReactNode;
  snapPoints: (number | string)[];
  bottomInset?: number;
  onChange: (index: number) => void;
};

let mockSheet: SheetProps;

jest.mock('@/core/log');
jest.mock('@gorhom/bottom-sheet', () => {
  const mock = jest.requireActual('@gorhom/bottom-sheet/mock');
  const { createElement } = jest.requireActual('react');
  const MockSheet = (props: SheetProps) => {
    mockSheet = props;
    return createElement(mock.default, null, props.children);
  };
  return { __esModule: true, ...mock, default: MockSheet };
});

const TAB_BAR = 102;
const TOP = 113;

const show = (props: Partial<React.ComponentProps<typeof NearbySheet>> = {}) => {
  const onExpand = jest.fn();
  return renderWithApp(
    <NearbySheet
      stations={[]}
      loading={false}
      locationOff={false}
      hasFilters={false}
      collapsed={false}
      topInset={TOP}
      tabBarHeight={TAB_BAR}
      onExpand={onExpand}
      onPressStation={jest.fn()}
      onDirections={jest.fn()}
      onViewAll={jest.fn()}
      onEnableLocation={jest.fn()}
      onClearFilters={jest.fn()}
      {...props}
    />,
  ).then(() => ({ onExpand }));
};

describe('NearbySheet', () => {
  it('runs under the tab bar: the smallest size is the header plus the tab bar', async () => {
    await show();

    expect(mockSheet.bottomInset).toBeUndefined();
    expect(mockSheet.snapPoints[0]).toBe(NEARBY_SHEET_PEEK + TAB_BAR);
    expect(mockSheet.snapPoints[2]).toBe('100%');
  });

  it('a tall tab bar on a short screen never makes half open smaller than closed', async () => {
    // Resume charging bar, large font and Android button navigation; the test screen is 844 high.
    await show({ tabBarHeight: 210, topInset: 844 - 550 });

    const [closed, half] = mockSheet.snapPoints as number[];
    expect(half).toBeGreaterThan(closed!);
  });

  it('the last card can scroll above the tab bar', async () => {
    await show();

    const list = screen.getByTestId('nearby-list');
    expect(StyleSheet.flatten(list.props.contentContainerStyle).paddingBottom).toBeGreaterThan(
      TAB_BAR,
    );
  });

  it('closed, the hidden cards take no taps; open, they do', async () => {
    const { onExpand } = await show();
    expect(screen.getByTestId('nearby-cards').props.pointerEvents).toBe('none');

    await act(async () => mockSheet.onChange(1));
    expect(screen.getByTestId('nearby-cards').props.pointerEvents).toBe('auto');
    expect(onExpand).toHaveBeenCalledTimes(1);

    await act(async () => mockSheet.onChange(0));
    expect(screen.getByTestId('nearby-cards').props.pointerEvents).toBe('none');
    expect(onExpand).toHaveBeenCalledTimes(1);
  });

  it('location off: the heading shows no count and the button enables location', async () => {
    await show({ locationOff: true });
    expect(screen.getByRole('header', { name: 'Charging stations near you' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Enable location' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'View all' })).toBeNull();
  });

  it('the heading counts the stations, and has its own loading text', async () => {
    await show();
    expect(screen.getByRole('header', { name: '0 charging stations near you' })).toBeTruthy();

    await screen.unmount();
    await show({ loading: true });
    expect(screen.getByRole('header', { name: 'Finding stations around you' })).toBeTruthy();
  });
});
