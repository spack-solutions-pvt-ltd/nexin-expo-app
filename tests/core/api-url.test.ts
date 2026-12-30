import type { InternalAxiosRequestConfig } from 'axios';

import { resolveEnv, type AppEnv } from '@brand/env';

import { api } from '@/core/api';
import { buildEnv } from '@/core/config';
import { clientConfigApi } from '@/features/client-config/api/clientConfig.api';

// The API lives under `${API_HOST}/v1/app` (src/core/config.ts).

const apiUrlFor = (appEnv: AppEnv, overrides?: { API_HOST?: string }) =>
  buildEnv({ appEnv, env: { ...resolveEnv(appEnv, overrides), clientToken: 't' } }).API_URL;

describe('API base URL', () => {
  // Hosts are per client (brand/env.ts), so only the /v1/app rule is checked here.
  it.each<AppEnv>(['development', 'staging', 'production'])('%s -> its host + /v1/app', appEnv => {
    expect(apiUrlFor(appEnv)).toBe(`${resolveEnv(appEnv).apiHost}/v1/app`);
  });

  it('an API_HOST override with a trailing slash still ends in a single /v1/app', () => {
    expect(apiUrlFor('production', { API_HOST: 'https://api.example.com/' })).toBe(
      'https://api.example.com/v1/app',
    );
  });

  it('client info is requested under /v1/app with the old query flags', async () => {
    const original = api.defaults.adapter;
    let sent: InternalAxiosRequestConfig | undefined;
    api.defaults.adapter = async config => {
      sent = config;
      return { config, status: 200, statusText: 'OK', headers: {}, data: { data: {} } };
    };

    await clientConfigApi.getConfig();
    api.defaults.adapter = original;

    expect(api.defaults.baseURL).toMatch(/[^/]\/v1\/app$/);
    expect(api.getUri(sent)).toBe(
      `${api.defaults.baseURL}/client/info?details=true&login=true&logo=true&clientDetails=true`,
    );
  });
});
