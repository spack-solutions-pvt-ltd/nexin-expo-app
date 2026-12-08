import { useEffect, useState } from 'react';

import { getErrorMessage } from '@/core/api';
import { chunkOf, usePagedRequest, useRefocus } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { notificationsApi } from '../api/notifications.api';
import { NOTIFICATION_FILTERS, NOTIFICATIONS_COPY } from '../constants/notifications.constants';
import type { AppNotification, NotificationFilter } from '../types/notifications.types';
import { countByFilter, filterNotifications, groupByDay } from '../utils/notifications';

const loadPage = async (page: number) => chunkOf(await notificationsApi.getPage(page));

const showLoadMoreError = () => toast.error(NOTIFICATIONS_COPY.loadMoreError);

// Pages of notifications with category filters on the device, grouped by day. Opening one marks
// it read on this device and shows the whole message; coming back refreshes the list.
export const useNotifications = () => {
  const list = usePagedRequest(loadPage, { onLoadMoreError: showLoadMoreError });
  const { loadMore } = list;
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [read, setRead] = useState<string[]>([]);
  const [open, setOpen] = useState<string[]>([]);

  useRefocus(list.reload);

  const all = list.items.map(item => (read.includes(item.id) ? { ...item, read: true } : item));
  const shown = filterNotifications(all, filter);

  // A category may have nothing in the loaded pages yet; fetch on until some show up.
  const needsMore =
    list.loaded && !shown.length && list.hasMore && !list.loadingMore && !list.failedMore;
  useEffect(() => {
    if (!needsMore) return;
    const timer = setTimeout(() => void loadMore(), 0);
    return () => clearTimeout(timer);
  }, [needsMore, list.page, loadMore]);

  return {
    filter,
    setFilter,
    filters: NOTIFICATION_FILTERS.map(value => ({ value, count: countByFilter(all, value) })),
    unread: all.filter(item => !item.read).length,
    groups: groupByDay(shown, new Date()),
    loading: !list.loaded && list.loading,
    failed: !list.loaded && !list.loading && !!list.error,
    errorMessage: getErrorMessage(list.error),
    empty: list.loaded && shown.length === 0 && (!list.hasMore || list.failedMore),
    loadingMore: list.loadingMore || needsMore,
    loadMore: () => void loadMore(),
    refreshing: list.refreshing,
    refresh: () => void list.refresh(),
    retry: list.retry,
    isOpen: (item: AppNotification) => open.includes(item.id),
    press: (item: AppNotification) => {
      setRead(current => (current.includes(item.id) ? current : [...current, item.id]));
      setOpen(current =>
        current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id],
      );
    },
  };
};
