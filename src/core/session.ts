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

// Where each login's tokens live in SecureStore: [access token key, refresh token key].
const TOKEN_KEYS: Record<SignedInMode, SecureKey[]> = {
  consumer: [SECURE_KEYS.accessToken, SECURE_KEYS.refreshToken],
  fleet: [SECURE_KEYS.fleetToken, SECURE_KEYS.fleetRefreshToken],
};
const ALL_TOKEN_KEYS = [...TOKEN_KEYS.consumer, ...TOKEN_KEYS.fleet];

// A SecureStore save or delete failed, so the phone may hold wrong tokens. The app keeps
// working now; the next app start deletes them and starts signed out.
const wipeOnNextStart = (reason: string, error?: unknown) => {
  kv.setBoolean(KV_KEYS.tokensUnsafe, true);
  log.warn('stored tokens are unsafe', { reason, error: error && String(error) });
};

// Tries every key even if one fails. Returns true only if all were deleted.
const deleteKeys = async (storage: SecureStorage, keys: SecureKey[]): Promise<boolean> => {
  const results = await Promise.allSettled(keys.map(key => storage.remove(key)));
  return results.every(result => result.status === 'fulfilled');
};

const saveTokens = async (storage: SecureStorage, mode: SignedInMode, tokens: Tokens) => {
  const [accessKey, refreshKey] = TOKEN_KEYS[mode];
  try {
    await storage.set(accessKey, tokens.accessToken);
    await storage.set(refreshKey, tokens.refreshToken);
  } catch (error) {
    wipeOnNextStart('save failed', error);
    await deleteKeys(storage, TOKEN_KEYS[mode]);
  }
};

// Both tokens of a saved login, or null. Half a pair can't sign in, so it is deleted.
const readSavedTokens = async (storage: SecureStorage, mode: SignedInMode) => {
  const [accessKey, refreshKey] = TOKEN_KEYS[mode];
  const accessToken = await storage.get(accessKey);
  const refreshToken = await storage.get(refreshKey);

  if (accessToken && refreshToken) return { accessToken, refreshToken };
  if (accessToken || refreshToken) await deleteKeys(storage, TOKEN_KEYS[mode]);
  return null;
};

type SavedLogin = { mode: SessionMode; tokens: Tokens | null };
const SIGNED_OUT: SavedLogin = { mode: 'none', tokens: null };

// What the app starts with: the saved login, or signed out.
const loadSavedLogin = async (storage: SecureStorage): Promise<SavedLogin> => {
  try {
    // A save or delete failed last time: delete everything and start signed out.
    if (kv.getBoolean(KV_KEYS.tokensUnsafe)) {
      if (await deleteKeys(storage, ALL_TOKEN_KEYS)) kv.remove(KV_KEYS.tokensUnsafe);
      return SIGNED_OUT;
    }

    const consumerTokens = await readSavedTokens(storage, 'consumer');
    const fleetTokens = await readSavedTokens(storage, 'fleet');

    if (consumerTokens) {
      // Both saved: keep the consumer login, delete the fleet one.
      await deleteKeys(storage, TOKEN_KEYS.fleet);
      return { mode: 'consumer', tokens: consumerTokens };
    }
    if (fleetTokens) return { mode: 'fleet', tokens: fleetTokens };
    return SIGNED_OUT;
  } catch (error) {
    log.warn('session hydrate failed; starting signed out', { error: String(error) });
    return SIGNED_OUT;
  }
};

export const createSessionStore = (storage: SecureStorage = secure) => {
  // SecureStore writes run one after another, in the order they were asked for. Otherwise a slow
  // save from before a sign-out could finish after it and bring the tokens back.
  let lastWrite = Promise.resolve();
  const inOrder = (write: () => Promise<void>): Promise<void> => {
    lastWrite = lastWrite.then(write, write); // runs even if the previous write failed
    return lastWrite;
  };

  return createStore<SessionState>()((set, get) => ({
    status: 'loading',
    mode: 'none',
    tokens: null,
    sessionId: 0,

    // App start: load the saved login.
    hydrate: () =>
      inOrder(async () => {
        const sessionId = get().sessionId + 1;
        const { mode, tokens } = await loadSavedLogin(storage);
        set({ status: 'ready', mode, tokens, sessionId });
      }),

    // The app switches at once; the phone keeps one login, so the other one is deleted.
    signIn: (mode, tokens) => {
      set({ status: 'ready', mode, tokens, sessionId: get().sessionId + 1 });

      const otherMode = mode === 'consumer' ? 'fleet' : 'consumer';
      return inOrder(async () => {
        const deleted = await deleteKeys(storage, TOKEN_KEYS[otherMode]);
        if (!deleted) wipeOnNextStart('could not delete the other login');
        await saveTokens(storage, mode, tokens);
      });
    },

    // After a token refresh. Same user, so sessionId stays.
    updateTokens: tokens => {
      const { mode } = get();
      if (mode === 'none') return Promise.resolve();

      set({ tokens });
      return inOrder(() => saveTokens(storage, mode, tokens));
    },

    signOut: () => {
      set({ status: 'ready', mode: 'none', tokens: null, sessionId: get().sessionId + 1 });
      return inOrder(async () => {
        const deleted = await deleteKeys(storage, ALL_TOKEN_KEYS);
        if (!deleted) wipeOnNextStart('delete failed');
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
