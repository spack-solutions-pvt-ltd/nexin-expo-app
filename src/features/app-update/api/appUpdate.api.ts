import { Linking, Platform } from 'react-native';

import * as Application from 'expo-application';

import { ENDPOINTS } from '@/core/endpoints';
import { isExpoGo } from '@/core/storage';

import { NONE, toAppUpdate } from '../mappers/appUpdate.mapper';
import type { AppUpdate } from '../types/appUpdate.types';

// Loaded on demand: Expo Go has no Google Play / StoreKit module.
const nativeModule = () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('expo-in-app-updates') as typeof import('expo-in-app-updates');

export const appUpdateApi = {
  check: async (): Promise<AppUpdate> => {
    if (isExpoGo) return NONE;
    return toAppUpdate(await nativeModule().checkForUpdate(), Platform.OS);
  },

  start: async (forced: boolean): Promise<void> => {
    const started = await nativeModule()
      .startUpdate(Platform.OS === 'android' ? forced : undefined)
      .catch(() => false);
    if (started) return;

    const packageName = Application.applicationId;
    if (Platform.OS === 'android' && packageName) {
      await Linking.openURL(ENDPOINTS.STORE.PLAY(packageName));
      return;
    }
    throw new Error('Store unavailable');
  },
};
