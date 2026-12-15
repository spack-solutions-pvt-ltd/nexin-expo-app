import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import NetInfo from '@react-native-community/netinfo';

import { useAuth } from '@/features/auth';

import { SOCKET_URL } from '@/core/config';
import { sessionStore } from '@/core/session';
import { createSocket, type SocketClient } from '@/core/socket';

import { SOCKET_EVENTS, type SocketListenEvent } from '../constants/protocol.constants';

type SocketHandler = (payload: unknown) => void;

type SocketContextType = {
  connected: boolean;
  join: (room: string) => void;
  subscribe: (event: SocketListenEvent, handler: SocketHandler) => () => void;
};

const SocketContext = createContext<SocketContextType | undefined>(undefined);

const getToken = () => sessionStore.getState().tokens?.accessToken ?? null;

// Rooms are joined again after every reconnect; the old app lost them.
export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const { mode, user } = useAuth();
  const userId = mode === 'consumer' ? (user?.id ?? null) : null;
  const socketRef = useRef<SocketClient | null>(null);
  const rooms = useRef(new Set<string>());
  const [connected, setConnected] = useState(false);

  const socket = useCallback(() => {
    socketRef.current ??= createSocket(SOCKET_URL, getToken);
    return socketRef.current;
  }, []);

  useEffect(() => {
    if (!userId) return;

    const client = socket();
    const joined = rooms.current;
    // Screens' effects run first, so rooms they joined are already here; keep them.
    joined.delete(userId);

    const onConnect = () => {
      setConnected(true);
      [userId, ...joined].forEach(room => client.emit(SOCKET_EVENTS.join, room));
    };
    const onDisconnect = () => setConnected(false);

    client.on('connect', onConnect);
    client.on('disconnect', onDisconnect);
    client.connect();

    // Back online: reconnect now instead of waiting for the next retry.
    const stopNetInfo = NetInfo.addEventListener(state => {
      if (state.isConnected && !client.connected) client.connect();
    });

    return () => {
      stopNetInfo();
      client.off('connect', onConnect);
      client.off('disconnect', onDisconnect);
      client.disconnect();
      joined.clear();
      setConnected(false);
    };
  }, [userId, socket]);

  const join = useCallback(
    (room: string) => {
      if (!userId || !room || room === userId || rooms.current.has(room)) return;

      rooms.current.add(room);
      const client = socket();
      if (client.connected) client.emit(SOCKET_EVENTS.join, room);
    },
    [userId, socket],
  );

  const subscribe = useCallback(
    (event: SocketListenEvent, handler: SocketHandler) => {
      const client = socket();
      client.on(event, handler);
      return () => {
        client.off(event, handler);
      };
    },
    [socket],
  );

  const value = useMemo(() => ({ connected, join, subscribe }), [connected, join, subscribe]);

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used inside SocketProvider');
  return context;
};
