import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { listChatsApi, listFriendshipsApi } from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  pendingRequestsCount: number;
  unreadChatsCount: number;
  refreshBadges: () => Promise<void>;
  setPendingRequestsCount: (count: number) => void;
  setUnreadChatsCount: (count: number) => void;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);
  const socketRef = useRef<Socket | null>(null);

  const refreshBadges = useCallback(async () => {
    if (!token || !env.isBackendConfigured) {
      setPendingRequestsCount(0);
      setUnreadChatsCount(0);
      return;
    }

    try {
      const [receivedRes, chatsRes] = await Promise.all([
        listFriendshipsApi({ status: 'received', page: 1, limit: 1 }),
        listChatsApi(1, 20),
      ]);
      setPendingRequestsCount(receivedRes.total);
      setUnreadChatsCount(
        typeof chatsRes.unreadChatCount === 'number'
          ? chatsRes.unreadChatCount
          : chatsRes.data.filter((c) => c.unreadCount > 0).length
      );
    } catch {
      // Non-blocking badge refresh
    }
  }, [token]);

  useEffect(() => {
    if (!isAuthenticated || !token || !env.isBackendConfigured || !env.socketUrl) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setIsConnected(false);
      setPendingRequestsCount(0);
      setUnreadChatsCount(0);
      return;
    }

    const nextSocket = io(env.socketUrl, {
      transports: ['websocket'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    socketRef.current = nextSocket;
    setSocket(nextSocket);

    const handleConnect = () => {
      setIsConnected(true);
      void refreshBadges();
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleConnectError = () => {
      setIsConnected(false);
    };

    const handleBadgeInvalidation = () => {
      void refreshBadges();
    };

    nextSocket.on('connect', handleConnect);
    nextSocket.on('disconnect', handleDisconnect);
    nextSocket.on('connect_error', handleConnectError);
    nextSocket.on('friendship:updated', handleBadgeInvalidation);
    nextSocket.on('chat:updated', handleBadgeInvalidation);
    nextSocket.on('chat:read', handleBadgeInvalidation);
    nextSocket.on('message:new', handleBadgeInvalidation);

    void refreshBadges();

    return () => {
      nextSocket.off('connect', handleConnect);
      nextSocket.off('disconnect', handleDisconnect);
      nextSocket.off('connect_error', handleConnectError);
      nextSocket.off('friendship:updated', handleBadgeInvalidation);
      nextSocket.off('chat:updated', handleBadgeInvalidation);
      nextSocket.off('chat:read', handleBadgeInvalidation);
      nextSocket.off('message:new', handleBadgeInvalidation);
      nextSocket.disconnect();
      if (socketRef.current === nextSocket) {
        socketRef.current = null;
      }
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, token, refreshBadges]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && isAuthenticated && token) {
        if (socketRef.current && !socketRef.current.connected) {
          socketRef.current.connect();
        }
        void refreshBadges();
      }
    });
    return () => subscription.remove();
  }, [isAuthenticated, token, refreshBadges]);

  const value = useMemo<SocketContextValue>(
    () => ({
      socket,
      isConnected,
      pendingRequestsCount,
      unreadChatsCount,
      refreshBadges,
      setPendingRequestsCount,
      setUnreadChatsCount,
    }),
    [
      socket,
      isConnected,
      pendingRequestsCount,
      unreadChatsCount,
      refreshBadges,
    ]
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used inside a SocketProvider.');
  }
  return ctx;
}
