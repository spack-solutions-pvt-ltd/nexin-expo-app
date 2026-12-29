import { StyleSheet, View } from 'react-native';

import Svg, { Line } from 'react-native-svg';

import { space, useTheme } from '@/shared/theme';

type ReceiptDividerProps = {
  // Takes a share of the spare height, so a full-screen receipt spreads evenly.
  stretch?: boolean;
};

const DASH = '4 4';

// SVG, because iOS can't draw a dashed border on one side only.
const ReceiptDivider = ({ stretch }: ReceiptDividerProps) => {
  const t = useTheme();

  return (
    <View style={[styles.divider, stretch ? styles.stretch : null]} accessibilityElementsHidden>
      <Svg width="100%" height={1}>
        <Line
          x1="0"
          y1="0.5"
          x2="100%"
          y2="0.5"
          stroke={t.colors.border}
          strokeWidth={1}
          strokeDasharray={DASH}
        />
      </Svg>
    </View>
  );
};

export default ReceiptDivider;

const styles = StyleSheet.create({
  divider: { paddingVertical: space[2] + space.half, justifyContent: 'center' },
  stretch: { flexGrow: 1 },
});
