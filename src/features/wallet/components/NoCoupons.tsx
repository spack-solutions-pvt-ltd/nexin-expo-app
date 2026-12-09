import { StyleSheet, View } from 'react-native';

import { TicketPercent } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';

// The coupons list's empty state: a dashed card, not a filled notice.
const NoCoupons = () => {
  const t = useTheme();

  return (
    <View style={[styles.card, { borderColor: t.colors.borderStrong }]}>
      <View style={[styles.icon, { backgroundColor: t.colors.accentSoft }]}>
        <TicketPercent color={t.colors.accentText} size={icon.control} strokeWidth={icon.stroke} />
      </View>
      <View style={styles.grow}>
        <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
          {ADD_MONEY_COPY.noCoupons}
        </AppText>
        <AppText variant="caption" tone="secondary">
          {ADD_MONEY_COPY.noCouponsBody}
        </AppText>
      </View>
    </View>
  );
};

export default NoCoupons;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[3],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
    borderStyle: 'dashed',
  },
  icon: {
    width: space[10],
    height: space[10],
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
});
