import { useCallback, useEffect, useRef, useState } from 'react';

import { useFocusEffect } from 'expo-router';

import type { Page } from './api';
import { useOnline } from './network';
import { sessionStore } from './session';

export type RequestState<T> = {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  refetch: () => Promise<void>;
};

type Settled<T> = { fn: () => Promise<T>; data: T | undefined; error: unknown };

// A load that failed while offline runs again once the connection is back.
const useRetryWhenOnline = (failed: boolean, refetch: () => Promise<void>) => {
  const online = useOnline();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (online === false) {
      wasOffline.current = true;
      return;
    }
    if (!online || !wasOffline.current) return;

    wasOffline.current = false;
    if (failed) void refetch();
  }, [online, failed, refetch]);
};

// Pass a useCallback. Responses after unmount or after a newer call are dropped.
export const useRequest = <T>(
  fn: () => Promise<T>,
  { enabled = true }: { enabled?: boolean } = {},
): RequestState<T> => {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [refetching, setRefetching] = useState(false);
  const latest = useRef(0);

  const settle = useCallback(
    async (id: number, alive: () => boolean) => {
      try {
        const data = await fn();
        if (alive() && id === latest.current) setSettled({ fn, data, error: null });
      } catch (error) {
        if (alive() && id === latest.current)
          setSettled(prev => ({ fn, data: prev?.fn === fn ? prev.data : undefined, error }));
      }
    },
    [fn],
  );

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void settle(++latest.current, () => alive);
    return () => {
      alive = false;
    };
  }, [enabled, settle]);

  const refetch = useCallback(async () => {
    const id = ++latest.current;
    setRefetching(true);
    await settle(id, () => true);
    if (id === latest.current) setRefetching(false);
  }, [settle]);

  const current = settled?.fn === fn ? settled : null;
  useRetryWhenOnline(enabled && Boolean(current?.error), refetch);

  return {
    data: current?.data,
    error: current?.error ?? null,
    loading: enabled && (!current || refetching),
    refetch,
  };
};

export type ActionState<A extends unknown[], R> = {
  run: (...args: A) => Promise<R>;
  isPending: boolean;
};

// Rethrows so the caller shows the error.
export const useAction = <A extends unknown[], R>(
  fn: (...args: A) => Promise<R>,
): ActionState<A, R> => {
  const [isPending, setPending] = useState(false);
  const run = useCallback(
    async (...args: A) => {
      setPending(true);
      try {
        return await fn(...args);
      } finally {
        setPending(false);
      }
    },
    [fn],
  );
  return { run, isPending };
};

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export type SessionData<T> = {
  data: T | null;
  status: LoadStatus;
  error: unknown;
  load: () => Promise<T>;
};

type SessionDataState<T> = Pick<SessionData<T>, 'data' | 'status' | 'error'>;

const EMPTY = { data: null, status: 'idle', error: null } as const;

// Cleared on every session change; late responses for the old session are dropped.
export const useSessionData = <T>(fetch: () => Promise<T>): SessionData<T> => {
  const [state, setState] = useState<SessionDataState<T>>(EMPTY);
  const generation = useRef(0);

  useEffect(
    () =>
      sessionStore.subscribe((next, prev) => {
        if (next.mode === prev.mode) return;
        generation.current++;
        setState(EMPTY);
      }),
    [],
  );

  const load = useCallback(async () => {
    const gen = generation.current;
    setState(s => ({ ...s, status: 'loading', error: null }));
    try {
      const data = await fetch();
      if (gen === generation.current) setState({ data, status: 'ready', error: null });
      return data;
    } catch (error) {
      if (gen === generation.current) setState(s => ({ ...s, status: 'error', error }));
      throw error;
    }
  }, [fetch]);

  return { ...state, load };
};

// Runs when the user comes back to a mounted screen, not on the first focus.
export const useRefocus = (onRefocus: () => void) => {
  const latest = useRef(onRefocus);
  const firstFocus = useRef(true);

  useEffect(() => {
    latest.current = onRefocus;
  }, [onRefocus]);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      latest.current();
    }, []),
  );
};

