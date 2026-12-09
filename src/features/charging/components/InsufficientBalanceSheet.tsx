import { StyleSheet, View } from 'react-native';

import { Plus } from 'lucide-react-native';

import { AppButton, AppSheet, AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';

type InsufficientBalanceSheetProps = {
  open: boolean;
  balancePaise: number;
  totalPaise: number;
  shortfallPaise: number;
  topUpPaise: number;
  onTopUp: () => void;
  onClose: () => void;
};

const InsufficientBalanceSheet = ({
  open,
  balancePaise,
  totalPaise,
  shortfallPaise,
  topUpPaise,
  onTopUp,
  onClose,
}: InsufficientBalanceSheetProps) => {
  const t = useTheme();
  const rows = [
    { label: CHARGING_COPY.walletBalance, value: formatPaise(balancePaise) },
    { label: CHARGING_COPY.chargingCostRow, value: formatPaise(totalPaise) },
  ];

  return (
    <AppSheet
      open={open}
      onClose={onClose}
      title={CHARGING_COPY.insufficientTitle}
      description={CHARGING_COPY.insufficientBody}
    >
      <View style={styles.body}>
        <View style={[styles.summary, { backgroundColor: t.colors.surfaceSunken }]}>
          {rows.map(row => (
            <View key={row.label} style={[styles.row, styles.between]}>
              <AppText variant="caption" tone="secondary">
                {row.label}
              </AppText>
              <AppText variant="caption" tabular>
                {row.value}
              </AppText>
            </View>
          ))}
          <View
            style={[
              styles.row,
              styles.between,
              styles.totalRow,
              { borderTopColor: t.colors.border },
            ]}
          >
            <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
              {CHARGING_COPY.amountNeeded}
            </AppText>
            <AppText
              variant="subhead"
              tabular
              style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.dangerText }}
            >
              {formatPaise(shortfallPaise)}
            </AppText>
          </View>
        </View>

        <View style={[styles.row, styles.gap]}>
          <View style={styles.grow}>
            <AppButton label={CHARGING_COPY.cancel} variant="secondary" onPress={onClose} />
          </View>
          <View style={styles.grow}>
            <AppButton
              label={CHARGING_COPY.addMoney(formatPaise(topUpPaise))}
              icon={Plus}
              onPress={onTopUp}
            />
          </View>
        </View>
      </View>
    </AppSheet>
  );
};

export default InsufficientBalanceSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  between: {
    justifyContent: 'space-between',
  },
  grow: {
    flex: 1,
  },
  body: { gap: space[4] },
  summary: { gap: space[2], padding: space[3], borderRadius: radius.control },
  totalRow: { paddingTop: space[2], borderTopWidth: layout.hairline },
  gap: { gap: space[2] },
});
