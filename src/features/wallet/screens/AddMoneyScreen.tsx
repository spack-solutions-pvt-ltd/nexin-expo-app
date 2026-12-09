import { StyleSheet, View } from 'react-native';

import { Lock } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppBackButton, AppButton, AppScreen, AppText } from '@/shared/components';

import AmountHero from '../components/AmountHero';
import CouponBreakdown from '../components/CouponBreakdown';
import CouponList from '../components/CouponList';
import PaymentOverlay from '../components/PaymentOverlay';
import PaymentResultSheet from '../components/PaymentResultSheet';
import SecureStrip from '../components/SecureStrip';

import { space } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { ADD_MONEY_COPY, WALLET_HREF } from '../constants/wallet.constants';
import { useAddMoney } from '../hooks/useAddMoney';
import { MIN_TOP_UP_PAISE, quickAmountsPaise } from '../utils/amount';

type AddMoneyScreenProps = {
  initialAmount?: string;
};

// Add Money (BLUEPRINT D3): a big amount field with quick amounts, the coupon breakdown and
// list when the brand has coupons, then Razorpay. Success, failure and "not confirmed" each get
// their own sheet.
const AddMoneyScreen = ({ initialAmount }: AddMoneyScreenProps) => {
  const money = useAddMoney(initialAmount);
  const showError = money.amountText.length > 0 && !!money.error;
  const payLabel =
    money.valid && money.amountPaise > 0
      ? ADD_MONEY_COPY.payAmount(formatPaise(money.amountPaise))
      : ADD_MONEY_COPY.pay;

  return (
    <>
      <AppScreen
        scroll
        wash
        contentStyle={styles.content}
        footer={
          <AppButton
            label={payLabel}
            icon={Lock}
            onPress={money.submit}
            loading={money.busy}
            disabled={!money.valid}
          />
        }
      >
        <Animated.View entering={riseIn(0)} style={styles.top}>
          <View style={styles.row}>
            <AppBackButton fallbackHref={WALLET_HREF.tab} />
          </View>
          <View style={styles.titles}>
            <AppText variant="title2" accessibilityRole="header">
              {ADD_MONEY_COPY.title}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {ADD_MONEY_COPY.subtitle}
            </AppText>
          </View>
        </Animated.View>

        <Animated.View entering={riseIn(1)}>
          <AmountHero
            amountText={money.amountText}
            amountPaise={money.amountPaise}
            balancePaise={money.balancePaise}
            error={showError ? (money.error ?? null) : null}
            minPaise={MIN_TOP_UP_PAISE}
            afterPaise={money.valid ? money.balancePaise + money.totalPaise : null}
            quickAmountsPaise={quickAmountsPaise}
            onChange={money.setAmount}
            onPick={amount => money.setAmount(String(amount / 100))}
          />
        </Animated.View>

        {money.coupon && money.bonusPaise > 0 ? (
          <CouponBreakdown
            coupon={money.coupon}
            amountPaise={money.amountPaise}
            bonusPaise={money.bonusPaise}
            totalPaise={money.totalPaise}
          />
        ) : null}

        {money.couponsOn ? (
          <Animated.View entering={riseIn(2)} style={styles.section}>
            <AppText
              variant="caption"
              tone="secondary"
              accessibilityRole="header"
              style={styles.overline}
            >
              {ADD_MONEY_COPY.coupons}
            </AppText>
            <CouponList
              coupons={money.coupons}
              loading={money.couponsLoading}
              failed={money.couponsFailed}
              appliedId={money.coupon?.id ?? null}
              amountPaise={money.amountPaise}
              onRetry={money.retryCoupons}
              onToggle={money.toggleCoupon}
            />
          </Animated.View>
        ) : null}
        <Animated.View entering={riseIn(4)}>
          <SecureStrip />
        </Animated.View>
      </AppScreen>

      {money.step === 'ordering' || money.step === 'verifying' ? <PaymentOverlay /> : null}

      <PaymentResultSheet
        outcome={money.outcome}
        onClose={money.closeOutcome}
        onRetry={money.retry}
      />
    </>
  );
};

export default AddMoneyScreen;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: space[1],
  },
  content: { gap: space[5], paddingTop: space[2] },
  top: { gap: space[4] },
  titles: { gap: space.half },
  section: { gap: space[3] },
});
