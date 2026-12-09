import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { icon, useTheme } from '@/shared/theme';

const OUTER = 216;
const INNER = 152;
// The brand tile in the middle of the orbits.
const CORE = 76;
const CORE_RADIUS = 24;
const GLYPH = 32;

type OnboardingArtProps = {
  icon: LucideIcon;
  spin: SharedValue<number>;
};

const OnboardingArt = ({ icon: Icon, spin }: OnboardingArtProps) => {
  const t = useTheme();
  const c = t.colors;

  return (
    <View style={[styles.center, { width: OUTER, height: OUTER }]}>
      <View
        style={[
          styles.abs,
          {
            width: OUTER,
            height: OUTER,
            borderRadius: OUTER / 2,
            borderWidth: 1,
            borderColor: c.border,
          },
        ]}
      />
      <View
        style={[
          styles.abs,
          { width: INNER, height: INNER, borderRadius: INNER / 2, backgroundColor: c.accentSoft },
        ]}
      />
      <Orbit size={OUTER} dot={8} color={c.accent} spin={spin} turns={1} />
      <Orbit size={INNER} dot={6} color={c.textPrimary} spin={spin} turns={-2} />
      <View style={[styles.center, styles.core, { backgroundColor: c.accent }]}>
        <Icon color={c.onAccent} size={GLYPH} strokeWidth={icon.stroke} />
      </View>
    </View>
  );
};

type OrbitProps = {
  size: number;
  dot: number;
  color: string;
  spin: SharedValue<number>;
  turns: number;
};

const Orbit = ({ size, dot, color, spin, turns }: OrbitProps) => {
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360 * turns}deg` }],
  }));

  return (
    <Animated.View style={[styles.abs, { width: size, height: size }, style]}>
      <View
        style={{
          position: 'absolute',
          top: -dot / 2,
          left: size / 2 - dot / 2,
          width: dot,
          height: dot,
          borderRadius: dot / 2,
          backgroundColor: color,
        }}
      />
    </Animated.View>
  );
};

export default OnboardingArt;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  abs: { position: 'absolute' },
  core: { width: CORE, height: CORE, borderRadius: CORE_RADIUS },
});
