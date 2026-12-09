import type { UpdateInfo } from 'expo-in-app-updates';

export type UpdateInfoDto = UpdateInfo;

export type AppUpdate = {
  available: boolean;
  // Android's store reports a build number, so it has none.
  version: string | null;
  forced: boolean;
};
