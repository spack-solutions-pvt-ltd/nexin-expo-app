import { api, toPage, type Envelope, type Page } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';

import { toNotification } from '../mappers/notifications.mapper';
import type { AppNotification, NotificationDto } from '../types/notifications.types';

// TODO(backend): mark-as-read is unconfirmed, so reads stay on this device (OPEN_QUESTIONS #29).
export const notificationsApi = {
  getPage: async (page: number): Promise<Page<AppNotification>> => {
    const res = await api.get<Envelope<NotificationDto[] | null>>(ENDPOINTS.NOTIFICATIONS.LIST, {
      params: { page },
    });
    const result = toPage(res);
    return { ...result, items: result.items.map(toNotification) };
  },
};
