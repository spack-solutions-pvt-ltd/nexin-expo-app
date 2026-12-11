import { StyleSheet, View } from 'react-native';

import { AppStatusChip, AppText, type AppStatusChipProps } from '@/shared/components';

import { space } from '@/shared/theme';

import { INVOICE_COPY, RECEIPT_COPY } from '../constants/history.constants';

type InvoiceHeroProps = {
  stationName: string | null;
  total: string | null;
  status: string;
  tone: NonNullable<AppStatusChipProps['tone']>;
};

// The top of the receipt, centred like a till slip: who was paid, then how much.
const InvoiceHero = ({ stationName, total, status, tone }: InvoiceHeroProps) => (
  <View style={styles.hero}>
    <AppText variant="caption" tone="tertiary" style={styles.overline}>
      {RECEIPT_COPY.overline}
    </AppText>
    {stationName ? (
      <AppText variant="headline" align="center" numberOfLines={2} accessibilityRole="header">
        {stationName}
      </AppText>
    ) : null}

    {total ? (
      <AppText
        variant="display"
        tabular
        align="center"
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={`${INVOICE_COPY.totalPaid}, ${total}`}
        style={styles.amount}
      >
        {total}
      </AppText>
    ) : null}

    <View style={styles.chip}>
      <AppStatusChip label={status} tone={tone} />
    </View>
  </View>
);

export default InvoiceHero;

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space[1] },
  overline: { textTransform: 'uppercase', letterSpacing: 1.5 },
  amount: { alignSelf: 'stretch', marginTop: space[2] },
  chip: { alignItems: 'center' },
});
