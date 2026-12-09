import { isExpoGo } from '@/core/storage';

// Expo Go's iOS shell errors when a screen sets its own status bar.
export const screenStatusBar = (style: 'light' | 'dark') =>
  isExpoGo ? {} : { statusBarStyle: style };
