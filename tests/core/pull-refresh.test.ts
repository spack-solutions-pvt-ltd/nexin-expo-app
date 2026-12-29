import { act, renderHook } from '@testing-library/react-native';

import { useRefresh } from '@/core/request';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

function deferred() {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useRefresh', () => {
  it('shows the spinner while the reload runs and ignores a second pull', async () => {
    const run = deferred();
    const reload = jest.fn(() => run.promise);
    const { result } = await renderHook(() => useRefresh(reload));

    let first!: Promise<void>;
    await act(async () => {
      first = result.current.refresh();
    });
    expect(result.current.refreshing).toBe(true);

    await act(async () => {
      await result.current.refresh();
    });
    expect(reload).toHaveBeenCalledTimes(1);

    await act(async () => {
      run.resolve();
      await first;
    });
    expect(result.current.refreshing).toBe(false);
  });

  it('stops the spinner when the reload fails', async () => {
    const run = deferred();
    const { result } = await renderHook(() => useRefresh(() => run.promise));

    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.refresh();
    });

    await act(async () => {
      run.reject(new Error('offline'));
      await pending.catch(() => undefined);
    });
    expect(result.current.refreshing).toBe(false);
  });
});
