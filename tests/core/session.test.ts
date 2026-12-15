import { createSessionStore } from '@/core/session';
import { KV_KEYS, kv, type SecureStorage } from '@/core/storage';

jest.mock('@/core/log');

function fakeSecure(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  let failRemoves = false;
  let failSetsFor: string | null = null;
  const storage: SecureStorage = {
    get: async k => map.get(k) ?? null,
    set: async (k, v) => {
      if (failSetsFor === k) throw new Error('keychain error');
      map.set(k, v);
    },
    remove: async k => {
      if (failRemoves) throw new Error('keychain error');
      map.delete(k);
    },
  };
  return {
    storage,
    map,
    failRemoves: (fail = true) => (failRemoves = fail),
    failSetsFor: (key: string | null) => (failSetsFor = key),
  };
}

const T = { accessToken: 'a', refreshToken: 'r' };
const F = { accessToken: 'fa', refreshToken: 'fr' };

describe('session store', () => {
  beforeEach(() => kv.remove(KV_KEYS.tokensUnsafe));

  it('hydrates signed out when nothing is stored', async () => {
    const s = createSessionStore(fakeSecure().storage);
    expect(s.getState().status).toBe('loading');
    await s.getState().hydrate();
    expect(s.getState()).toMatchObject({ status: 'ready', mode: 'none', tokens: null });
  });

  it('hydrates a consumer or fleet session from SecureStore', async () => {
    const c = createSessionStore(fakeSecure({ access_token: 'a', refresh_token: 'r' }).storage);
    await c.getState().hydrate();
    expect(c.getState()).toMatchObject({ mode: 'consumer', tokens: T });

    const f = createSessionStore(fakeSecure({ fleetToken: 'fa', fleetRefreshToken: 'fr' }).storage);
    await f.getState().hydrate();
    expect(f.getState()).toMatchObject({ mode: 'fleet', tokens: F });
  });

  it('with both sessions stored, keeps consumer and deletes fleet (bug 12)', async () => {
    const fake = fakeSecure({
      access_token: 'a',
      refresh_token: 'r',
      fleetToken: 'fa',
      fleetRefreshToken: 'fr',
    });
    const s = createSessionStore(fake.storage);
    await s.getState().hydrate();
    expect(s.getState().mode).toBe('consumer');
    expect([...fake.map.keys()].sort()).toEqual(['access_token', 'refresh_token']);
  });

  it('signing in to one mode clears the other', async () => {
    const fake = fakeSecure({ access_token: 'a', refresh_token: 'r' });
    const s = createSessionStore(fake.storage);
    await s.getState().hydrate();
    await s.getState().signIn('fleet', F);
    expect(s.getState()).toMatchObject({ mode: 'fleet', tokens: F });
    expect(Object.fromEntries(fake.map)).toEqual({ fleetToken: 'fa', fleetRefreshToken: 'fr' });
  });

  it('updateTokens saves to the active mode keys only', async () => {
    const fake = fakeSecure();
    const s = createSessionStore(fake.storage);
    await s.getState().signIn('fleet', F);
    await s.getState().updateTokens({ accessToken: 'fa2', refreshToken: 'fr2' });
    expect(Object.fromEntries(fake.map)).toEqual({ fleetToken: 'fa2', fleetRefreshToken: 'fr2' });
  });

  it('signOut clears locally even when deleting from storage fails', async () => {
    const fake = fakeSecure();
    const s = createSessionStore(fake.storage);
    await s.getState().signIn('consumer', T);
    fake.failRemoves();
    await s.getState().signOut();
    expect(s.getState()).toMatchObject({ mode: 'none', tokens: null });
  });

  it('sign-in and sign-out change the session id; a token refresh does not', async () => {
    const s = createSessionStore(fakeSecure().storage);
    const start = s.getState().sessionId;
    await s.getState().signIn('consumer', T);
    expect(s.getState().sessionId).toBe(start + 1);
    await s.getState().updateTokens({ accessToken: 'a2', refreshToken: 'r2' });
    expect(s.getState().sessionId).toBe(start + 1);
    await s.getState().signOut();
    expect(s.getState().sessionId).toBe(start + 2);
  });

  it('a token save that was already running never lands after a sign-out', async () => {
    const fake = fakeSecure();
    const s = createSessionStore(fake.storage);
    await s.getState().signIn('consumer', T);
    const save = s.getState().updateTokens({ accessToken: 'a2', refreshToken: 'r2' });
    const out = s.getState().signOut();
    await Promise.all([save, out]);
    expect(fake.map.size).toBe(0);
  });

  it('a failed delete at sign-out means the next launch wipes that login, not restores it', async () => {
    const fake = fakeSecure();
    const s = createSessionStore(fake.storage);
    await s.getState().signIn('consumer', T);
    fake.failRemoves();
    await s.getState().signOut();
    expect(fake.map.size).toBe(2); // the keychain still holds the old login

    fake.failRemoves(false);
    const next = createSessionStore(fake.storage);
    await next.getState().hydrate();
    expect(next.getState()).toMatchObject({ mode: 'none', tokens: null });
    expect(fake.map.size).toBe(0);
    expect(kv.getBoolean(KV_KEYS.tokensUnsafe)).toBeUndefined();
  });

  it('keeps starting signed out while the stored login still cannot be deleted', async () => {
    const fake = fakeSecure({ access_token: 'a', refresh_token: 'r' });
    kv.setBoolean(KV_KEYS.tokensUnsafe, true);
    fake.failRemoves();
    const s = createSessionStore(fake.storage);
    await s.getState().hydrate();
    expect(s.getState().mode).toBe('none');
    expect(kv.getBoolean(KV_KEYS.tokensUnsafe)).toBe(true);
  });

  it('a failed save at sign-in keeps this session but leaves nothing to restore', async () => {
    const fake = fakeSecure();
    fake.failSetsFor('refresh_token');
    const s = createSessionStore(fake.storage);
    await expect(s.getState().signIn('consumer', T)).resolves.toBeUndefined();
    expect(s.getState()).toMatchObject({ mode: 'consumer', tokens: T });
    expect(fake.map.size).toBe(0); // the half-saved access token is removed

    fake.failSetsFor(null);
    const next = createSessionStore(fake.storage);
    await next.getState().hydrate();
    expect(next.getState().mode).toBe('none');
  });

  it("a failed save during a refresh never brings back the account's old pair", async () => {
    const fake = fakeSecure();
    const s = createSessionStore(fake.storage);
    await s.getState().signIn('consumer', T);
    fake.failSetsFor('refresh_token');
    await expect(
      s.getState().updateTokens({ accessToken: 'a2', refreshToken: 'r2' }),
    ).resolves.toBeUndefined();
    expect(s.getState().tokens).toEqual({ accessToken: 'a2', refreshToken: 'r2' });

    fake.failSetsFor(null);
    const next = createSessionStore(fake.storage);
    await next.getState().hydrate();
    expect(next.getState().mode).toBe('none');
  });

  it('half a stored pair starts signed out and is removed', async () => {
    const fake = fakeSecure({ access_token: 'a' });
    const s = createSessionStore(fake.storage);
    await s.getState().hydrate();
    expect(s.getState().mode).toBe('none');
    expect(fake.map.size).toBe(0);
  });
});
