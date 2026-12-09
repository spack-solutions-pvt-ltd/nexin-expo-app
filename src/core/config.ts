import { Platform } from 'react-native';

import Constants from 'expo-constants';
import { z } from 'zod';

import { isExpoGo } from '@/core/storage';
import { APP_ENVS, type AppEnv } from '@brand/env';
import brandMapStyle from '@brand/map-style.json';
import { parseBrand, type BrandConfig } from '@brand/schema';

export function readExtra(): Record<string, unknown> {
  const extra = Constants.expoConfig?.extra;
  if (!extra) {
    throw new Error('Missing expoConfig.extra. Is app.config.ts being used?');
  }
  return extra;
}

const API_VERSION = 'v1';

const ExtraEnvSchema = z.object({
  appEnv: z.enum(APP_ENVS),
  env: z.object({
    apiHost: z.url(),
    socketUrl: z.url(),
    clientToken: z.string().min(1),
  }),
});

export type Env = {
  APP_ENV: AppEnv;
  API_URL: string;
  SOCKET_URL: string;
  CLIENT_TOKEN: string;
};

export function buildEnv(extra: unknown): Env {
  const result = ExtraEnvSchema.safeParse(extra);
  if (!result.success) {
    throw new Error(`Invalid env in expoConfig.extra:\n${z.prettifyError(result.error)}`);
  }
  const { appEnv, env } = result.data;
  return {
    APP_ENV: appEnv,
    API_URL: `${env.apiHost.replace(/\/+$/, '')}/${API_VERSION}`,
    SOCKET_URL: env.socketUrl,
    CLIENT_TOKEN: env.clientToken,
  };
}

export const env: Env = buildEnv(readExtra());
export const { APP_ENV, API_URL, SOCKET_URL, CLIENT_TOKEN } = env;

export const brand: BrandConfig = parseBrand(readExtra().brand);

export const phonePattern = new RegExp(brand.phoneRegex);
export const regNoPattern = new RegExp(brand.regNoRegex);

export const mapBaseStyle = brandMapStyle;

const MapsExtraSchema = z
  .object({ googleOnIos: z.boolean(), googleOnAndroid: z.boolean() })
  .catch({ googleOnIos: false, googleOnAndroid: false });

const mapsExtra = MapsExtraSchema.parse(readExtra().maps);

// Without its own key (or in Expo Go) iOS falls back to Apple Maps.
export const googleMapsOnIos = mapsExtra.googleOnIos && !isExpoGo;
export const googleMapsOnAndroid = mapsExtra.googleOnAndroid;

// Push needs Firebase files for this build's app id (app.config.ts).
const pushExtra = z
  .object({ enabled: z.boolean(), ios: z.boolean() })
  .catch({ enabled: false, ios: false })
  .parse(readExtra().push);
export const pushEnabled = Platform.OS === 'ios' ? pushExtra.ios : pushExtra.enabled;

// Null keeps Sentry off.
export const sentryDsn = z
  .object({ dsn: z.url().nullable() })
  .catch({ dsn: null })
  .parse(readExtra().sentry).dsn;

export type { BrandConfig, ConnectorStatus } from '@brand/schema';
