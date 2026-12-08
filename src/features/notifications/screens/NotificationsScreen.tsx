import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFade, AppPageHeader, AppSkeleton } from '@/shared/components';

import FilterChips from '../components/FilterChips';
import NotificationList from '../components/NotificationList';

import { useTheme } from '@/shared/theme';

import { NOTIFICATIONS_COPY, NOTIFICATIONS_HREF } from '../constants/notifications.constants';
import { useNotifications } from '../hooks/useNotifications';

// How close to the bottom (in points) before the next page loads.
const LOAD_MORE_OFFSET = 400;

// Notifications (BLUEPRINT E8): category pills (All, Offers, New Station, Maintenance,
// Customer Support, Information), grouped by day, unread ones highlighted; tap to read in full.
const NotificationsScreen = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const list = useNotifications();

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <View pointerEvents="none" style={[styles.wash, { height: insets.top + t.space[12] * 4 }]}>
        <AppFade id="notifications-wash" color={t.colors.accent} from={0.22} to={0} top />
      </View>

      <ScrollView
        testID="notifications-scroll"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={200}
        onScroll={({ nativeEvent: e }) => {
          if (
            e.layoutMeasurement.height + e.contentOffset.y >=
            e.contentSize.height - LOAD_MORE_OFFSET
          ) {
            list.loadMore();
          }
        }}
        contentContainerStyle={{
          flexGrow: 1,
          gap: t.space[4],
          paddingTop: insets.top + t.space[2],
          paddingHorizontal: t.layout.screenPadding,
          paddingBottom: Math.max(insets.bottom, t.space[4]) + t.space[4],
        }}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={list.refresh}
            tintColor={t.colors.accentText}
            progressViewOffset={insets.top}
          />
        }
      >
        <View style={{ gap: t.space[3] }}>
          <AppPageHeader
            title={NOTIFICATIONS_COPY.title}
            subtitle={
              list.unread ? NOTIFICATIONS_COPY.unread(list.unread) : NOTIFICATIONS_COPY.caughtUp
            }
            fallbackHref={NOTIFICATIONS_HREF.profile}
          />
          <FilterChips filters={list.filters} value={list.filter} onChange={list.setFilter} />
        </View>

        <NotificationList
          loading={list.loading}
          failed={list.failed}
          errorMessage={list.errorMessage}
          empty={list.empty}
          filter={list.filter}
          groups={list.groups}
          isOpen={list.isOpen}
          onPress={list.press}
          onRetry={list.retry}
          onShowAll={() => list.setFilter('all')}
        />

        {list.loadingMore ? <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} /> : null}
      </ScrollView>
    </View>
  );
};

export default NotificationsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
