import type { ComponentProps } from 'react';

import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/shared/components';

type LiveValueProps = ComponentProps<typeof AppText> & { children: string };

const FADE_MS = 150;

// Tabular digits so nothing jumps, with a short cross-fade on change.
const LiveValue = ({ children, ...text }: LiveValueProps) => {
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View key={children} entering={reduceMotion ? undefined : FadeIn.duration(FADE_MS)}>
      <AppText tabular {...text}>
        {children}
      </AppText>
    </Animated.View>
  );
};

export default LiveValue;
