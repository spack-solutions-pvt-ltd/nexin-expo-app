import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { Wallet } from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppEmptyState,
  AppErrorState,
  AppHeader,
  AppSegmentedControl,
  AppText,
  type Segment,
} from '@/shared/components';

import { TransactionSkeleton } from '../components/TransactionList';
import TransactionRow from '../components/TransactionRow';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { dropIn } from '@/shared/utils/motion';

import { HISTORY_COPY, LOAD_MORE_THRESHOLD } from '../constants/wallet.constants';
import { useWalletHistory } from '../hooks/useWalletHistory';
import type { TransactionFilter } from '../types/wallet.types';

const FILTERS: Segment<TransactionFilter>[] = [
  { value: 'all', label: HISTORY_COPY.all },
  { value: 'credit', label: HISTORY_COPY.credit },
  { value: 'debit', label: HISTORY_COPY.debit },
];

const SKELETON_ROWS = 6;

// Wallet History (BLUEPRINT D2): All / Credit / Debit, months as sticky headers, more pages
// as you scroll. Pull to refresh keeps the list on screen instead of swapping in a skeleton.
const WalletHistoryScreen = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const history = useWalletHistory();

  const empty = (() => {
    if (history.state === 'loading') return <TransactionSkeleton rows={SKELETON_ROWS} />;
    if (history.state === 'error') {
      return (
        <AppErrorState
          title={HISTORY_COPY.loadError}
          message={HISTORY_COPY.loadError}
          onRetry={history.retry}
          retryLabel={HISTORY_COPY.retry}
        />
      );
    }
    return (
      <AppEmptyState
        icon={Wallet}
        title={HISTORY_COPY.emptyTitle}
        description={HISTORY_COPY.emptyBody}
      />
    );
  })();

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg, paddingTop: insets.top }]}>
      <AppHeader title={HISTORY_COPY.title} back />

      <Animated.View entering={dropIn()} style={styles.filters}>
        <AppSegmentedControl
          segments={FILTERS}
          value={history.filter}
          onChange={history.setFilter}
          accessibilityLabel={HISTORY_COPY.title}
        />
      </Animated.View>

      <SectionList
        testID="wallet-history-list"
        sections={history.state === 'ready' ? history.sections : []}
        keyExtractor={tx => tx.id}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { backgroundColor: t.colors.bg }]}>
            <AppText variant="caption" tone="secondary" accessibilityRole="header">
              {section.title}
            </AppText>
          </View>
        )}
        renderItem={({ item, index }) => (
          <View
            style={[
              styles.item,
              { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.border },
              index === 0 && styles.firstItem,
            ]}
          >
            {index > 0 ? (
              <View style={[styles.divider, { backgroundColor: t.colors.border }]} />
            ) : null}
            <TransactionRow transaction={item} />
          </View>
        )}
        renderSectionFooter={() => (
          <View
            style={[
              styles.sectionFooter,
              { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.border },
            ]}
          />
        )}
        ListEmptyComponent={empty}
        ListFooterComponent={history.loadingMore ? <TransactionSkeleton rows={2} /> : undefined}
        onEndReached={() => void history.loadMore()}
        onEndReachedThreshold={LOAD_MORE_THRESHOLD}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, space[4]) + space[4] },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={history.refreshing}
            onRefresh={() => void history.refresh()}
            tintColor={t.colors.accentText}
          />
        }
      />
    </View>
  );
};

export default WalletHistoryScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  filters: { paddingHorizontal: layout.screenPadding, paddingBottom: space[3] },
  sectionHeader: { paddingTop: space[4], paddingBottom: space[2] },
  item: {
    paddingHorizontal: space[3],
    borderLeftWidth: layout.hairline,
    borderRightWidth: layout.hairline,
  },
  firstItem: {
    borderTopWidth: layout.hairline,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  // Lines up with the row text, past the 32 pt badge and its gap.
  divider: { height: layout.hairline, marginLeft: space[8] + space[2] + space.half },
  sectionFooter: {
    height: radius.card,
    marginTop: -layout.hairline,
    borderWidth: layout.hairline,
    borderTopWidth: 0,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
  content: { flexGrow: 1, paddingHorizontal: layout.screenPadding },
});
