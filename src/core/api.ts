import {
  create as createAxios,
  isAxiosError,
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { StoreApi } from 'zustand';

import { API_URL, CLIENT_TOKEN } from '@/core/config';
import { ENDPOINTS } from '@/core/endpoints';
import { log } from '@/core/log';
import { sessionStore, type SessionState, type Tokens } from '@/core/session';

// ---- Errors ----

type ApiErrorKind = 'http' | 'network' | 'timeout' | 'unknown';

export type ApiError = Error & { kind: ApiErrorKind; status?: number; data?: unknown };

export function apiError(
  message: string,
  kind: ApiErrorKind,
  status?: number,
  data?: unknown,
): ApiError {
  return Object.assign(new Error(message), { name: 'ApiError', kind, status, data });
}

export const isApiError = (error: unknown): error is ApiError =>
  error instanceof Error && error.name === 'ApiError';

// The server's own message when it sent one, else the error's, else the fallback.
export function getErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (isAxiosError(error)) {
    const serverMessage = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (typeof serverMessage === 'string' && serverMessage.trim()) return serverMessage;
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;
  if (isAxiosError(error)) {
    const message = getErrorMessage(error);
    if (error.response)
      return apiError(message, 'http', error.response.status, error.response.data);
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
      return apiError(message, 'timeout');
    return apiError(message, 'network');
  }
  return apiError(getErrorMessage(error), 'unknown');
}

export function statusOf(error: unknown): number | undefined {
  if (isApiError(error)) return error.status;
  if (isAxiosError(error)) return error.response?.status;
  return undefined;
}

// A 4xx means the session is invalid or revoked (BLUEPRINT "401 refresh"). Network errors,
// timeouts, 5xx, 408 and 429 are temporary, so the session stays.
export const endsSession = (error: unknown): boolean => {
  const status = statusOf(error);
  return status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429;
};

// ---- Response envelope ----

export type Envelope<T> = {
  success?: boolean;
  message?: string;
  data: T;
  pagination?: Pagination;
};

type Pagination = {
  currentPage?: number;
  page?: number;
  totalPages?: number;
  total?: number;
  limit?: number;
};

export type Page<T> = { items: T[]; page: number; totalPages: number };

export function unwrap<T>(res: AxiosResponse<Envelope<T>>): T {
  return res.data.data;
}

export function toPage<T>(res: AxiosResponse<Envelope<T[] | null | undefined>>): Page<T> {
  const p = res.data.pagination;
  return {
    items: res.data.data ?? [],
    page: p?.currentPage ?? p?.page ?? 1,
    totalPages: p?.totalPages ?? 1,
  };
}

// ---- Client with auth ----

declare module 'axios' {
  interface AxiosRequestConfig {
    // Sent as-is and never refreshed on a 401; logout uses it after the session is cleared.
    authToken?: string | null;
  }
}

const API_TIMEOUT_MS = 20_000;

type ApiClientOptions = {
  baseURL: string;
  clientToken: string;
  // Where the tokens live. The app passes sessionStore; tests pass their own.
  session: StoreApi<SessionState>;
  // Tests swap in a fake refresh server.
  refreshClient?: AxiosInstance;
};

// What the interceptors remember about each request.
type TrackedRequest = InternalAxiosRequestConfig & {
  _retried?: boolean;
  _sentToken?: string | null;
  _sessionId?: number;
};

export function createApiClient({
  baseURL,
  clientToken,
  session,
  refreshClient = createAxios({ timeout: API_TIMEOUT_MS, withCredentials: true }),
}: ApiClientOptions): AxiosInstance {
  const client = createAxios({ baseURL, timeout: API_TIMEOUT_MS, withCredentials: true });
  const refreshUrl = `${baseURL}${ENDPOINTS.AUTH.REFRESH}`;
  // One refresh at a time per session; every 401 of that session waits for it.
  let refreshing: { sessionId: number; promise: Promise<void> } | null = null;

  async function refreshTokens(sessionId: number): Promise<void> {
    const refreshToken = session.getState().tokens?.refreshToken;
    if (!refreshToken) throw new Error('No refresh token');

    // A result that lands after a sign-out or a new sign-in belongs to the old session.
    const sameSession = () => session.getState().sessionId === sessionId;
    try {
      const res = await refreshClient.post(
        refreshUrl,
        { refreshToken },
        { headers: { 'x-client-token': clientToken } },
      );
      const tokens = readTokens(res.data);
      if (!tokens) throw new Error('Refresh response had no tokens');
      if (sameSession()) await session.getState().updateTokens(tokens);
    } catch (error) {
      const status = statusOf(error);
      if (!sameSession()) {
        log.warn('refresh finished after the session changed; ignored', { status });
      } else if (endsSession(error)) {
        log.warn('refresh rejected; ending session', { status });
        await session.getState().signOut();
      } else {
        log.warn('refresh failed; keeping session', { status });
      }
      throw toApiError(error);
    }
  }

  // Every request: the client token, plus the user's bearer token unless the caller set one.
  client.interceptors.request.use((config: TrackedRequest) => {
    const { tokens, sessionId } = session.getState();
    // A replay goes out only under the session that sent the original request.
    if (config._retried && config._sessionId !== sessionId) {
      throw apiError('Your session has ended. Please sign in again.', 'http', 401);
    }

    const token = config.authToken !== undefined ? config.authToken : (tokens?.accessToken ?? null);
    config._sentToken = token;
    config._sessionId = sessionId;
    config.headers.set('x-client-token', clientToken);
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    else config.headers.delete('Authorization');
    return config;
  });

  // A 401: refresh the tokens once, then send the request again. Any other error becomes an
  // ApiError.
  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as TrackedRequest | undefined;
    const { tokens, sessionId } = session.getState();
    if (
      !config ||
      error.response?.status !== 401 ||
      config._retried ||
      config.authToken !== undefined ||
      // Sent by a session that has since ended: never refresh or replay it with another login.
      config._sessionId !== sessionId ||
      !tokens?.refreshToken
    ) {
      throw toApiError(error);
    }
    config._retried = true;

    // Another request already refreshed after this one was sent: just replay.
    const refreshedMeanwhile = tokens.accessToken !== config._sentToken;
    if (refreshedMeanwhile && refreshing?.sessionId !== sessionId) return client.request(config);

    if (refreshing?.sessionId !== sessionId) {
      const promise: Promise<void> = refreshTokens(sessionId).finally(() => {
        if (refreshing?.promise === promise) refreshing = null;
      });
      refreshing = { sessionId, promise };
    }
    try {
      await refreshing.promise;
    } catch (refreshError) {
      // A temporary refresh failure surfaces as itself, so callers retry instead of signing out.
      if (session.getState().sessionId !== sessionId || endsSession(refreshError)) {
        throw toApiError(error);
      }
      throw refreshError;
    }

    if (session.getState().sessionId !== sessionId) throw toApiError(error);
    return client.request(config);
  });

  return client;
}

const readToken = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

// Login, fleet login and refresh all send this pair, at the top level or under data. The user*
// names win when both are sent (BLUEPRINT "auth/app/verify"); a blank token counts as missing.
export function readTokens(body: unknown): Tokens | null {
  const pick = (o: unknown): Tokens | null => {
    if (!o || typeof o !== 'object') return null;
    const r = o as Record<string, unknown>;
    const accessToken = readToken(r.userAccessToken) ?? readToken(r.accessToken);
    const refreshToken = readToken(r.userRefreshToken) ?? readToken(r.refreshToken);
    return accessToken && refreshToken ? { accessToken, refreshToken } : null;
  };
  return pick(body) ?? pick((body as { data?: unknown } | null)?.data);
}

// ---- App client ----

export const api = createApiClient({
  baseURL: API_URL,
  clientToken: CLIENT_TOKEN,
  session: sessionStore,
});
