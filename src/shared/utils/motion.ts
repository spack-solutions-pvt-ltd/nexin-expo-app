import { Easing, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { motion } from '@/shared/theme';

// Reanimated skips these when the system asks for reduced motion.
const EASE_OUT = Easing.out(Easing.cubic);

const delayFor = (step: number) => Math.min(step, motion.maxStaggerSteps) * motion.stagger;

export const riseIn = (step = 0) =>
  FadeInDown.duration(motion.durationSlow).delay(delayFor(step)).easing(EASE_OUT);

// Virtualized lists mount rows while scrolling, and those must not animate.
export const listRiseIn = (index: number) =>
  index < motion.listAnimatedRows ? riseIn(index) : undefined;

export const dropIn = (step = 0) =>
  FadeInUp.duration(motion.duration).delay(delayFor(step)).easing(EASE_OUT);
