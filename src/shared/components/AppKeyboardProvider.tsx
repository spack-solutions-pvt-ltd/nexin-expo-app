import type { ReactNode } from 'react';

import { KeyboardProvider } from 'react-native-keyboard-controller';

import { keyboardControllerReady } from '@/shared/utils/keyboard';

type AppKeyboardProviderProps = {
  children: ReactNode;
};

// Without the native module (Expo Go) screens fall back to the Reanimated keyboard height.
const AppKeyboardProvider = ({ children }: AppKeyboardProviderProps) =>
  keyboardControllerReady ? <KeyboardProvider>{children}</KeyboardProvider> : children;

export default AppKeyboardProvider;
