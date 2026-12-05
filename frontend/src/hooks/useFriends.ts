import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ApiError,
  listChatsApi,
  listFriendshipsApi,
  updateFriendshipApi,
  type ChatParticipant,
  type FriendshipItem,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

function createDemoFriends(): FriendshipItem[] {
  const now = new Date().toISOString();
  return [
    {
      _id: 'demo-friend-maya',
      requesterId: 'demo-me',
      recipientId: 'demo-peer-maya',
      status: 'accepted',
      updatedAt: now,
      commonInterests: ['music', 'photography', 'travel'],
      peer: {
        _id: 'demo-peer-maya',
        username: 'mayachen',
        name: 'Maya',
        lastName: 'Chen',
        age: 24,
        bio: 'Weekend film photographer, indie concert hunter, and ramen enthusiast.',
        interests: ['music', 'photography', 'travel', 'food', 'art'],
        avatarMediaId: null,
        avatarColor: 'purple',
      },
    },
    {
      _id: 'demo-friend-lucas',
      requesterId: 'demo-peer-lucas',
      recipientId: 'demo-me',
      status: 'accepted',
      updatedAt: now,
      commonInterests: ['tech', 'travel'],
      peer: {
        _id: 'demo-peer-lucas',
        username: 'lucasperez',
        name: 'Lucas',
        lastName: 'Perez',
        age: 26,
        bio: 'Building side projects by day, climbing and cooking pasta by night.',
        interests: ['tech', 'cooking', 'fitness', 'travel', 'movies'],
        avatarMediaId: null,
        avatarColor: 'magenta',
      },
    },
  ];
}

export function useFriends() {
  const { user, token } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [friends, setFriends] = useState<FriendshipItem[]>(() =>
    isLiveBackend ? [] : createDemoFriends()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(isLiveBackend);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Record<string, boolean>>({});

  const mainUser = useMemo<ChatParticipant>(() => {
    if (user) {
      return {
        _id: user._id,
        username: user.username,
        name: user.name,
        lastName: user.lastName,
        avatarColor: user.avatarColor,
        avatarMediaId: user.avatarMediaId,
      };
    }
    return {
      _id: 'demo-me',
      username: 'alexrivera',
      name: 'Alex',
      lastName: 'Rivera',
      avatarColor: 'purple',
      avatarMediaId: null,
    };
  }, [user]);

  const fetchFriends = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (!isLiveBackend) {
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
        const response = await listFriendshipsApi({
          status: 'accepted',
          page: 1,
          limit: 50,
        });
        setFriends(response.data);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Could not load your friends list. Pull to try again.');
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
      fetchFriends('initial');
    } else {
      setIsLoading(false);
    }
  }, [isLiveBackend, fetchFriends]);

  useFocusEffect(
    useCallback(() => {
      if (isLiveBackend) {
        fetchFriends('silent');
      }
    }, [isLiveBackend, fetchFriends])
  );

  const filteredFriends = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return friends;

    return friends.filter((item) => {
      const fullName = `${item.peer.name} ${item.peer.lastName}`.toLowerCase();
      return (
        fullName.includes(query) ||
        item.peer.name.toLowerCase().includes(query) ||
        item.peer.lastName.toLowerCase().includes(query) ||
        item.peer.username.toLowerCase().includes(query)
      );
    });
  }, [friends, searchQuery]);

  const refresh = useCallback(async () => {
    await fetchFriends('refresh');
  }, [fetchFriends]);

  const removeFriend = useCallback(
    async (friendship: FriendshipItem): Promise<boolean> => {
      if (removingIds[friendship._id]) return false;

      setActionError(null);
      setRemovingIds((prev) => ({ ...prev, [friendship._id]: true }));

      try {
        if (isLiveBackend) {
          await updateFriendshipApi(friendship._id, 'remove');
        }
        setFriends((prev) => prev.filter((item) => item._id !== friendship._id));
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setActionError(err.message);
        } else {
          setActionError('Could not remove friend. Please try again.');
        }
        return false;
      } finally {
        setRemovingIds((prev) => ({ ...prev, [friendship._id]: false }));
      }
    },
    [isLiveBackend, removingIds]
  );

  const resolveChatForPeer = useCallback(
    async (peerId: string): Promise<{ chatId: string; canSend: boolean } | null> => {
      if (!isLiveBackend) {
        if (peerId === 'demo-peer-maya') {
          return { chatId: 'chat-maya', canSend: true };
        }
        if (peerId === 'demo-peer-lucas') {
          return { chatId: 'chat-lucas', canSend: true };
        }
        return { chatId: `chat-${peerId}`, canSend: true };
      }

      try {
        const chatsResponse = await listChatsApi(1, 50);
        const match = chatsResponse.data.find(
          (chat) => chat.peer._id === peerId
        );
        if (match) {
          return { chatId: match._id, canSend: match.canSend };
        }
      } catch {
        // Fallback below if chats list cannot be fetched right now.
      }
      return null;
    },
    [isLiveBackend]
  );

  return {
    mainUser,
    friends,
    filteredFriends,
    totalCount: friends.length,
    searchQuery,
    setSearchQuery,
    isLoading,
    isRefreshing,
    error,
    actionError,
    removingIds,
    refresh,
    removeFriend,
    resolveChatForPeer,
  };
}
