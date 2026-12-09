// Event names from the old app; payloads are undocumented (OPEN_QUESTIONS #34).

export const SOCKET_EVENTS = {
  // emit: join a room (user id, then charger id, then session id)
  join: 'join',
  // listen
  startTransaction: 'StartTransaction',
  status: 'status',
  meterValue: 'meterValue',
  stopTransaction: 'StopTransaction',
} as const;

export type SocketListenEvent = Exclude<
  (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS],
  typeof SOCKET_EVENTS.join
>;

// The old app's value.
export const START_TIMEOUT_MS = 90_000;

// Re-fetch this often while the socket is down (meterValue can't arrive).
export const SESSION_POLL_MS = 15_000;

// The old app waited for StopTransaction forever.
export const STOP_POLL_MS = 3_000;
export const STOP_TIMEOUT_MS = 60_000;

export const CHARGING_LOG = '[charging]';
