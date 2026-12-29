import { StyleSheet, View } from 'react-native';

import Svg, { Rect } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { space, useTheme } from '@/shared/theme';

type ReceiptBarcodeProps = {
  label: string;
  code: string;
};

const HEIGHT = 32;

// Decorative, not scannable: bars drawn from the code's characters so each receipt differs.
function barsOf(code: string) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (const char of `*${code}*`) {
    const n = char.charCodeAt(0);
    for (let i = 0; i < 4; i += 1) {
      const w = 1 + ((n >> i) & 1) + ((n >> (i + 4)) & 1);
      if (i % 2 === 0) bars.push({ x, w });
      x += w;
    }
    x += 1;
  }
  return { bars, width: x };
}

const ReceiptBarcode = ({ label, code }: ReceiptBarcodeProps) => {
  const t = useTheme();
  const { bars, width } = barsOf(code);

  // The session ID row already reads it out, so screen readers skip the barcode.
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.wrap}
    >
      <Svg
        width="70%"
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        preserveAspectRatio="none"
      >
        {bars.map(bar => (
          <Rect
            key={bar.x}
            x={bar.x}
            y={0}
            width={bar.w}
            height={HEIGHT}
            fill={t.colors.textSecondary}
          />
        ))}
      </Svg>
      <AppText variant="caption" tone="secondary" tabular style={styles.code}>
        {`${label} · ${code}`}
      </AppText>
    </View>
  );
};

export default ReceiptBarcode;

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space[1] },
  code: { letterSpacing: 1, textTransform: 'uppercase' },
});
