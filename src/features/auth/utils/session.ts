import { Platform } from 'react-native';

import type { StoreApi } from 'zustand';

import { fleetApi } from '@/features/fleet';

import { isRejected, statusOf } from '@/core/api';
import { APP_ENV } from '@/core/config';
import { log } from '@/core/log';
import { sessionStore, type SessionMode, type SessionState } from '@/core/session';
import { clearOtherBackendData, hydrateStorage, migrateLegacyStorage } from '@/core/storage';

import { authApi } from '../api/auth.api';
import { SESSION_CHECK_TIMEOUT_MS } from '../constants/auth.constants';

// Not pure: reads storage and calls the API.

export async function restoreSession(): Promise<void> {
  await hydrateStorage();
  try {
    await migrateLegacyStorage();
  } catch (error) {
    log.warn('legacy migration threw', { error: String(error) });
  }
  if (Platform.OS === 'ios') {
    try {
      await clearOtherBackendData(APP_ENV);
    } catch (error) {
      // The stored login may be another backend's, so don't use it this time.
      log.warn('backend check failed; starting signed out', { error: String(error) });
      sessionStore.setState({ status: 'ready', mode: 'none', tokens: null });
      return;
    }
  }
  await sessionStore.getState().hydrate();
}

export function classifySessionError(error: unknown): 'expired' | 'retryable' {
  return isRejected(error) ? 'expired' : 'retryable';
}

export const bootTimeoutError = (): Error =>
  Object.assign(new Error('Session check timed out'), { name: 'BootTimeoutError' });

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(bootTimeoutError()), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

type SessionLoaders = {
  loadUser: () => Promise<unknown>;
  loadDriver: () => Promise<unknown>;
};

// A 4xx signs out; network, 5xx or timeout keeps the tokens and shows retry.
export async function checkSession(
  loaders: SessionLoaders,
  timeoutMs = SESSION_CHECK_TIMEOUT_MS,
  store: StoreApi<SessionState> = sessionStore,
): Promise<'ready' | 'error'> {
  const { mode } = store.getState();
  if (mode === 'none') return 'ready';
  try {
    await withTimeout(mode === 'consumer' ? loaders.loadUser() : loaders.loadDriver(), timeoutMs);
    return 'ready';
  } catch (error) {
    if (classifySessionError(error) === 'expired') {
      log.info('stored session rejected; signing out', { status: statusOf(error) });
      await store.getState().signOut();
      return 'ready';
    }
    log.warn('session check failed; showing retry', { error: String(error) });
    return 'error';
  }
}

export async function serverLogout(mode: SessionMode, accessToken: string | null): Promise<void> {
  if (mode === 'fleet') await fleetApi.logout(accessToken);
  else if (mode === 'consumer') await authApi.logout(accessToken);
}
