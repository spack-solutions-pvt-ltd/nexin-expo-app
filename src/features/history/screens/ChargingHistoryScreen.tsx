import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFade, AppPageHeader, AppSegmentedControl } from '@/shared/components';

import HistoryList from '../components/HistoryList';

import { layout, space, useTheme } from '@/shared/theme';

import { HISTORY_COPY, HISTORY_HREF, HISTORY_TABS } from '../constants/history.constants';
import { useChargingHistory } from '../hooks/useChargingHistory';
import type { HistoryTab } from '../types/history.types';

// Charging History (BLUEPRINT E6): All / Completed / Active, newest first under month labels;
// every card opens its invoice.
type ChargingHistoryScreenProps = {
  initialTab?: HistoryTab;
};

const ChargingHistoryScreen = ({ initialTab = 'all' }: ChargingHistoryScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const history = useChargingHistory(initialTab);

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <View pointerEvents="none" style={[styles.wash, { height: insets.top + space[12] * 4 }]}>
        <AppFade id="history-wash" color={t.colors.accent} from={0.22} to={0} top />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space[2],
            paddingBottom: Math.max(insets.bottom, space[4]) + space[4],
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={history.refreshing}
            onRefresh={history.refresh}
            tintColor={t.colors.accentText}
            progressViewOffset={insets.top}
          />
        }
      >
        <AppPageHeader
          title={HISTORY_COPY.title}
          subtitle={
            history.total ? HISTORY_COPY.subtitle(history.total) : HISTORY_COPY.subtitleEmpty
          }
          fallbackHref={HISTORY_HREF.profile}
        />

        <AppSegmentedControl
          segments={HISTORY_TABS.map(key => ({
            value: key,
            label: HISTORY_COPY.tabs[key],
            badge: history.counts[key] ? String(history.counts[key]) : undefined,
          }))}
          value={history.tab}
          onChange={history.setTab}
          accessibilityLabel={HISTORY_COPY.tabsLabel}
        />

        <HistoryList
          loading={history.loading}
          failed={history.failed}
          errorMessage={history.errorMessage}
          empty={history.empty}
          tab={history.tab}
          groups={history.groups}
          onRetry={history.retry}
          onOpen={history.open}
        />
      </ScrollView>
    </View>
  );
};

export default ChargingHistoryScreen;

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
  content: { flexGrow: 1, gap: space[3], paddingHorizontal: layout.screenPadding },
});
