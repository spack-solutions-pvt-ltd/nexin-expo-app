import { StyleSheet, View } from 'react-native';

import { BellOff, Filter, ListFilter } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppEmptyState, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import NotificationCard from './NotificationCard';

import { radius, space } from '@/shared/theme';

import { brand } from '@/core/config';
import { listRiseIn } from '@/shared/utils/motion';

import { KIND_LABEL, NOTIFICATIONS_COPY } from '../constants/notifications.constants';
import type { AppNotification, NotificationFilter } from '../types/notifications.types';
import { formatDay, formatWhen, type DayGroup } from '../utils/notifications';

type NotificationListProps = {
  loading: boolean;
  failed: boolean;
  errorMessage: string;
  empty: boolean;
  filter: NotificationFilter;
  groups: DayGroup[];
  isOpen: (item: AppNotification) => boolean;
  onPress: (item: AppNotification) => void;
  onRetry: () => void;
  onShowAll: () => void;
};

const SKELETONS = 5;

const dayLabel = (group: DayGroup) => {
  if (group.day === 'today') return NOTIFICATIONS_COPY.today;
  if (group.day === 'yesterday') return NOTIFICATIONS_COPY.yesterday;
  return formatDay(group.date, brand.locale);
};

// The notifications under day labels, or the loading, error or empty state in their place.
const NotificationList = ({
  loading,
  failed,
  errorMessage,
  empty,
  filter,
  groups,
  isOpen,
  onPress,
  onRetry,
  onShowAll,
}: NotificationListProps) => {
  if (loading) {
    return (
      <View testID="notifications-loading" style={styles.gap}>
        {Array.from({ length: SKELETONS }, (_, index) => (
          <AppSkeleton key={index} height={space[12] * 2} radius={radius.card} />
        ))}
      </View>
    );
  }

  if (failed) {
    return (
      <AppErrorState
        title={NOTIFICATIONS_COPY.loadError}
        message={errorMessage}
        onRetry={onRetry}
        retryLabel={NOTIFICATIONS_COPY.retry}
      />
    );
  }

  if (empty && filter !== 'all') {
    return (
      <AppEmptyState
        icon={Filter}
        title={NOTIFICATIONS_COPY.emptyFiltered(KIND_LABEL[filter])}
        description={NOTIFICATIONS_COPY.emptyFilteredBody}
        actionLabel={NOTIFICATIONS_COPY.showAll}
        actionIcon={ListFilter}
        onAction={onShowAll}
      />
    );
  }

  if (empty) {
    return (
      <AppEmptyState
        icon={BellOff}
        title={NOTIFICATIONS_COPY.emptyTitle}
        description={NOTIFICATIONS_COPY.emptyBody}
      />
    );
  }

  const now = new Date();
  // One running count across the groups, so the rise-in staggers down the whole list.
  let row = 0;
  return (
    <>
      {groups.map(group => (
        <View key={group.key} style={styles.gap}>
          {dayLabel(group) ? (
            <AppText
              variant="caption"
              tone="secondary"
              accessibilityRole="header"
              style={styles.overline}
            >
              {dayLabel(group)}
            </AppText>
          ) : null}
          {group.items.map(item => (
            <Animated.View key={item.id} entering={listRiseIn(++row)}>
              <NotificationCard
                item={item}
                when={formatWhen(item.createdAt, now, brand.locale, NOTIFICATIONS_COPY)}
                open={isOpen(item)}
                onPress={() => onPress(item)}
              />
            </Animated.View>
          ))}
        </View>
      ))}
    </>
  );
};

export default NotificationList;

const styles = StyleSheet.create({
  gap: { gap: space[2] },
  overline: { textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: space[1] },
});
