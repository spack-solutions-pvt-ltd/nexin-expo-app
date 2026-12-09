import { io, type Socket } from 'socket.io-client';

export type SocketClient = Socket;

export const SOCKET_RECONNECT_DELAY_MS = 2_000;
export const SOCKET_RECONNECT_DELAY_MAX_MS = 10_000;

// Retries forever and reads the current token on every (re)connect.
export function createSocket(url: string, getToken: () => string | null): SocketClient {
  return io(url, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: SOCKET_RECONNECT_DELAY_MS,
    reconnectionDelayMax: SOCKET_RECONNECT_DELAY_MAX_MS,
    // TODO(backend): the old app sent no auth; OPEN_QUESTIONS #34.
    auth: cb => cb({ token: getToken() }),
  });
}
