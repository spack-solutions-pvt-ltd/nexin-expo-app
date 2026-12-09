import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

const PARALLAX = 0.4;
const FADE_FROM = 0.35;

// Stretches on the iOS bounce, keeping its top edge pinned.
export const useHeroParallax = (scrollY: SharedValue<number>, height: number) => {
  const reduceMotion = useReducedMotion();

  return useAnimatedStyle(() => {
    if (reduceMotion) return {};

    const y = scrollY.value;
    if (y < 0) {
      const scale = 1 + -y / height;
      return { transform: [{ translateY: y / 2 }, { scale }] };
    }

    const translateY = interpolate(y, [0, height], [0, height * PARALLAX], Extrapolation.CLAMP);
    const opacity = interpolate(y, [height * FADE_FROM, height], [1, 0], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY }] };
  });
};
