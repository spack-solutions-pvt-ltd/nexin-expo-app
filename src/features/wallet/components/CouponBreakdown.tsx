import { StyleSheet, View } from 'react-native';

import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import BreakdownRow from './BreakdownRow';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';
import type { Coupon } from '../types/wallet.types';

type CouponBreakdownProps = {
  coupon: Coupon;
  amountPaise: number;
  bonusPaise: number;
  totalPaise: number;
};

// The amount, the coupon's cashback and the total credits, shown once a coupon applies.
const CouponBreakdown = ({ coupon, amountPaise, bonusPaise, totalPaise }: CouponBreakdownProps) => {
  const t = useTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(t.motion.duration)}
      exiting={FadeOut.duration(t.motion.durationFast)}
      style={[
        styles.card,
        { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.border },
      ]}
    >
      <AppText variant="headline">{ADD_MONEY_COPY.breakdown}</AppText>
      <BreakdownRow label={ADD_MONEY_COPY.amount} value={formatPaise(amountPaise)} />
      <BreakdownRow
        label={ADD_MONEY_COPY.couponDiscount}
        badge={ADD_MONEY_COPY.couponBadge(coupon.code, coupon.cashbackPercent)}
        value={`+${formatPaise(bonusPaise)}`}
        tone="success"
      />
      <View style={[styles.divider, { backgroundColor: t.colors.border }]} />
      <BreakdownRow label={ADD_MONEY_COPY.totalCredits} value={formatPaise(totalPaise)} strong />
    </Animated.View>
  );
};

export default CouponBreakdown;

const styles = StyleSheet.create({
  card: {
    gap: space[3],
    padding: space[4],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  divider: { height: layout.hairline },
});
