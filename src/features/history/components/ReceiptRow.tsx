import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { space, useTheme } from '@/shared/theme';

type ReceiptRowProps = {
  label: string;
  value: string;
  // Long values (an address) wrap instead of being cut short.
  wrap?: boolean;
  // Tighter rows, so a long receipt still fits a short screen.
  dense?: boolean;
  // Bigger text, for a receipt that has the whole screen to itself.
  large?: boolean;
  // The closing total line: bigger and in the primary colour.
  strong?: boolean;
};

const ReceiptRow = ({
  label,
  value,
  wrap = false,
  dense = false,
  large = false,
  strong = false,
}: ReceiptRowProps) => {
  const t = useTheme();
  const variant = strong ? 'headline' : large ? 'subhead' : 'caption';

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[styles.row, dense ? styles.dense : null, wrap ? styles.top : null]}
    >
      <AppText
        variant={variant}
        tone={strong ? 'primary' : 'secondary'}
        numberOfLines={1}
        style={styles.label}
      >
        {label}
      </AppText>
      <AppText
        variant={variant}
        tabular
        align="right"
        numberOfLines={wrap ? 3 : 1}
        ellipsizeMode={wrap ? 'tail' : 'middle'}
        style={[styles.value, { fontFamily: t.type.headline.fontFamily }]}
      >
        {value}
      </AppText>
    </View>
  );
};

export default ReceiptRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingVertical: space.half + 1,
  },
  dense: { paddingVertical: space.half },
  top: { alignItems: 'flex-start' },
  label: { flexShrink: 0 },
  value: { flex: 1 },
});
