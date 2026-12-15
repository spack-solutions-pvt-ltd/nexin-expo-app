import { Platform } from 'react-native';

import Constants from 'expo-constants';
import { z } from 'zod';

import { isExpoGo } from '@/core/storage';
import { APP_ENVS } from '@brand/env';
import brandMapStyle from '@brand/map-style.json';
import { parseBrand, type BrandConfig } from '@brand/schema';

// Everything app.config.ts put into this build: brand/, brand/env.ts and EAS env vars.
const extra = Constants.expoConfig?.extra;
if (!extra) {
  throw new Error('Missing expoConfig.extra. Is app.config.ts being used?');
}

// ---- Environment ----

const EnvSchema = z.object({
  appEnv: z.enum(APP_ENVS),
  env: z.object({
    apiHost: z.url(),
    socketUrl: z.url(),
    clientToken: z.string().min(1),
  }),
});

// Exported for tests. The API lives under /v1 of the host.
export function buildEnv(raw: unknown) {
  const result = EnvSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid env in expoConfig.extra:\n${z.prettifyError(result.error)}`);
  }

  const { appEnv, env } = result.data;
  return {
    APP_ENV: appEnv,
    API_URL: `${env.apiHost.replace(/\/+$/, '')}/v1`,
    SOCKET_URL: env.socketUrl,
    CLIENT_TOKEN: env.clientToken,
  };
}

export const { APP_ENV, API_URL, SOCKET_URL, CLIENT_TOKEN } = buildEnv(extra);

// ---- Brand ----

export const brand: BrandConfig = parseBrand(extra.brand);
export const phonePattern = new RegExp(brand.phoneRegex);
export const regNoPattern = new RegExp(brand.regNoRegex);
export const mapBaseStyle = brandMapStyle;

// ---- Build switches (a missing or malformed one is off) ----

const switches = z
  .object({
    maps: z
      .object({ googleOnIos: z.boolean(), googleOnAndroid: z.boolean() })
      .catch({ googleOnIos: false, googleOnAndroid: false }),
    push: z
      .object({ enabled: z.boolean(), ios: z.boolean() })
      .catch({ enabled: false, ios: false }),
    sentry: z.object({ dsn: z.url().nullable() }).catch({ dsn: null }),
  })
  .parse(extra);

// Without its own key (or in Expo Go) iOS falls back to Apple Maps.
export const googleMapsOnIos = switches.maps.googleOnIos && !isExpoGo;
export const googleMapsOnAndroid = switches.maps.googleOnAndroid;
// Push needs Firebase files for this build's app id (app.config.ts).
export const pushEnabled = Platform.OS === 'ios' ? switches.push.ios : switches.push.enabled;
export const sentryDsn = switches.sentry.dsn;

export type { BrandConfig, ConnectorStatus } from '@brand/schema';
