import { useEffect, useState } from 'react';

import { chunkOf, usePagedRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { walletApi } from '../api/wallet.api';
import { HISTORY_COPY, HISTORY_PAGE_SIZE } from '../constants/wallet.constants';
import type { TransactionFilter } from '../types/wallet.types';
import { filterTransactions, groupByMonth } from '../utils/transactions';

const loadPage = async (page: number) =>
  chunkOf(await walletApi.getTransactions(page, HISTORY_PAGE_SIZE));

const showLoadMoreError = () => toast.error(HISTORY_COPY.loadMoreError);

// Wallet History: every transaction a page at a time, grouped by month, filtered on the device
// (the API has no type filter yet). A filter with nothing loaded keeps fetching pages.
export const useWalletHistory = () => {
  const list = usePagedRequest(loadPage, { onLoadMoreError: showLoadMoreError });
  const { loadMore } = list;
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const shown = filterTransactions(list.items, filter);

  // Credit or Debit may have nothing in the loaded pages yet; fetch on until some show up, but
  // not again after a page failed (the toast already said so).
  const needsMore =
    list.loaded && !shown.length && list.hasMore && !list.loadingMore && !list.failedMore;
  useEffect(() => {
    if (!needsMore) return;
    const timer = setTimeout(() => void loadMore(), 0);
    return () => clearTimeout(timer);
  }, [needsMore, list.page, loadMore]);

  const state = (() => {
    if (!list.loaded && !list.error) return 'loading' as const;
    if (list.error && !list.loaded) return 'error' as const;
    if (!shown.length && (!list.hasMore || list.failedMore)) return 'empty' as const;
    if (!shown.length) return 'loading' as const;
    return 'ready' as const;
  })();

  return {
    state,
    filter,
    sections: groupByMonth(shown),
    loadingMore: list.loadingMore,
    refreshing: list.refreshing,
    setFilter,
    loadMore,
    refresh: list.refresh,
    retry: list.retry,
  };
};
