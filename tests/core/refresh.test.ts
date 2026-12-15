import {
  AxiosError,
  create as createAxios,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

import { createApiClient } from '@/core/api';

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

/** API server: accepts only the current valid token; records every request's headers. */
function setup(opts: {
  refreshAdapter: AxiosAdapter;
  serverDelay?: (url?: string) => Promise<void>;
}) {
  let access: string | null = 'old-access';
  let refreshToken: string | null = 'old-refresh';
  let sessionId = 1;
  const seen: { url?: string; auth?: string; clientToken?: string }[] = [];
  const onSessionExpired = jest.fn(() => {
    access = null;
    refreshToken = null;
  });

  const client = createApiClient({
    baseURL: 'https://api.test/v1',
    clientToken: 'tenant-1',
    getAccessToken: () => access,
    getRefreshToken: () => refreshToken,
    getSessionId: () => sessionId,
    saveTokens: t => {
      access = t.accessToken;
      refreshToken = t.refreshToken;
    },
    onSessionExpired,
    refreshClient: createAxios({ adapter: opts.refreshAdapter }),
  });

  client.defaults.adapter = async config => {
    const auth = String(config.headers.get('Authorization') ?? '');
    seen.push({ url: config.url, auth, clientToken: String(config.headers.get('x-client-token')) });
    await opts.serverDelay?.(config.url);
    if (auth !== 'Bearer new-access') fail(config, 401);
    return response(config, 200, { data: { url: config.url } });
  };

  // What signOut and signIn do to the store: new tokens (or none) under a new session id.
  const switchSession = (next: { access: string; refreshToken: string } | null) => {
    access = next?.access ?? null;
    refreshToken = next?.refreshToken ?? null;
    sessionId++;
  };

  return {
    client,
    seen,
    onSessionExpired,
    switchSession,
    tokens: () => ({ access, refreshToken }),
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
    const { client, seen, tokens } = setup({ refreshAdapter });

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
    const { client } = setup({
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
    const { client, seen, switchSession, tokens, onSessionExpired } = setup({ refreshAdapter });

    const call = client.get('/a');
    await new Promise(r => setTimeout(r, 10));
    switchSession(null);
    gate.resolve();

    await expect(call).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(tokens()).toEqual({ access: null, refreshToken: null });
    expect(seen).toHaveLength(1);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("new login during a refresh: the old refresh never overwrites the new user's tokens", async () => {
    const gate = deferred();
    const refreshAdapter: AxiosAdapter = async config => {
      await gate.promise;
      return response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    };
    const { client, seen, switchSession, tokens } = setup({ refreshAdapter });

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
    const { client, switchSession, onSessionExpired, tokens } = setup({ refreshAdapter });

    const call = client.get('/a');
    await new Promise(r => setTimeout(r, 10));
    switchSession({ access: 'user2-access', refreshToken: 'user2-refresh' });
    gate.resolve();

    await expect(call).rejects.toMatchObject({ status: 401 });
    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(tokens().access).toBe('user2-access');
  });

  it('a 401 sent by an earlier session never refreshes or replays', async () => {
    const late = deferred();
    const refreshAdapter = jest.fn<ReturnType<AxiosAdapter>, Parameters<AxiosAdapter>>();
    const { client, seen, switchSession } = setup({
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
    const { client, switchSession } = setup({ refreshAdapter });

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
    const { client } = setup({ refreshAdapter: jest.fn() });
    client.defaults.adapter = async config => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    };
    await expect(client.get('/a')).rejects.toMatchObject({ name: 'ApiError', kind: 'network' });
  });

  it('refresh 4xx ends the session and rejects with the original 401', async () => {
    const refreshAdapter: AxiosAdapter = async config => fail(config, 401);
    const { client, onSessionExpired } = setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it.each([403, 404, 422])('refresh %i also ends the session', async status => {
    const refreshAdapter: AxiosAdapter = async config => fail(config, status);
    const { client, onSessionExpired } = setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it.each([500, 503, 408, 429])(
    'refresh %i keeps the session and rejects with the refresh error, not the 401',
    async status => {
      const refreshAdapter: AxiosAdapter = async config => fail(config, status);
      const { client, onSessionExpired, tokens } = setup({ refreshAdapter });
      await expect(client.get('/a')).rejects.toMatchObject({ kind: 'http', status });
      expect(onSessionExpired).not.toHaveBeenCalled();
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
    const { client, onSessionExpired, tokens } = setup({ refreshAdapter });
    await expect(client.get('/a')).rejects.toMatchObject({ kind });
    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(tokens().refreshToken).toBe('old-refresh');
  });

  it('an explicit authToken is sent as-is and a 401 never triggers a refresh', async () => {
    const refreshAdapter = jest.fn<ReturnType<AxiosAdapter>, Parameters<AxiosAdapter>>();
    const { client, seen, onSessionExpired } = setup({ refreshAdapter });
    await expect(
      client.post('/auth/logout', undefined, { authToken: 'captured' }),
    ).rejects.toMatchObject({ kind: 'http', status: 401 });
    expect(seen.map(s => s.auth)).toEqual(['Bearer captured']);
    expect(refreshAdapter).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('sends x-client-token and the bearer token on every request', async () => {
    const refreshAdapter: AxiosAdapter = async config =>
      response(config, 200, { accessToken: 'new-access', refreshToken: 'new-refresh' });
    const { client, seen } = setup({ refreshAdapter });
    await client.get('/a');
    expect(seen.every(s => s.clientToken === 'tenant-1')).toBe(true);
    expect(seen.map(s => s.auth)).toEqual(['Bearer old-access', 'Bearer new-access']);
  });
});
