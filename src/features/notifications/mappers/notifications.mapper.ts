import { KIND_LABEL, NOTIFICATIONS_COPY } from '../constants/notifications.constants';
import type { AppNotification, NotificationDto } from '../types/notifications.types';
import { toKind } from '../utils/notifications';

const text = (v: string | null | undefined) => v?.trim() ?? '';

export const toNotification = (dto: NotificationDto): AppNotification => {
  const kind = toKind(dto.type);
  return {
    id: String(dto.id),
    kind,
    title: text(dto.title) || KIND_LABEL[kind] || NOTIFICATIONS_COPY.fallbackTitle,
    message: text(dto.message),
    createdAt: dto.createdAt?.trim() || null,
    read: dto.isRead === true,
  };
};
