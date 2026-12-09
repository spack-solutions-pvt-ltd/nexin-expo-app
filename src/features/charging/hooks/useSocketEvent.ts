import { useEffect, useEffectEvent } from 'react';

import { useSocket } from './useSocket';
import type { SocketListenEvent } from '../constants/protocol.constants';

// Removes only its own handler; the old app's socket.off(event) removed all.
export const useSocketEvent = (event: SocketListenEvent, handler: (payload: unknown) => void) => {
  const { subscribe } = useSocket();
  const onEvent = useEffectEvent(handler);

  useEffect(() => subscribe(event, payload => onEvent(payload)), [event, subscribe]);
};
