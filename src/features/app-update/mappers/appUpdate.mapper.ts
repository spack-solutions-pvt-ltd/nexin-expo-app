import { Platform } from 'react-native';

import { FORCED_PRIORITY } from '../constants/appUpdate.constants';
import type { AppUpdate, UpdateInfoDto } from '../types/appUpdate.types';

export const NONE: AppUpdate = { available: false, version: null, forced: false };

export const toAppUpdate = (info: UpdateInfoDto, os: typeof Platform.OS): AppUpdate => {
  if (!info.updateAvailable) return NONE;

  const android = os === 'android';
  return {
    available: true,
    version: android ? null : info.storeVersion?.trim() || null,
    forced: android && (info.serverPriority ?? 0) >= FORCED_PRIORITY,
  };
};
