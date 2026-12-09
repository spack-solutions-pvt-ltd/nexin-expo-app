import { StyleSheet, View } from 'react-native';

import { Check, TicketPercent, X } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';
import type { Coupon } from '../types/wallet.types';

type CouponCardProps = {
  coupon: Coupon;
  eligible: boolean;
  applied: boolean;
  onPress: (coupon: Coupon) => void;
};

// A ticket: the cashback on the left, a dashed tear line with notches, the code and terms on
// the right. Applied coupons take the accent border.
const NOTCH = space[3];
const APPLIED_BORDER = 1.5;

const CouponCard = ({ coupon, eligible, applied, onPress }: CouponCardProps) => {
  const t = useTheme();
  const description = coupon.description ?? ADD_MONEY_COPY.couponFallback(coupon.cashbackPercent);
  const StatusIcon = eligible ? Check : X;

  return (
    <AppPressable
      onPress={() => onPress(coupon)}
      haptic="selection"
      accessibilityRole="button"
      accessibilityState={{ selected: applied, disabled: !eligible }}
      accessibilityLabel={`${coupon.code}, ${description}, ${eligible ? ADD_MONEY_COPY.eligible : ADD_MONEY_COPY.notEligible}`}
      style={[
        styles.row,
        styles.card,
        applied ? styles.appliedBorder : styles.border,
        {
          borderColor: applied ? t.colors.accent : t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
          opacity: eligible || applied ? 1 : 0.7,
        },
      ]}
    >
      <View
        style={[
          styles.center,
          styles.stub,
          { backgroundColor: applied ? t.colors.accentSoft : t.colors.surfaceSunken },
        ]}
      >
        <TicketPercent color={t.colors.accentText} size={icon.control} strokeWidth={icon.stroke} />
        <AppText
          variant="subhead"
          tabular
          style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.accentText }}
        >
          {`${coupon.cashbackPercent}%`}
        </AppText>
      </View>

      <View style={[styles.tear, { borderColor: t.colors.borderStrong }]}>
        <View style={[styles.notch, styles.notchTop, { backgroundColor: t.colors.bg }]} />
        <View style={[styles.notch, styles.notchBottom, { backgroundColor: t.colors.bg }]} />
      </View>

      <View style={[styles.grow, styles.body]}>
        <View style={[styles.row, styles.gap]}>
          <AppText
            variant="subhead"
            style={[styles.grow, { fontFamily: t.type.headline.fontFamily }]}
            numberOfLines={1}
          >
            {coupon.code}
          </AppText>
          <View
            style={[
              styles.row,
              styles.status,
              {
                backgroundColor: eligible ? t.colors.successSoft : t.colors.dangerSoft,
              },
            ]}
          >
            <StatusIcon
              color={eligible ? t.colors.successText : t.colors.dangerText}
              size={space[3]}
              strokeWidth={icon.stroke + 0.5}
            />
            <AppText
              variant="caption"
              style={{ color: eligible ? t.colors.successText : t.colors.dangerText }}
            >
              {eligible ? ADD_MONEY_COPY.eligible : ADD_MONEY_COPY.notEligible}
            </AppText>
          </View>
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={2}>
          {description}
        </AppText>
        <AppText
          variant="caption"
          style={{
            color: applied ? t.colors.accentText : t.colors.textTertiary,
            fontFamily: t.type.headline.fontFamily,
          }}
        >
          {applied ? ADD_MONEY_COPY.applied : ADD_MONEY_COPY.apply}
        </AppText>
      </View>
    </AppPressable>
  );
};

export default CouponCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  tear: {
    alignSelf: 'stretch',
    width: 0,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
  },
  notch: {
    position: 'absolute',
    left: -NOTCH / 2,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH,
  },
  notchTop: { top: -NOTCH / 2 },
  notchBottom: { bottom: -NOTCH / 2 },
  card: { borderRadius: radius.card },
  border: { borderWidth: layout.hairline },
  appliedBorder: { borderWidth: APPLIED_BORDER },
  stub: {
    width: space[12] + space[6],
    alignSelf: 'stretch',
    gap: space[1],
    borderTopLeftRadius: radius.card,
    borderBottomLeftRadius: radius.card,
  },
  body: { gap: space[1], padding: space[3] },
  gap: { gap: space[2] },
  status: {
    gap: space[1],
    paddingHorizontal: space[2],
    paddingVertical: space.half,
    borderRadius: radius.pill,
  },
});
