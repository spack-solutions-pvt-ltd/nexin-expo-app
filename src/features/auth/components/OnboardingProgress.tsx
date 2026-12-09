import { StyleSheet, View } from 'react-native';

import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { radius, space, useTheme } from '@/shared/theme';

type OnboardingProgressProps = {
  count: number;
  width: number;
  x: SharedValue<number>;
};

const OnboardingProgress = ({ count, width, x }: OnboardingProgressProps) => {
  return (
    <View style={styles.row} accessibilityElementsHidden>
      {Array.from({ length: count }, (_, i) => (
        <Segment key={i} index={i} width={width} x={x} />
      ))}
    </View>
  );
};

type SegmentProps = { index: number; width: number; x: SharedValue<number> };

const Segment = ({ index, width, x }: SegmentProps) => {
  const t = useTheme();
  const fill = useAnimatedStyle(() => ({
    transform: [
      { scaleX: interpolate(x.value / width, [index - 1, index], [0, 1], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <View style={[styles.segment, { backgroundColor: t.colors.border }]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: t.colors.accent, transformOrigin: 'left' },
          fill,
        ]}
      />
    </View>
  );
};

export default OnboardingProgress;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[2] },
  segment: { flex: 1, height: 3, overflow: 'hidden', borderRadius: radius.pill },
});
