// Not pure: reads the app version from expo-application, else the config version.
import { Platform } from 'react-native';

import Constants from 'expo-constants';

import { log } from '@/core/log';

// iOS can carry its own store version; the shared one is Android's.
const configVersion = () => {
  const config = Constants.expoConfig;
  const own = Platform.OS === 'ios' ? config?.ios?.version : undefined;
  return own ?? config?.version ?? '0.0.0';
};

export function readAppVersion(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const app = require('expo-application') as typeof import('expo-application');
    return app.nativeApplicationVersion ?? configVersion();
  } catch (error) {
    log.warn('expo-application unavailable, using config version', { error: String(error) });
    return configVersion();
  }
}
