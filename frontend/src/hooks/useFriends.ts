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
import { useSocket } from '@/hooks/useSocket';
import { env } from '@/utils/env';

const EMPTY_MAIN_USER: ChatParticipant = {
  _id: '',
  username: '',
  name: '',
  lastName: '',
  avatarColor: 'purple',
  avatarMediaId: null,
};

export function useFriends() {
  const { user, token } = useAuth();
  const { socket } = useSocket();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [friends, setFriends] = useState<FriendshipItem[]>([]);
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
    return EMPTY_MAIN_USER;
  }, [user]);

  const fetchFriends = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (!isLiveBackend) {
        setFriends([]);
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
    void fetchFriends('initial');
  }, [fetchFriends]);

  useFocusEffect(
    useCallback(() => {
      if (isLiveBackend) {
        void fetchFriends('silent');
      }
    }, [isLiveBackend, fetchFriends])
  );

  useEffect(() => {
    if (!socket || !isLiveBackend) return;
    const handleUpdate = () => {
      void fetchFriends('silent');
    };
    socket.on('friendship:updated', handleUpdate);
    return () => {
      socket.off('friendship:updated', handleUpdate);
    };
  }, [socket, isLiveBackend, fetchFriends]);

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
      if (!isLiveBackend || removingIds[friendship._id]) return false;

      setActionError(null);
      setRemovingIds((prev) => ({ ...prev, [friendship._id]: true }));

      try {
        await updateFriendshipApi(friendship._id, 'remove');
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
    async (
      peerId: string
    ): Promise<{ chatId: string; canSend: boolean } | null> => {
      if (!isLiveBackend) return null;

      try {
        const chatsResponse = await listChatsApi(1, 50);
        const match = chatsResponse.data.find(
          (chat) => chat.peer._id === peerId
        );
        if (match) {
          return { chatId: match._id, canSend: match.canSend };
        }
      } catch {
        // Ignore lookup error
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
