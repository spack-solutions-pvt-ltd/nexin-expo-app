import { useState } from 'react';

import {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { motion } from '@/shared/theme';

const TITLE_RISE = 8;

// The bar snaps fully in or out past revealAt, so it is never half see-through mid-scroll.
export const useHeaderReveal = (revealAt: number) => {
  const scrollY = useSharedValue(0);
  const shown = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const [revealed, setRevealed] = useState(false);

  const onScroll = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });

  useAnimatedReaction(
    () => scrollY.value >= revealAt,
    (now, before) => {
      if (now === before) return;

      const target = now ? 1 : 0;
      shown.value = reduceMotion ? target : withTiming(target, { duration: motion.durationFast });
      scheduleOnRN(setRevealed, now);
    },
  );

  const barStyle = useAnimatedStyle(() => ({ opacity: shown.value }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * TITLE_RISE }],
  }));

  return { onScroll, scrollY, barStyle, titleStyle, revealed };
};
