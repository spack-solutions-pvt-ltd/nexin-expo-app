import { StyleSheet, View } from 'react-native';

import { Zap } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppEmptyState, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import SessionCard from './SessionCard';

import { radius, space } from '@/shared/theme';

import { brand } from '@/core/config';
import { listRiseIn } from '@/shared/utils/motion';

import { HISTORY_COPY } from '../constants/history.constants';
import type { ChargingSession, HistoryTab } from '../types/history.types';
import { formatMonth, type MonthGroup } from '../utils/history';

type HistoryListProps = {
  loading: boolean;
  failed: boolean;
  errorMessage: string;
  empty: boolean;
  tab: HistoryTab;
  groups: MonthGroup[];
  onRetry: () => void;
  onOpen: (session: ChargingSession) => void;
};

const SKELETONS = 4;

// The sessions under month labels, or the loading, error or empty state in their place.
const HistoryList = ({
  loading,
  failed,
  errorMessage,
  empty,
  tab,
  groups,
  onRetry,
  onOpen,
}: HistoryListProps) => {
  if (loading) {
    return (
      <View testID="history-loading" style={styles.list}>
        {Array.from({ length: SKELETONS }, (_, index) => (
          <AppSkeleton key={index} height={space[12] * 2 + space[6]} radius={radius.card} />
        ))}
      </View>
    );
  }

  if (failed) {
    return (
      <AppErrorState
        title={HISTORY_COPY.loadError}
        message={errorMessage}
        onRetry={onRetry}
        retryLabel={HISTORY_COPY.retry}
      />
    );
  }

  if (empty) {
    return (
      <AppEmptyState
        icon={Zap}
        title={tab === 'all' ? HISTORY_COPY.emptyTitle : HISTORY_COPY.emptyFiltered[tab]}
        description={HISTORY_COPY.emptyBody}
      />
    );
  }

  // One running count across the groups, so the rise-in staggers down the whole list.
  let row = 0;
  return (
    <>
      {groups.map(group => (
        <View key={group.key} style={styles.group}>
          {group.date ? (
            <AppText
              variant="caption"
              tone="secondary"
              accessibilityRole="header"
              style={styles.overline}
            >
              {formatMonth(group.date, brand.locale)}
            </AppText>
          ) : null}
          {group.sessions.map(session => (
            <Animated.View key={session.id} entering={listRiseIn(++row)}>
              <SessionCard session={session} onPress={() => onOpen(session)} />
            </Animated.View>
          ))}
        </View>
      ))}
    </>
  );
};

export default HistoryList;

const styles = StyleSheet.create({
  list: { gap: space[3] },
  group: { gap: space[2] },
  overline: { textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: space[1] },
});
