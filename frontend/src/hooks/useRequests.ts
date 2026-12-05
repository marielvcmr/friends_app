import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ApiError,
  listFriendshipsApi,
  updateFriendshipApi,
  type FriendshipItem,
  type PublicUser,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { env } from '@/utils/env';

export type RequestsTab = 'received' | 'sent';

export interface MatchedFriend {
  peer: PublicUser;
  chatId?: string;
}

export function useRequests() {
  const { token } = useAuth();
  const { setPendingRequestsCount, socket } = useSocket();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [activeTab, setActiveTab] = useState<RequestsTab>('received');
  const [received, setReceived] = useState<FriendshipItem[]>([]);
  const [sent, setSent] = useState<FriendshipItem[]>([]);

  const [isLoading, setIsLoading] = useState(isLiveBackend);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<Record<string, boolean>>(
    {}
  );
  const [matchedFriend, setMatchedFriend] = useState<MatchedFriend | null>(
    null
  );

  const fetchAll = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (!isLiveBackend) {
        setReceived([]);
        setSent([]);
        setPendingRequestsCount(0);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else if (mode === 'initial') {
        setIsLoading(true);
      }
      setError(null);

      try {
        const [receivedRes, sentRes] = await Promise.all([
          listFriendshipsApi({ status: 'received', page: 1, limit: 50 }),
          listFriendshipsApi({ status: 'sent', page: 1, limit: 50 }),
        ]);

        setReceived(receivedRes.data);
        setSent(sentRes.data);
        setPendingRequestsCount(receivedRes.total);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Could not load friend requests. Pull to try again.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isLiveBackend, setPendingRequestsCount]
  );

  useEffect(() => {
    void fetchAll('initial');
  }, [fetchAll]);

  useFocusEffect(
    useCallback(() => {
      if (isLiveBackend) {
        void fetchAll('silent');
      }
    }, [isLiveBackend, fetchAll])
  );

  useEffect(() => {
    if (!socket || !isLiveBackend) return;
    const handleUpdate = () => {
      void fetchAll('silent');
    };
    socket.on('friendship:updated', handleUpdate);
    return () => {
      socket.off('friendship:updated', handleUpdate);
    };
  }, [socket, isLiveBackend, fetchAll]);

  const refresh = useCallback(async () => {
    await fetchAll('refresh');
  }, [fetchAll]);

  const handleReceivedAction = useCallback(
    async (item: FriendshipItem, action: 'accept' | 'reject') => {
      if (!isLiveBackend || processingIds[item._id]) return;

      setActionError(null);
      setProcessingIds((prev) => ({ ...prev, [item._id]: true }));

      try {
        const res = await updateFriendshipApi(item._id, action);

        setReceived((prev) => {
          const next = prev.filter((req) => req._id !== item._id);
          setPendingRequestsCount(next.length);
          return next;
        });

        if (action === 'accept') {
          setMatchedFriend({ peer: item.peer, chatId: res.chat?._id });
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setActionError(err.message);
        } else {
          setActionError(
            action === 'accept'
              ? 'Could not accept request. Please try again.'
              : 'Could not reject request. Please try again.'
          );
        }
      } finally {
        setProcessingIds((prev) => ({ ...prev, [item._id]: false }));
      }
    },
    [isLiveBackend, processingIds, setPendingRequestsCount]
  );

  const acceptRequest = useCallback(
    (item: FriendshipItem) => handleReceivedAction(item, 'accept'),
    [handleReceivedAction]
  );

  const rejectRequest = useCallback(
    (item: FriendshipItem) => handleReceivedAction(item, 'reject'),
    [handleReceivedAction]
  );

  const cancelRequest = useCallback(
    async (item: FriendshipItem) => {
      if (!isLiveBackend || processingIds[item._id]) return;

      setActionError(null);
      setProcessingIds((prev) => ({ ...prev, [item._id]: true }));

      try {
        await updateFriendshipApi(item._id, 'cancel');
        setSent((prev) => prev.filter((req) => req._id !== item._id));
      } catch (err) {
        if (err instanceof ApiError) {
          setActionError(err.message);
        } else {
          setActionError('Could not cancel request. Please try again.');
        }
      } finally {
        setProcessingIds((prev) => ({ ...prev, [item._id]: false }));
      }
    },
    [isLiveBackend, processingIds]
  );

  const dismissMatch = useCallback(() => {
    setMatchedFriend(null);
  }, []);

  return {
    activeTab,
    setActiveTab,
    received,
    sent,
    receivedCount: received.length,
    sentCount: sent.length,
    isLoading,
    isRefreshing,
    error,
    actionError,
    processingIds,
    matchedFriend,
    refresh,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    dismissMatch,
  };
}
