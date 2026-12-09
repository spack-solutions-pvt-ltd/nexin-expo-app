import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { AppSkeleton } from '@/shared/components';

import TransactionRow from './TransactionRow';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { listRiseIn } from '@/shared/utils/motion';

import type { WalletTransaction } from '../types/wallet.types';

type TransactionListProps = {
  transactions: WalletTransaction[];
  stagger?: number;
};

type TransactionSkeletonProps = {
  rows: number;
};

// The latest transactions on one white card (hairline border, inset dividers), like the
// charger card's connector rows; they rise in one after another.
const TransactionList = ({ transactions, stagger = 0 }: TransactionListProps) => {
  const t = useTheme();

  return (
    <View
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      {transactions.map((tx, index) => (
        <Fragment key={tx.id}>
          {index > 0 ? (
            <View style={[styles.divider, { backgroundColor: t.colors.border }]} />
          ) : null}
          <Animated.View entering={listRiseIn(stagger + index)}>
            <TransactionRow transaction={tx} recent />
          </Animated.View>
        </Fragment>
      ))}
    </View>
  );
};

export const TransactionSkeleton = ({ rows }: TransactionSkeletonProps) => {
  const t = useTheme();

  return (
    <View
      testID="transactions-loading"
      style={[styles.skeleton, { backgroundColor: t.colors.surfaceRaised }]}
    >
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <AppSkeleton width={space[8]} height={space[8]} radius={radius.pill} />
          <View style={styles.skeletonText}>
            <AppSkeleton width="60%" height={space[3]} />
            <AppSkeleton width="35%" height={space[3]} />
          </View>
          <AppSkeleton width={space[12]} height={space[3]} />
        </View>
      ))}
    </View>
  );
};

export default TransactionList;

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: space[4],
    paddingVertical: space[1],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  // Lines up with the row text, past the 32 pt badge and its gap.
  divider: { height: layout.hairline, marginLeft: space[8] + space[2] + space.half },
  skeleton: { gap: space[4], padding: space[4], borderRadius: radius.card },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  skeletonText: { flex: 1, gap: space[2] },
});
