import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { AppErrorState, AppSkeleton } from '@/shared/components';

import CouponCard from './CouponCard';
import NoCoupons from './NoCoupons';

import { radius, space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';
import type { Coupon } from '../types/wallet.types';
import { isCouponEligible } from '../utils/amount';

type CouponListProps = {
  coupons: Coupon[];
  loading: boolean;
  failed: boolean;
  appliedId: Coupon['id'] | null;
  amountPaise: number;
  onRetry: () => void;
  onToggle: (coupon: Coupon) => void;
};

const CouponList = ({
  coupons,
  loading,
  failed,
  appliedId,
  amountPaise,
  onRetry,
  onToggle,
}: CouponListProps) => {
  if (loading) {
    return (
      <View style={styles.list}>
        <AppSkeleton height={space[12] * 2} radius={radius.card} />
        <AppSkeleton height={space[12] * 2} radius={radius.card} />
      </View>
    );
  }

  if (failed) {
    return (
      <AppErrorState
        message={ADD_MONEY_COPY.couponsError}
        onRetry={onRetry}
        retryLabel={ADD_MONEY_COPY.tryAgain}
      />
    );
  }

  if (!coupons.length) return <NoCoupons />;

  return (
    <View style={styles.list}>
      {coupons.map((coupon, index) => (
        <Animated.View key={coupon.id} entering={riseIn(3 + index)}>
          <CouponCard
            coupon={coupon}
            eligible={isCouponEligible(coupon, amountPaise)}
            applied={appliedId === coupon.id}
            onPress={onToggle}
          />
        </Animated.View>
      ))}
    </View>
  );
};

export default CouponList;

const styles = StyleSheet.create({
  list: { gap: space[3] },
});
