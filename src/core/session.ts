import { createStore, useStore, type StoreApi } from 'zustand';

import { log } from '@/core/log';
import {
  KV_KEYS,
  SECURE_KEYS,
  kv,
  secure,
  type SecureKey,
  type SecureStorage,
} from '@/core/storage';

export type Tokens = { accessToken: string; refreshToken: string };

export type SessionMode = 'none' | 'consumer' | 'fleet';
type SignedInMode = Exclude<SessionMode, 'none'>;

export type SessionState = {
  status: 'loading' | 'ready';
  mode: SessionMode;
  tokens: Tokens | null;
  // Changes on every sign-in and sign-out, never on a token refresh.
  sessionId: number;
  hydrate: () => Promise<void>;
  signIn: (mode: SignedInMode, tokens: Tokens) => Promise<void>;
  updateTokens: (tokens: Tokens) => Promise<void>;
  signOut: () => Promise<void>;
};

export type ServerLogout = (mode: SignedInMode, accessToken: string | null) => Promise<void>;

const CONSUMER_KEYS: SecureKey[] = [SECURE_KEYS.accessToken, SECURE_KEYS.refreshToken];
const FLEET_KEYS: SecureKey[] = [SECURE_KEYS.fleetToken, SECURE_KEYS.fleetRefreshToken];
const ALL_KEYS: SecureKey[] = [...CONSUMER_KEYS, ...FLEET_KEYS];

const keysFor = (mode: SignedInMode) => (mode === 'consumer' ? CONSUMER_KEYS : FLEET_KEYS);

const signedOut = { status: 'ready', mode: 'none', tokens: null } as const;

// The session in memory stays usable; the next launch starts signed out instead of
// restoring a half-saved or signed-out login.
const markTokensUnsafe = (reason: string, error?: unknown) => {
  kv.setBoolean(KV_KEYS.tokensUnsafe, true);
  log.warn(
    `stored tokens are unsafe: ${reason}`,
    error === undefined ? undefined : { error: String(error) },
  );
};

const removeTokens = async (storage: SecureStorage, keys: SecureKey[]): Promise<boolean> => {
  const results = await Promise.allSettled(keys.map(key => storage.remove(key)));
  return results.every(result => result.status === 'fulfilled');
};

const saveTokens = async (storage: SecureStorage, mode: SignedInMode, tokens: Tokens) => {
  const [accessKey, refreshKey] = keysFor(mode);
  try {
    await storage.set(accessKey, tokens.accessToken);
    await storage.set(refreshKey, tokens.refreshToken);
  } catch (error) {
    markTokensUnsafe('save failed', error);
    await removeTokens(storage, keysFor(mode));
  }
};

const readTokens = async (storage: SecureStorage, mode: SignedInMode) => {
  const [accessKey, refreshKey] = keysFor(mode);
  const accessToken = await storage.get(accessKey);
  const refreshToken = await storage.get(refreshKey);

  if (accessToken && refreshToken) return { accessToken, refreshToken };
  // Half a pair can't sign in; don't leave it behind.
  if (accessToken || refreshToken) await removeTokens(storage, keysFor(mode));
  return null;
};

export const createSessionStore = (storage: SecureStorage = secure) => {
  // Writes run one at a time in call order, so a late save never lands after a sign-out.
  let writes = Promise.resolve();
  const queue = (task: () => Promise<void>): Promise<void> => {
    writes = writes.then(task, task);
    return writes;
  };

  return createStore<SessionState>()((set, get) => ({
    status: 'loading',
    mode: 'none',
    tokens: null,
    sessionId: 0,

    hydrate: () =>
      queue(async () => {
        const sessionId = get().sessionId + 1;
        try {
          if (kv.getBoolean(KV_KEYS.tokensUnsafe)) {
            if (await removeTokens(storage, ALL_KEYS)) kv.remove(KV_KEYS.tokensUnsafe);
            set({ ...signedOut, sessionId });
            return;
          }

          const consumerTokens = await readTokens(storage, 'consumer');
          const fleetTokens = await readTokens(storage, 'fleet');

          if (consumerTokens) {
            // Both sessions stored: keep the consumer one, drop the fleet one.
            await removeTokens(storage, FLEET_KEYS);
            set({ status: 'ready', mode: 'consumer', tokens: consumerTokens, sessionId });
            return;
          }

          if (fleetTokens) {
            set({ status: 'ready', mode: 'fleet', tokens: fleetTokens, sessionId });
            return;
          }

          set({ ...signedOut, sessionId });
        } catch (error) {
          log.warn('session hydrate failed; starting signed out', { error: String(error) });
          set({ ...signedOut, sessionId });
        }
      }),

    signIn: (mode, tokens) => {
      set({ status: 'ready', mode, tokens, sessionId: get().sessionId + 1 });

      const otherMode = mode === 'consumer' ? 'fleet' : 'consumer';
      return queue(async () => {
        if (!(await removeTokens(storage, keysFor(otherMode)))) {
          markTokensUnsafe('could not delete the other mode');
        }
        await saveTokens(storage, mode, tokens);
      });
    },

    updateTokens: tokens => {
      const { mode } = get();
      if (mode === 'none') return Promise.resolve();

      set({ tokens });
      return queue(() => saveTokens(storage, mode, tokens));
    },

    signOut: () => {
      set({ ...signedOut, sessionId: get().sessionId + 1 });
      return queue(async () => {
        if (!(await removeTokens(storage, ALL_KEYS))) markTokensUnsafe('delete failed');
      });
    },
  }));
};

export const sessionStore = createSessionStore();

export const useSession = <T>(selector: (state: SessionState) => T): T =>
  useStore(sessionStore, selector);

// Clear the phone first so the app reacts at once; tell the server after.
export const signOutThen = async (
  serverLogout: ServerLogout,
  store: StoreApi<SessionState> = sessionStore,
) => {
  const { mode, tokens } = store.getState();
  if (mode === 'none') return;

  await store.getState().signOut();

  serverLogout(mode, tokens?.accessToken ?? null).catch((error: unknown) =>
    log.warn('server logout failed; session already cleared locally', { error: String(error) }),
  );
};
