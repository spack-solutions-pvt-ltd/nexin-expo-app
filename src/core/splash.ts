import { Appearance } from 'react-native';

import * as SplashScreen from 'expo-splash-screen';
import { create } from 'zustand';

import { log } from './log';

type SplashState = {
  // The phone's own theme, which the native splash follows. Read once, before the app's choice
  // overrides it.
  phoneScheme: 'light' | 'dark';
  // The native splash is gone; only the JS overlay is left.
  nativeHidden: boolean;
  // The overlay now shows the app's theme.
  themed: boolean;
};

export const useSplash = create<SplashState>()(() => ({
  phoneScheme: Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
  nativeHidden: false,
  themed: false,
}));

export async function hideNativeSplash(): Promise<void> {
  try {
    await SplashScreen.hideAsync();
  } catch (error) {
    log.warn('native splash did not hide', { error: String(error) });
  }
  useSplash.setState({ nativeHidden: true });
}

export const markSplashThemed = () => useSplash.setState({ themed: true });