// Pull-to-refresh: one run at a time, and the spinner stops even when the reload fails.
export const useRefresh = (reload: () => Promise<unknown>) => {
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  };

  return { refreshing, refresh };
};

export type PageChunk<T> = { items: T[]; hasMore: boolean };

export const chunkOf = <T>(page: Page<T>): PageChunk<T> => ({
  items: page.items,
  hasMore: page.page < page.totalPages,
});

export type PagedRequestState<T> = {
  items: T[];
  // True once page 1 has loaded, even if it was empty.
  loaded: boolean;
  error: unknown;
  loading: boolean;
  hasMore: boolean;
  page: number;
  loadingMore: boolean;
  failedMore: boolean;
  refreshing: boolean;
  // Stable, so effects may depend on it.
  loadMore: () => Promise<void>;
  reload: () => Promise<void>;
  // Ignores a second pull while one runs.
  refresh: () => Promise<void>;
  retry: () => void;
};

type PagedOptions = {
  enabled?: boolean;
  onLoadMoreError?: (error: unknown) => void;
};

type MorePages<T> = { load: (page: number) => Promise<PageChunk<T>>; items: T[]; page: number };

// Pages shift while the user scrolls, so ids already listed are skipped.
function uniqueById<T extends { id: string | number }>(items: T[]): T[] {
  const seen = new Set<string | number>();
  return items.filter(item => (seen.has(item.id) ? false : (seen.add(item.id), true)));
}

// Pass a stable `loadPage`; a page that lands after a reload or new search is dropped.
export const usePagedRequest = <T extends { id: string | number }>(
  loadPage: (page: number) => Promise<PageChunk<T>>,
  { enabled = true, onLoadMoreError }: PagedOptions = {},
): PagedRequestState<T> => {
  const loadFirst = useCallback(() => loadPage(1), [loadPage]);
  const first = useRequest(loadFirst, { enabled });
  const { refetch } = first;
  const [more, setMore] = useState<(MorePages<T> & { hasMore: boolean }) | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failedMore, setFailedMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const generation = useRef(0);
  const inFlight = useRef(false);
  const latestLoad = useRef(loadPage);
  const onError = useRef(onLoadMoreError);
  const latestLoadNext = useRef<() => Promise<void>>(async () => {});

  const extra = more && more.load === loadPage ? more : null;
  const firstItems = first.data?.items ?? [];
  const items = extra ? uniqueById([...firstItems, ...extra.items]) : uniqueById(firstItems);
  const hasMore = extra ? extra.hasMore : (first.data?.hasMore ?? false);

  const loadNext = async () => {
    if (!first.data || inFlight.current || !hasMore) return;

    const run = generation.current;
    const load = loadPage;
    const page = (extra?.page ?? 1) + 1;
    const current = () => run === generation.current && load === latestLoad.current;
    inFlight.current = true;
    setLoadingMore(true);
    setFailedMore(false);
    try {
      const chunk = await load(page);
      if (!current()) return;
      setMore(prev => ({
        load,
        items: prev && prev.load === load ? [...prev.items, ...chunk.items] : chunk.items,
        page,
        hasMore: chunk.hasMore,
      }));
    } catch (error) {
      if (!current()) return;
      setFailedMore(true);
      onError.current?.(error);
    } finally {
      inFlight.current = false;
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    latestLoad.current = loadPage;
    onError.current = onLoadMoreError;
    latestLoadNext.current = loadNext;
  });

  const loadMore = useCallback(() => latestLoadNext.current(), []);

  const reload = useCallback(async () => {
    generation.current += 1;
    setMore(null);
    setFailedMore(false);
    await refetch();
  }, [refetch]);

  const refresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  };

  return {
    items,
    loaded: first.data !== undefined,
    error: first.error,
    loading: first.loading,
    hasMore,
    page: extra?.page ?? 1,
    loadingMore,
    failedMore,
    refreshing,
    loadMore,
    reload,
    refresh,
    retry: () => void refetch(),
  };
};
