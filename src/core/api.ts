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
//
// Every request carries two headers: x-client-token (which brand's app) and
// Authorization: Bearer <access token> (which user). When the server answers 401 (access token
// expired), the client gets new tokens from /auth/refresh once and sends the request again.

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

// An axios request plus what we note on it when it is sent.
type TrackedRequest = InternalAxiosRequestConfig & {
  retried?: boolean;
  sentToken?: string | null;
  sentSessionId?: number;
};

export function createApiClient({
  baseURL,
  clientToken,
  session,
  refreshClient = createAxios({ timeout: API_TIMEOUT_MS, withCredentials: true }),
}: ApiClientOptions): AxiosInstance {
  const client = createAxios({ baseURL, timeout: API_TIMEOUT_MS, withCredentials: true });
  const refreshUrl = `${baseURL}${ENDPOINTS.AUTH.REFRESH}`;

  // sessionId changes on every sign-in and sign-out, so it tells us "is this still the same
  // user who sent the request?"
  const currentSessionId = () => session.getState().sessionId;

  // 1. Before every request: add the headers and note who sent it.
  client.interceptors.request.use((request: TrackedRequest) => {
    const { tokens, sessionId } = session.getState();

    // Safety: a retried request must never go out with another user's token.
    if (request.retried && request.sentSessionId !== sessionId) {
      throw apiError('Your session has ended. Please sign in again.', 'http', 401);
    }

    // Logout passes its own token; every other request uses the signed-in user's token.
    const token =
      request.authToken !== undefined ? request.authToken : (tokens?.accessToken ?? null);

    request.headers.set('x-client-token', clientToken);
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    else request.headers.delete('Authorization');

    request.sentToken = token;
    request.sentSessionId = sessionId;
    return request;
  });

  // 2. After a failed request: on a 401, refresh and send it again. Any other error becomes an
  // ApiError.
  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const request = error.config as TrackedRequest | undefined;
    if (!request || !shouldRefresh(error, request)) throw toApiError(error);

    request.retried = true;
    const sessionId = currentSessionId();

    try {
      await refreshOnce(sessionId, request.sentToken ?? null);
    } catch (refreshError) {
      // Network error, timeout or 5xx: the user stays signed in, so show that error to retry.
      if (currentSessionId() === sessionId && !endsSession(refreshError)) throw refreshError;
      // The session is over (refresh said no, or the user signed out): report the 401.
      throw toApiError(error);
    }

    // The user may have signed out or switched account while we waited.
    if (currentSessionId() !== sessionId) throw toApiError(error);

    // Same request again; the request interceptor puts in the new token.
    return client.request(request);
  });

  function shouldRefresh(error: AxiosError, request: TrackedRequest): boolean {
    if (error.response?.status !== 401) return false;
    // Already refreshed once: a second 401 is final.
    if (request.retried) return false;
    // Logout sends a fixed token and must never refresh.
    if (request.authToken !== undefined) return false;
    // Sent by a user who has since signed out: never refresh it with another login.
    if (request.sentSessionId !== currentSessionId()) return false;
    return Boolean(session.getState().tokens?.refreshToken);
  }

  // Many requests can get a 401 at the same moment. They all wait for one refresh.
  let refreshing: { sessionId: number; promise: Promise<void> } | null = null;

  function refreshOnce(sessionId: number, sentToken: string | null): Promise<void> {
    // A refresh for this user is already running: wait for it.
    if (refreshing?.sessionId === sessionId) return refreshing.promise;

    // Another request already refreshed after this one was sent: the new token is ready.
    if (session.getState().tokens?.accessToken !== sentToken) return Promise.resolve();

    const promise = refreshTokens(sessionId).finally(() => {
      // Done: let the next 401 start a new refresh (unless a newer one already took the slot).
      if (refreshing?.promise === promise) refreshing = null;
    });
    refreshing = { sessionId, promise };
    return promise;
  }

  // Calls /auth/refresh and saves the new tokens. A 4xx signs the user out.
  async function refreshTokens(sessionId: number): Promise<void> {
    const refreshToken = session.getState().tokens?.refreshToken;
    if (!refreshToken) throw new Error('No refresh token');

    // An answer that arrives after a sign-out or a new sign-in belongs to the old user: drop it.
    const stillSameUser = () => currentSessionId() === sessionId;

    try {
      const res = await refreshClient.post(
        refreshUrl,
        { refreshToken },
        { headers: { 'x-client-token': clientToken } },
      );
      const tokens = readTokens(res.data);
      if (!tokens) throw new Error('Refresh response had no tokens');
      if (stillSameUser()) await session.getState().updateTokens(tokens);
    } catch (error) {
      const status = statusOf(error);
      if (!stillSameUser()) {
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

  return client;
}

// Login, fleet login and refresh all send this pair, at the top level or under data.
export function readTokens(body: unknown): Tokens | null {
  return tokensIn(body) ?? tokensIn((body as { data?: unknown } | null)?.data);
}

// The user* names win when both are sent (BLUEPRINT "auth/app/verify"); a blank token counts as
// missing.
function tokensIn(value: unknown): Tokens | null {
  if (!value || typeof value !== 'object') return null;

  const fields = value as Record<string, unknown>;
  const accessToken = cleanToken(fields.userAccessToken) ?? cleanToken(fields.accessToken);
  const refreshToken = cleanToken(fields.userRefreshToken) ?? cleanToken(fields.refreshToken);
  return accessToken && refreshToken ? { accessToken, refreshToken } : null;
}

const cleanToken = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

// ---- App client ----

export const api = createApiClient({
  baseURL: API_URL,
  clientToken: CLIENT_TOKEN,
  session: sessionStore,
});
