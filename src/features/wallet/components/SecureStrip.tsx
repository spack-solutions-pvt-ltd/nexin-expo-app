import { StyleSheet, View } from 'react-native';

import { CreditCard, Landmark, ShieldCheck, Smartphone } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';

const METHOD_ICONS = [Smartphone, CreditCard, Landmark];

// Reassurance under the form: a secure-payment line and the ways people can pay.
const SecureStrip = () => {
  const t = useTheme();

  return (
    <View style={[styles.center, styles.strip]}>
      <View style={[styles.row, styles.gap]}>
        <ShieldCheck color={t.colors.successText} size={icon.meta} strokeWidth={icon.stroke} />
        <AppText variant="caption" tone="secondary">
          {ADD_MONEY_COPY.secure}
        </AppText>
      </View>
      <View style={[styles.row, styles.gap]}>
        {ADD_MONEY_COPY.methods.map((method, index) => {
          const Icon = METHOD_ICONS[index] ?? CreditCard;
          return (
            <View
              key={method}
              style={[
                styles.row,
                styles.method,
                { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
              ]}
            >
              <Icon color={t.colors.textSecondary} size={space[3]} strokeWidth={icon.stroke} />
              <AppText variant="caption" tone="secondary">
                {method}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default SecureStrip;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
  },
  strip: { gap: space[3] },
  gap: { gap: space[2] },
  method: {
    gap: space[1],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
});
