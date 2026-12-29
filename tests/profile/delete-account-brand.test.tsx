import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';
import type { ReactNode } from 'react';
import { Linking } from 'react-native';

import { DIALOG_CLOSE_FALLBACK_MS } from '@/features/profile/constants/profile.constants';
import { useDeleteAccount } from '@/features/profile/hooks/useDeleteAccount';
import { toast } from '@/shared/utils/toast';

import { AppProviders } from '../helpers/render';

// Each test plays a different white-label client.
const mockBrand: { deleteAccountUrl?: string } = {};

jest.mock('@/core/log');
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({})),
  dismissBrowser: jest.fn(async () => ({})),
}));
jest.mock('@/core/config', () => {
  const actual = jest.requireActual('@/core/config');
  return {
    ...actual,
    brand: new Proxy(actual.brand, {
      get: (target, key) =>
        key === 'deleteAccountUrl'
          ? mockBrand.deleteAccountUrl
          : target[key as keyof typeof target],
    }),
  };
});

const openBrowser = jest.mocked(WebBrowser.openBrowserAsync);
const wrapper = ({ children }: { children: ReactNode }) => <AppProviders>{children}</AppProviders>;

const confirmDelete = async () => {
  const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
  await act(async () => result.current.ask());
  await act(async () => result.current.confirm());
  await act(async () => result.current.closed());
  return result;
};

describe('Delete Account per brand', () => {
  it('opens the page only once the dialog is gone, and ignores a second tap', async () => {
    mockBrand.deleteAccountUrl = 'https://voltcharge.example/delete-account';
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
    await act(async () => result.current.ask());
    await act(async () => {
      result.current.confirm();
      result.current.confirm();
    });

    expect(result.current.open).toBe(false);
    expect(openBrowser).not.toHaveBeenCalled();
    await act(async () => result.current.closed());
    await act(async () => result.current.closed());
    expect(openBrowser).toHaveBeenCalledTimes(1);
  });

  it('still opens the page if the dialog never reports that it closed', async () => {
    mockBrand.deleteAccountUrl = 'https://voltcharge.example/delete-account';
    jest.useFakeTimers();
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
    await act(async () => result.current.ask());
    await act(async () => result.current.confirm());

    await act(async () => jest.advanceTimersByTime(DIALOG_CLOSE_FALLBACK_MS));
    expect(openBrowser).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('Cancel closes the dialog and opens nothing, now or later', async () => {
    mockBrand.deleteAccountUrl = 'https://voltcharge.example/delete-account';
    jest.useFakeTimers();
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
    await act(async () => result.current.ask());
    expect(result.current.open).toBe(true);
    await act(async () => result.current.cancel());
    await act(async () => result.current.closed());
    await act(async () => jest.advanceTimersByTime(DIALOG_CLOSE_FALLBACK_MS * 2));

    expect(result.current.open).toBe(false);
    expect(openBrowser).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  beforeEach(() => jest.clearAllMocks());

  it("opens the current brand's own deletion page", async () => {
    mockBrand.deleteAccountUrl = 'https://voltcharge.example/delete-account';
    await confirmDelete();

    await waitFor(() =>
      expect(openBrowser).toHaveBeenCalledWith('https://voltcharge.example/delete-account', {
        createTask: false,
      }),
    );
    expect(JSON.stringify(openBrowser.mock.calls)).not.toContain('cruzeev');
  });

  it('says so when the page cannot be opened', async () => {
    mockBrand.deleteAccountUrl = 'https://voltcharge.example/delete-account';
    openBrowser.mockRejectedValueOnce(new Error('no browser'));
    openBrowser.mockRejectedValueOnce(new Error('no browser'));
    await confirmDelete();

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unable to open link'));
  });

  it('a brand without a page offers support instead, never cruzeev.in', async () => {
    mockBrand.deleteAccountUrl = undefined;
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    const result = await confirmDelete();

    expect(result.current.confirmLabel).toBe('Contact support');
    const opened = JSON.stringify([...openBrowser.mock.calls, ...openURL.mock.calls]);
    expect(opened).not.toContain('cruzeev');
    openURL.mockRestore();
  });
});
