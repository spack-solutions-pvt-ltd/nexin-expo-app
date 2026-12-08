import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useFocusEffect } from 'expo-router';

import { usePagedRequest, useRefocus, type PageChunk } from '@/core/request';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

type Item = { id: string };
type Load = (page: number) => Promise<PageChunk<Item>>;

const items = (...ids: string[]): Item[] => ids.map(id => ({ id }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// page 1 resolves at once; later pages come from `later`, so a test decides when they land.
function pages(later: Record<number, Promise<PageChunk<Item>>> = {}) {
  return jest.fn(async (page: number) =>
    page === 1 ? { items: items('a', 'b'), hasMore: true } : later[page]!,
  );
}

async function render(loadPage: Load) {
  const onLoadMoreError = jest.fn();
  const hook = await renderHook(
    ({ load }: { load: Load }) => usePagedRequest<Item>(load, { onLoadMoreError }),
    { initialProps: { load: loadPage } },
  );
  await waitFor(() => expect(hook.result.current.loaded).toBe(true));
  return { ...hook, onLoadMoreError };
}

describe('usePagedRequest', () => {
  it('appends the next page and skips ids already listed', async () => {
    const loadPage = pages({ 2: Promise.resolve({ items: items('b', 'c'), hasMore: true }) });
    const { result } = await render(loadPage);

    await act(() => result.current.loadMore());

    expect(result.current.items.map(item => item.id)).toEqual(['a', 'b', 'c']);
    expect(result.current.page).toBe(2);
    expect(result.current.hasMore).toBe(true);
  });

  it('starts one load at a time however often the list asks', async () => {
    const page2 = deferred<PageChunk<Item>>();
    const loadPage = pages({ 2: page2.promise });
    const { result } = await render(loadPage);

    await act(async () => {
      void result.current.loadMore();
      void result.current.loadMore();
      void result.current.loadMore();
      page2.resolve({ items: items('c'), hasMore: true });
    });

    expect(loadPage).toHaveBeenCalledTimes(2);
    expect(loadPage).toHaveBeenLastCalledWith(2);
    expect(result.current.loadingMore).toBe(false);
  });

  it('drops a page that lands after a refresh', async () => {
    const page2 = deferred<PageChunk<Item>>();
    const { result } = await render(pages({ 2: page2.promise }));

    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.loadMore();
    });
    await act(() => result.current.refresh());
    await act(async () => {
      page2.resolve({ items: items('stale'), hasMore: false });
      await pending;
    });

    expect(result.current.items.map(item => item.id)).toEqual(['a', 'b']);
    expect(result.current.page).toBe(1);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.refreshing).toBe(false);
  });

  it('reports a failed page once and marks it, but not one from before a refresh', async () => {
    const page2 = deferred<PageChunk<Item>>();
    const page2Again = deferred<PageChunk<Item>>();
    const loadPage = jest
      .fn<Promise<PageChunk<Item>>, [number]>()
      .mockImplementation(async () => ({ items: items('a'), hasMore: true }))
      .mockImplementationOnce(async () => ({ items: items('a'), hasMore: true }))
      .mockImplementationOnce(() => page2.promise);
    const { result, onLoadMoreError } = await render(loadPage);

    // A failure from before the refresh is old news: no toast.
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.loadMore();
    });
    await act(() => result.current.refresh());
    await act(async () => {
      page2.reject(new Error('old'));
      await pending;
    });
    expect(onLoadMoreError).not.toHaveBeenCalled();
    expect(result.current.failedMore).toBe(false);

    loadPage.mockImplementationOnce(() => page2Again.promise);
    await act(async () => {
      const run = result.current.loadMore();
      page2Again.reject(new Error('down'));
      await run;
    });
    expect(onLoadMoreError).toHaveBeenCalledTimes(1);
    expect(onLoadMoreError).toHaveBeenCalledWith(new Error('down'));
    expect(result.current.failedMore).toBe(true);
    expect(result.current.loadingMore).toBe(false);
  });

  it('stops at the end of the list', async () => {
    const loadPage = pages({ 2: Promise.resolve({ items: items('c'), hasMore: false }) });
    const { result } = await render(loadPage);

    await act(() => result.current.loadMore());
    expect(result.current.hasMore).toBe(false);

    await act(() => result.current.loadMore());
    expect(loadPage).toHaveBeenCalledTimes(2);
    expect(result.current.items.map(item => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('starts clean for a new loader (a new search)', async () => {
    const loadPage = pages({ 2: Promise.resolve({ items: items('c'), hasMore: true }) });
    const { result, rerender } = await render(loadPage);
    await act(() => result.current.loadMore());

    const searched = jest.fn(async () => ({ items: items('x'), hasMore: false }));
    await rerender({ load: searched });

    await waitFor(() => expect(result.current.items.map(item => item.id)).toEqual(['x']));
    expect(result.current.page).toBe(1);
    expect(result.current.hasMore).toBe(false);
  });
});

describe('useRefocus', () => {
  it('skips the first focus and runs on every later one, with the latest callback', async () => {
    let focus = () => {};
    jest.mocked(useFocusEffect).mockImplementation(effect => {
      focus = () => void effect();
    });
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = await renderHook(({ run }: { run: () => void }) => useRefocus(run), {
      initialProps: { run: first },
    });

    await act(async () => focus());
    expect(first).not.toHaveBeenCalled();

    await act(async () => focus());
    expect(first).toHaveBeenCalledTimes(1);

    await rerender({ run: second });
    await act(async () => focus());
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });
});
