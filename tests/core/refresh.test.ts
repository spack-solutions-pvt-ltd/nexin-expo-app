import {
  AxiosError,
  create as createAxios,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

import { createApiClient } from '@/core/api';
import { createSessionStore } from '@/core/session';
import type { SecureStorage } from '@/core/storage';

jest.mock('@/core/log');

function response(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): AxiosResponse {
  return { config, status, statusText: String(status), headers: {}, data };
}

function fail(config: InternalAxiosRequestConfig, status: number): never {
  const res = response(config, status, { message: `HTTP ${status}` });
  throw new AxiosError(`HTTP ${status}`, String(status), config, null, res);
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>(r => (resolve = r));
  return { promise, resolve };
}

function memoryStorage(): SecureStorage {
  const map = new Map<string, string>();
  return {
    get: async key => map.get(key) ?? null,
    set: async (key, value) => void map.set(key, value),
    remove: async key => void map.delete(key),
  };
}

/** API server: accepts only the current valid token; records every request's headers. */
async function setup(opts: {
  refreshAdapter: AxiosAdapter;
  serverDelay?: (url?: string) => Promise<void>;
}) {
  const session = createSessionStore(memoryStorage());
  await session.getState().signIn('consumer', {
    accessToken: 'old-access',
    refreshToken: 'old-refresh',
  });
  const seen: { url?: string; auth?: string; clientToken?: string }[] = [];

  const client = createApiClient({
    baseURL: 'https://api.test/v1',
    clientToken: 'tenant-1',
    session,
    refreshClient: createAxios({ adapter: opts.refreshAdapter }),
  });

  client.defaults.adapter = async config => {
    const auth = String(config.headers.get('Authorization') ?? '');
    seen.push({ url: config.url, auth, clientToken: String(config.headers.get('x-client-token')) });
    await opts.serverDelay?.(config.url);
    if (auth !== 'Bearer new-access') fail(config, 401);
    return response(config, 200, { data: { url: config.url } });
  };

  // What a sign-out (null) or a new sign-in does: new tokens, or none, under a new session id.
  let switches = 0;
  const switchSession = (next: { access: string; refreshToken: string } | null) => {
    switches++;
    const state = session.getState();
    void (next
      ? state.signIn('consumer', { accessToken: next.access, refreshToken: next.refreshToken })
      : state.signOut());
  };

  // Each sign-in or sign-out moves the session id by one; the rest came from the client.
  const firstSessionId = session.getState().sessionId;
  const refreshSignOuts = () => session.getState().sessionId - firstSessionId - switches;

  return {
    client,
    seen,
    session,
    refreshSignOuts,
    switchSession,
    tokens: () => ({
      access: session.getState().tokens?.accessToken ?? null,
      refreshToken: session.getState().tokens?.refreshToken ?? null,
    }),
  };
}

describe('401 refresh queue', () => {
  it('3 concurrent 401s cause exactly 1 refresh call, then all replay with the new token', async () => {
    const gate = deferred();
    const refreshAdapter = jest.fn<ReturnType<AxiosAdapter>, Parameters<AxiosAdapter>>(
      async config => {
        await gate.promise; // hold the refresh until all three 401s are in
        return response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
      },
    );
    const { client, seen, tokens } = await setup({ refreshAdapter });

    const calls = Promise.all(['/a', '/b', '/c'].map(u => client.get(u)));
    await new Promise(r => setTimeout(r, 10));
    expect(seen.filter(s => s.auth === 'Bearer old-access')).toHaveLength(3);
    gate.resolve();

    const results = await calls;
    expect(refreshAdapter).toHaveBeenCalledTimes(1);
    expect(results.map(r => r.data.data.url)).toEqual(['/a', '/b', '/c']);
    expect(tokens()).toEqual({ access: 'new-access', refreshToken: 'new-refresh' });

    const refreshCall = refreshAdapter.mock.calls[0][0];
    expect(refreshCall.url).toBe('https://api.test/v1/auth/refresh');
    expect(JSON.parse(refreshCall.data as string)).toEqual({ refreshToken: 'old-refresh' });
    expect(refreshCall.headers.get('x-client-token')).toBe('tenant-1');
  });

  it('a late 401 for an already-replaced token replays without a second refresh', async () => {
    const lateB = deferred();
    const refreshAdapter = jest.fn<ReturnType<AxiosAdapter>, Parameters<AxiosAdapter>>(
      async config =>
        response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' }),
    );
    const { client } = await setup({
      refreshAdapter,
      serverDelay: async url => {
        if (url === '/b') await lateB.promise;
      },
    });

    const b = client.get('/b'); // sent with old token, answers late
    await client.get('/a'); // 401 -> refresh -> replay succeeds
    lateB.resolve();
    await b;
    expect(refreshAdapter).toHaveBeenCalledTimes(1);
  });

  it('logout during a refresh: the new tokens are dropped and nothing is replayed', async () => {
    const gate = deferred();
    const refreshAdapter: AxiosAdapter = async config => {
      await gate.promise;
      return response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    };
    const { client, seen, switchSession, tokens, refreshSignOuts } = await setup({
      refreshAdapter,
    });

    const call = client.get('/a');
    await new Promise(r => setTimeout(r, 10));
    switchSession(null);
    gate.resolve();

    await expect(call).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(tokens()).toEqual({ access: null, refreshToken: null });
    expect(seen).toHaveLength(1);
    expect(refreshSignOuts()).toBe(0);
  });

  it("new login during a refresh: the old refresh never overwrites the new user's tokens", async () => {
    const gate = deferred();
    const refreshAdapter: AxiosAdapter = async config => {
      await gate.promise;
      return response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    };
    const { client, seen, switchSession, tokens } = await setup({ refreshAdapter });

    const call = client.get('/a');
    await new Promise(r => setTimeout(r, 10));
    switchSession({ access: 'user2-access', refreshToken: 'user2-refresh' });
    gate.resolve();

    await expect(call).rejects.toMatchObject({ status: 401 });
    expect(tokens()).toEqual({ access: 'user2-access', refreshToken: 'user2-refresh' });
    // The old request was not replayed with the new user's token.
    expect(seen.map(s => s.auth)).toEqual(['Bearer old-access']);
  });

  it('a refresh 401 that lands after a new login does not sign the new user out', async () => {
    const gate = deferred();
    const refreshAdapter: AxiosAdapter = async config => {
      await gate.promise;
      return fail(config, 401);
    };
    const { client, switchSession, refreshSignOuts, tokens } = await setup({ refreshAdapter });

    const call = client.get('/a');
    await new Promise(r => setTimeout(r, 10));
    switchSession({ access: 'user2-access', refreshToken: 'user2-refresh' });
    gate.resolve();

    await expect(call).rejects.toMatchObject({ status: 401 });
    expect(refreshSignOuts()).toBe(0);
    expect(tokens().access).toBe('user2-access');
  });

  it('a replay never goes out with a login that started after the refresh', async () => {
    const refreshAdapter: AxiosAdapter = async config =>
      response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    const { client, seen, switchSession, tokens } = await setup({ refreshAdapter });
    // Runs before the client's own request interceptor: a new login lands just before the replay.
    client.interceptors.request.use(config => {
      if ((config as { _retried?: boolean })._retried) {
        switchSession({ access: 'user2-access', refreshToken: 'user2-refresh' });
      }
      return config;
    });

    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(seen.map(s => s.auth)).toEqual(['Bearer old-access']);
    expect(tokens()).toEqual({ access: 'user2-access', refreshToken: 'user2-refresh' });
  });

  it('a 401 sent by an earlier session never refreshes or replays', async () => {
    const late = deferred();
    const refreshAdapter = jest.fn<ReturnType<AxiosAdapter>, Parameters<AxiosAdapter>>();
    const { client, seen, switchSession } = await setup({
      refreshAdapter,
      serverDelay: async url => {
        if (url === '/a') await late.promise;
      },
    });

    const call = client.get('/a');
    await new Promise(r => setTimeout(r, 10));
    switchSession({ access: 'user2-access', refreshToken: 'user2-refresh' });
    late.resolve();

    await expect(call).rejects.toMatchObject({ status: 401 });
    expect(refreshAdapter).not.toHaveBeenCalled();
    expect(seen).toHaveLength(1);
  });

  it("a second session gets its own refresh, not the first session's", async () => {
    const first = deferred();
    let calls = 0;
    const refreshAdapter: AxiosAdapter = async config => {
      calls++;
      if (calls === 1) await first.promise;
      return response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    };
    const { client, switchSession } = await setup({ refreshAdapter });

    const old = client.get('/old');
    await new Promise(r => setTimeout(r, 10));
    switchSession({ access: 'user2-access', refreshToken: 'user2-refresh' });

    const res = await client.get('/b');
    expect(res.data.data.url).toBe('/b');
    expect(calls).toBe(2);

    first.resolve();
    await expect(old).rejects.toMatchObject({ status: 401 });
  });

  it('a request that never reaches the server rejects as a network error', async () => {
    const { client } = await setup({ refreshAdapter: jest.fn() });
    client.defaults.adapter = async config => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    };
    await expect(client.get('/a')).rejects.toMatchObject({ name: 'ApiError', kind: 'network' });
  });

  it('refresh 4xx ends the session and rejects with the original 401', async () => {
    const refreshAdapter: AxiosAdapter = async config => fail(config, 401);
    const { client, refreshSignOuts } = await setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(refreshSignOuts()).toBe(1);
  });

  it.each([403, 404, 422])('refresh %i also ends the session', async status => {
    const refreshAdapter: AxiosAdapter = async config => fail(config, status);
    const { client, refreshSignOuts } = await setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(refreshSignOuts()).toBe(1);
  });

  it.each([500, 503, 408, 429])(
    'refresh %i keeps the session and rejects with the refresh error, not the 401',
    async status => {
      const refreshAdapter: AxiosAdapter = async config => fail(config, status);
      const { client, refreshSignOuts, tokens } = await setup({ refreshAdapter });
      await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status });
      expect(refreshSignOuts()).toBe(0);
      expect(tokens().refreshToken).toBe('old-refresh');
    },
  );

  it.each([
    ['ERR_NETWORK', 'network'],
    ['ECONNABORTED', 'timeout'],
  ])('refresh %s keeps the session and rejects as %s', async (code, kind) => {
    const refreshAdapter: AxiosAdapter = async config => {
      throw new AxiosError('no answer', code, config);
    };
    const { client, refreshSignOuts, tokens } = await setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ kind });
    expect(refreshSignOuts()).toBe(0);
    expect(tokens().refreshToken).toBe('old-refresh');
  });

  it('a refresh answer with a blank token keeps the session and saves nothing', async () => {
    const refreshAdapter: AxiosAdapter = async config =>
      response(config, 200, { accessToken: ' ', refreshToken: 'new-refresh' });
    const { client, refreshSignOuts, tokens } = await setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ name: 'ApiError' });
    expect(refreshSignOuts()).toBe(0);
    expect(tokens()).toEqual({ access: 'old-access', refreshToken: 'old-refresh' });
  });

  it('reads refreshed tokens under data and trims them', async () => {
    const refreshAdapter: AxiosAdapter = async config =>
      response(config, 200, { data: { accessToken: ' new-access ', refreshToken: 'new-refresh' } });
    const { client, tokens } = await setup({ refreshAdapter });
    await client.get('/a');
    expect(tokens()).toEqual({ access: 'new-access', refreshToken: 'new-refresh' });
  });

  it('an explicit authToken is sent as-is and a 401 never triggers a refresh', async () => {
    const refreshAdapter = jest.fn<ReturnType<AxiosAdapter>, Parameters<AxiosAdapter>>();
    const { client, seen, refreshSignOuts } = await setup({ refreshAdapter });
    await expect(
      client.post('/auth/logout', undefined, { authToken: 'captured' }),
    ).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(seen.map(s => s.auth)).toEqual(['Bearer captured']);
    expect(refreshAdapter).not.toHaveBeenCalled();
    expect(refreshSignOuts()).toBe(0);
  });

  it('sends x-client-token and the bearer token on every request', async () => {
    const refreshAdapter: AxiosAdapter = async config =>
      response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    const { client, seen } = await setup({ refreshAdapter });
    await client.get('/a');
    expect(seen.every(s => s.clientToken === 'tenant-1')).toBe(true);
    expect(seen.map(s => s.auth)).toEqual(['Bearer old-access', 'Bearer new-access']);
  });
});
