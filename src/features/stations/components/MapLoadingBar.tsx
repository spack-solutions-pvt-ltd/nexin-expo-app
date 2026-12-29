import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/shared/theme';

type MapLoadingBarProps = {
  label: string;
  bottom: number;
};

const HEIGHT = 2;
const SEGMENT = 0.3; // share of the width the moving segment takes
const SLIDE_MS = 1100;

// A thin line along the top of the tab bar; it takes no touches, so the map stays usable.
const MapLoadingBar = ({ label, bottom }: MapLoadingBarProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    progress.set(
      withRepeat(withTiming(1, { duration: SLIDE_MS, easing: Easing.inOut(Easing.quad) }), -1),
    );
    return () => cancelAnimation(progress);
  }, [reduceMotion, progress]);

  const segment = useAnimatedStyle(() => ({
    transform: [{ translateX: -width * SEGMENT + progress.get() * width * (1 + SEGMENT) }],
  }));

  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      pointerEvents="none"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { bottom, backgroundColor: t.colors.accentSoft }]}
    >
      {reduceMotion ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.accent }]} />
      ) : (
        <Animated.View
          style={[
            styles.segment,
            segment,
            { width: width * SEGMENT, backgroundColor: t.colors.accent },
          ]}
        />
      )}
    </Animated.View>
  );
};

export default MapLoadingBar;

const styles = StyleSheet.create({
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: HEIGHT,
    overflow: 'hidden',
  },
  segment: {
    height: HEIGHT,
  },
});
