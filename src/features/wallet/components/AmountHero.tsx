import { StyleSheet, TextInput, View } from 'react-native';

import { Wallet } from 'lucide-react-native';

import { AppFade, AppQuickPicks, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';

type AmountHeroProps = {
  amountText: string;
  amountPaise: number;
  balancePaise: number;
  error: string | null;
  minPaise: number;
  // What the wallet will hold once this top-up lands; null until the amount is valid.
  afterPaise: number | null;
  quickAmountsPaise: number[];
  onChange: (text: string) => void;
  onPick: (amountPaise: number) => void;
};

// A white card with the balance card's soft brand wash: the label with the current balance,
// the amount large and left-aligned with its symbol, a thin line (accent once typed, red with
// the reason when not valid), the hint or the balance after top-up, then the quick amounts.
const AmountHero = ({
  amountText,
  amountPaise,
  balancePaise,
  error,
  minPaise,
  afterPaise,
  quickAmountsPaise,
  onChange,
  onPick,
}: AmountHeroProps) => {
  const t = useTheme();
  const typed = amountText.length > 0;
  const line = error ? t.colors.danger : typed ? t.colors.accent : t.colors.border;

  return (
    <View
      style={[
        styles.clip,
        styles.card,
        {
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <AppFade id="amount-wash" color={t.colors.accent} from={0.12} to={0} top />
      <View style={[styles.row, styles.between, styles.header]}>
        <AppText variant="caption" tone="secondary" style={styles.overline}>
          {ADD_MONEY_COPY.enterAmount}
        </AppText>
        <View
          accessible
          accessibilityLabel={`${ADD_MONEY_COPY.currentBalance} ${formatPaise(balancePaise)}`}
          style={[styles.row, styles.balance]}
        >
          <Wallet color={t.colors.textTertiary} size={icon.meta} strokeWidth={icon.stroke} />
          <AppText variant="caption" tone="secondary" tabular>
            {formatPaise(balancePaise)}
          </AppText>
        </View>
      </View>

      <View style={styles.field}>
        <View style={[styles.row, styles.amount]}>
          <AppText variant="display" tone={typed ? 'primary' : 'tertiary'}>
            {brand.currency.symbol}
          </AppText>
          <TextInput
            value={amountText}
            onChangeText={onChange}
            placeholder="0"
            placeholderTextColor={t.colors.textTertiary}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectionColor={t.colors.accent}
            accessibilityLabel={ADD_MONEY_COPY.placeholder}
            maxFontSizeMultiplier={layout.maxFontScale}
            style={[
              t.type.display,
              t.tabularNums,
              styles.input,
              { lineHeight: undefined, color: t.colors.textPrimary },
            ]}
          />
        </View>
        <View style={[styles.underline, { backgroundColor: line }]} />
        {error ? (
          <AppText variant="caption" style={{ color: t.colors.dangerText }}>
            {error}
          </AppText>
        ) : afterPaise !== null ? (
          <View style={[styles.row, styles.between]}>
            <AppText variant="caption" tone="secondary">
              {ADD_MONEY_COPY.afterTopUp}
            </AppText>
            <AppText
              variant="caption"
              tabular
              style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.successText }}
            >
              {formatPaise(afterPaise)}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" tone="secondary">
            {ADD_MONEY_COPY.amountMin(formatPaise(minPaise))}
          </AppText>
        )}
      </View>

      <AppQuickPicks
        options={quickAmountsPaise.map(value => ({ value, label: formatPaise(value) }))}
        selected={amountPaise}
        onPick={onPick}
      />
    </View>
  );
};

export default AmountHero;

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  between: {
    justifyContent: 'space-between',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  card: {
    gap: space[4],
    padding: space[4],
    borderRadius: radius.sheet,
    borderWidth: layout.hairline,
  },
  header: { gap: space[3] },
  balance: { gap: space[1] + space.half },
  field: { gap: space[2] },
  amount: { gap: space[1] },
  // Same width as the focused input ring in the kit.
  underline: { height: 1.5, borderRadius: 1 },
});
