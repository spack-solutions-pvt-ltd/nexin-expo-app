import { useState } from 'react';

import Animated, {
  useAnimatedRef,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

// Parked far above the screen while not needed, so it can't catch taps.
const PARKED = -10000;

// A pinned copy takes over at the header; nothing in the scroll view moves per frame.
export const useStickyTabs = <T extends string>(
  initial: T,
  scrollY: SharedValue<number>,
  stickAt: number,
) => {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [tab, setTab] = useState<T>(initial);

  const pinnedStyle = useAnimatedStyle(() => {
    const pinned = scrollY.value >= stickAt;
    return { opacity: pinned ? 1 : 0, transform: [{ translateY: pinned ? 0 : PARKED }] };
  });

  // A new tab starts at its top, with the tabs still pinned.
  const selectTab = (next: T) => {
    if (next === tab) return;

    setTab(next);
    if (scrollY.get() > stickAt) scrollRef.current?.scrollTo({ y: stickAt, animated: false });
  };

  return { tab, selectTab, scrollRef, pinnedStyle };
};
