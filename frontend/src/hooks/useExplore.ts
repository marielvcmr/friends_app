import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ApiError,
  getExploreUsersApi,
  sendFriendRequestApi,
  type ExploreUser,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

export function useExplore() {
  const { token } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const [users, setUsers] = useState<ExploreUser[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(isLiveBackend);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sendingIds, setSendingIds] = useState<Record<string, boolean>>({});
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchRemoteUsers = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (!isLiveBackend) {
        setUsers([]);
        setTotal(0);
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
        const response = await getExploreUsersApi({
          q: debouncedQuery,
          interests: selectedInterests,
          page: 1,
          limit: 20,
        });
        setUsers(response.data);
        setTotal(response.total);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Could not load people to explore. Pull to try again.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isLiveBackend, debouncedQuery, selectedInterests]
  );

  useEffect(() => {
    void fetchRemoteUsers('initial');
  }, [fetchRemoteUsers]);

  useFocusEffect(
    useCallback(() => {
      if (isLiveBackend) {
        void fetchRemoteUsers('silent');
      }
    }, [isLiveBackend, fetchRemoteUsers])
  );

  const toggleInterest = useCallback((interestId: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interestId)
        ? prev.filter((id) => id !== interestId)
        : [...prev, interestId]
    );
  }, []);

  const clearInterests = useCallback(() => {
    setSelectedInterests([]);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedInterests([]);
  }, []);

  const refresh = useCallback(async () => {
    await fetchRemoteUsers('refresh');
  }, [fetchRemoteUsers]);

  const sendFriendRequest = useCallback(
    async (recipientId: string) => {
      if (!isLiveBackend || sendingIds[recipientId] || sentIds[recipientId]) {
        return;
      }

      setActionError(null);
      setSendingIds((prev) => ({ ...prev, [recipientId]: true }));

      try {
        await sendFriendRequestApi(recipientId);
        setSentIds((prev) => ({ ...prev, [recipientId]: true }));
      } catch (err) {
        if (err instanceof ApiError && err.code === 'CONFLICT') {
          setSentIds((prev) => ({ ...prev, [recipientId]: true }));
        } else if (err instanceof ApiError) {
          setActionError(err.message);
        } else {
          setActionError('Could not send friend request. Please try again.');
        }
      } finally {
        setSendingIds((prev) => ({ ...prev, [recipientId]: false }));
      }
    },
    [isLiveBackend, sendingIds, sentIds]
  );

  return {
    users,
    total,
    searchQuery,
    setSearchQuery,
    selectedInterests,
    toggleInterest,
    clearInterests,
    clearFilters,
    isLoading,
    isRefreshing,
    error,
    actionError,
    sendingIds,
    sentIds,
    refresh,
    sendFriendRequest,
  };
}
