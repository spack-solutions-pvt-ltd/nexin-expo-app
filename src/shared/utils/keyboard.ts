import { useEffect, useState } from 'react';
import { TurboModuleRegistry } from 'react-native';

import { useAnimatedKeyboard, useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// react-native-keyboard-controller needs its native module: missing in Expo Go and under Jest.
export const keyboardControllerReady = TurboModuleRegistry.get('KeyboardController') !== null;

// Taller than the accessory bar a hardware keyboard shows.
const MIN_KEYBOARD_HEIGHT = 80;
export const KEYBOARD_CLOSE_DELAY_MS = 300;

// Not Keyboard events: edge-to-edge Android never sends those.
export const useKeyboardOpen = (): boolean => {
  const keyboard = useAnimatedKeyboard();
  const [up, setUp] = useState(false);

  useAnimatedReaction(
    () => keyboard.height.value >= MIN_KEYBOARD_HEIGHT,
    (next, prev) => {
      if (next !== prev) scheduleOnRN(setUp, next);
    },
  );

  return useHeldOpen(up);
};

// Closes only after the delay, so swapping inputs never flashes closed.
export const useHeldOpen = (up: boolean): boolean => {
  const [settled, setSettled] = useState(true);
  if (up && !settled) setSettled(true);

  useEffect(() => {
    if (up) return;
    const timer = setTimeout(() => setSettled(false), KEYBOARD_CLOSE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [up]);

  return up || settled;
};
