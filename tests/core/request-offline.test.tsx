import { renderHook, screen, waitFor } from '@testing-library/react-native';
import { useNetInfo } from '@react-native-community/netinfo';

import { useRequest } from '@/core/request';
import { AppErrorState } from '@/shared/components';

import { renderWithApp } from '../helpers/render';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

type Net = { isConnected: boolean; isInternetReachable: boolean };
const ONLINE: Net = { isConnected: true, isInternetReachable: true };
const OFFLINE: Net = { isConnected: false, isInternetReachable: false };

const setNet = (net: Net) =>
  jest.mocked(useNetInfo).mockReturnValue(net as ReturnType<typeof useNetInfo>);

beforeEach(() => {
  jest.clearAllMocks();
  setNet(ONLINE);
});

describe('useRequest when the connection comes back', () => {
  it('reloads a load that failed while offline', async () => {
    setNet(OFFLINE);
    const load = jest.fn().mockRejectedValueOnce(new Error('Network Error')).mockResolvedValue(7);
    const hook = await renderHook(() => useRequest(load));
    await waitFor(() => expect(hook.result.current.error).toBeTruthy());

    setNet(ONLINE);
    await hook.rerender({});

    await waitFor(() => expect(hook.result.current.data).toBe(7));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('leaves a load that worked alone', async () => {
    setNet(OFFLINE);
    const load = jest.fn().mockResolvedValue(7);
    const hook = await renderHook(() => useRequest(load));
    await waitFor(() => expect(hook.result.current.data).toBe(7));

    setNet(ONLINE);
    await hook.rerender({});

    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('AppErrorState offline', () => {
  it('says the phone is offline instead of a generic error', async () => {
    setNet(OFFLINE);
    await renderWithApp(<AppErrorState message="Network Error" onRetry={jest.fn()} />);

    expect(screen.getByText("You're offline")).toBeTruthy();
    expect(screen.queryByText('Something went wrong')).toBeNull();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('shows the real error when online', async () => {
    await renderWithApp(<AppErrorState message="Server is down" />);

    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Server is down')).toBeTruthy();
  });
});
