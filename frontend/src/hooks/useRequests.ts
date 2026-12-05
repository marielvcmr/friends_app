import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  listFriendshipsApi,
  updateFriendshipApi,
  type FriendshipItem,
  type PublicUser,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

export type RequestsTab = 'received' | 'sent';

export interface MatchedFriend {
  peer: PublicUser;
  chatId?: string;
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function createDemoReceived(): FriendshipItem[] {
  return [
    {
      _id: 'demo-req-rx-1',
      requesterId: 'demo-user-kenji',
      recipientId: 'demo-me',
      status: 'pending',
      updatedAt: hoursAgoIso(2),
      commonInterests: ['food', 'photography'],
      peer: {
        _id: 'demo-user-kenji',
        username: 'kenji',
        name: 'Kenji',
        lastName: 'Mori',
        age: 28,
        bio: 'Product designer, ramen explorer and weekend cyclist.',
        interests: ['art', 'food', 'fitness', 'photography'],
        avatarMediaId: null,
        avatarColor: 'slate',
      },
    },
    {
      _id: 'demo-req-rx-2',
      requesterId: 'demo-user-elena',
      recipientId: 'demo-me',
      status: 'pending',
      updatedAt: hoursAgoIso(5),
      commonInterests: ['music', 'travel'],
      peer: {
        _id: 'demo-user-elena',
        username: 'elenavargas',
        name: 'Elena',
        lastName: 'Vargas',
        age: 25,
        bio: 'Vinyl collector, spontaneous road-trip planner, and sunset hiker.',
        interests: ['music', 'travel', 'nature', 'movies'],
        avatarMediaId: null,
        avatarColor: 'magenta',
      },
    },
  ];
}

function createDemoSent(): FriendshipItem[] {
  return [
    {
      _id: 'demo-req-tx-1',
      requesterId: 'demo-me',
      recipientId: 'demo-user-diego',
      status: 'pending',
      updatedAt: hoursAgoIso(3),
      commonInterests: ['tech', 'music'],
      peer: {
        _id: 'demo-user-diego',
        username: 'diegotorres',
        name: 'Diego',
        lastName: 'Torres',
        age: 26,
        bio: 'Full-stack tinkerer, espresso fan, and indie playlist maker.',
        interests: ['tech', 'music', 'cooking'],
        avatarMediaId: null,
        avatarColor: 'teal',
      },
    },
    {
      _id: 'demo-req-tx-2',
      requesterId: 'demo-me',
      recipientId: 'demo-user-valeria',
      status: 'pending',
      updatedAt: hoursAgoIso(19),
      commonInterests: ['reading', 'travel'],
      peer: {
        _id: 'demo-user-valeria',
        username: 'valeriasoto',
        name: 'Valeria',
        lastName: 'Soto',
        age: 24,
        bio: 'Sci-fi reader, board game night host, and amateur baker.',
        interests: ['reading', 'travel', 'cooking', 'pets'],
        avatarMediaId: null,
        avatarColor: 'blue',
      },
    },
  ];
}

export function useRequests() {
  const { token } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [activeTab, setActiveTab] = useState<RequestsTab>('received');
  const [received, setReceived] = useState<FriendshipItem[]>(() =>
    isLiveBackend ? [] : createDemoReceived()
  );
  const [sent, setSent] = useState<FriendshipItem[]>(() =>
    isLiveBackend ? [] : createDemoSent()
  );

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
    async (refreshing = false) => {
      if (!isLiveBackend) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (refreshing) {
        setIsRefreshing(true);
      } else {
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
    [isLiveBackend]
  );

  useEffect(() => {
    if (isLiveBackend) {
      fetchAll(false);
    } else {
      setIsLoading(false);
    }
  }, [isLiveBackend, fetchAll]);

  const refresh = useCallback(async () => {
    if (isLiveBackend) {
      await fetchAll(true);
    }
  }, [isLiveBackend, fetchAll]);

  const handleReceivedAction = useCallback(
    async (item: FriendshipItem, action: 'accept' | 'reject') => {
      if (processingIds[item._id]) return;

      setActionError(null);
      setProcessingIds((prev) => ({ ...prev, [item._id]: true }));

      try {
        let chatId: string | undefined;
        if (isLiveBackend) {
          const res = await updateFriendshipApi(item._id, action);
          chatId = res.chat?._id;
        }

        setReceived((prev) => prev.filter((req) => req._id !== item._id));

        if (action === 'accept') {
          setMatchedFriend({ peer: item.peer, chatId });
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
    [isLiveBackend, processingIds]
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
      if (processingIds[item._id]) return;

      setActionError(null);
      setProcessingIds((prev) => ({ ...prev, [item._id]: true }));

      try {
        if (isLiveBackend) {
          await updateFriendshipApi(item._id, 'cancel');
        }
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
    isDemoMode: !isLiveBackend,
    refresh,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    dismissMatch,
  };
}
