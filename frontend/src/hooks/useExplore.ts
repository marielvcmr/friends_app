import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  getExploreUsersApi,
  sendFriendRequestApi,
  type ExploreUser,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

const DEMO_VIEWER_INTERESTS = ['music', 'travel', 'photography', 'food', 'tech'];

const DEMO_EXPLORE_USERS: Omit<ExploreUser, 'commonInterests'>[] = [
  {
    _id: 'demo-user-1',
    username: 'mayachen',
    name: 'Maya',
    lastName: 'Chen',
    age: 24,
    bio: 'Weekend film photographer, indie concert hunter, and always down to try new ramen spots.',
    interests: ['music', 'photography', 'travel', 'food', 'art'],
    avatarMediaId: null,
    avatarColor: 'purple',
  },
  {
    _id: 'demo-user-2',
    username: 'lucasperez',
    name: 'Lucas',
    lastName: 'Perez',
    age: 26,
    bio: 'Building side projects by day, climbing and cooking pasta from scratch by night.',
    interests: ['tech', 'cooking', 'fitness', 'travel', 'movies'],
    avatarMediaId: null,
    avatarColor: 'magenta',
  },
  {
    _id: 'demo-user-3',
    username: 'sofiagomez',
    name: 'Sofia',
    lastName: 'Gomez',
    age: 22,
    bio: 'Bookworm and puppy mom looking for friends to explore coffee shops and hiking trails.',
    interests: ['reading', 'nature', 'pets', 'photography', 'music'],
    avatarMediaId: null,
    avatarColor: 'orange',
  },
  {
    _id: 'demo-user-4',
    username: 'kaimartin',
    name: 'Kai',
    lastName: 'Martin',
    age: 25,
    bio: 'Co-op gamer, anime fan, and learning Japanese one podcast episode at a time.',
    interests: ['gaming', 'anime', 'languages', 'tech', 'music'],
    avatarMediaId: null,
    avatarColor: 'slate',
  },
  {
    _id: 'demo-user-5',
    username: 'paolapaz',
    name: 'Paola',
    lastName: 'Paz',
    age: 23,
    bio: 'Salsa dancer, thrift fashion lover, and volunteering on Saturday mornings.',
    interests: ['dancing', 'fashion', 'volunteering', 'food', 'travel'],
    avatarMediaId: null,
    avatarColor: 'blue',
  },
  {
    _id: 'demo-user-6',
    username: 'mateocruz',
    name: 'Mateo',
    lastName: 'Cruz',
    age: 27,
    bio: 'Pickup soccer, cinema nights, and way too many playlists for every mood.',
    interests: ['sports', 'movies', 'music', 'fitness', 'cooking'],
    avatarMediaId: null,
    avatarColor: 'teal',
  },
];

function filterDemoUsers(
  viewerInterests: string[],
  q: string,
  selectedInterests: string[]
): ExploreUser[] {
  const viewerSet = new Set(viewerInterests);
  const query = q.trim().toLowerCase();

  return DEMO_EXPLORE_USERS.filter((candidate) => {
    if (query) {
      const fullName = `${candidate.name} ${candidate.lastName}`.toLowerCase();
      const matchesQuery =
        candidate.username.toLowerCase().includes(query) ||
        candidate.name.toLowerCase().includes(query) ||
        candidate.lastName.toLowerCase().includes(query) ||
        fullName.includes(query);
      if (!matchesQuery) return false;
    }

    if (selectedInterests.length > 0) {
      const matchesInterest = selectedInterests.some((interest) =>
        candidate.interests.includes(interest)
      );
      if (!matchesInterest) return false;
    }

    return true;
  })
    .map((candidate) => ({
      ...candidate,
      commonInterests: candidate.interests.filter((interest) =>
        viewerSet.has(interest)
      ),
    }))
    .sort((a, b) => b.commonInterests.length - a.commonInterests.length);
}

export function useExplore() {
  const { user, token } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const [remoteUsers, setRemoteUsers] = useState<ExploreUser[]>([]);
  const [remoteTotal, setRemoteTotal] = useState(0);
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
    async (refreshing = false) => {
      if (!isLiveBackend) return;

      if (refreshing) {
        setIsRefreshing(true);
      } else {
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
        setRemoteUsers(response.data);
        setRemoteTotal(response.total);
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
    if (isLiveBackend) {
      fetchRemoteUsers(false);
    } else {
      setIsLoading(false);
      setError(null);
    }
  }, [isLiveBackend, fetchRemoteUsers]);

  const demoUsers = useMemo(() => {
    if (isLiveBackend) return [];
    const viewerInterests = user?.interests?.length
      ? user.interests
      : DEMO_VIEWER_INTERESTS;
    return filterDemoUsers(viewerInterests, searchQuery, selectedInterests);
  }, [isLiveBackend, user?.interests, searchQuery, selectedInterests]);

  const users = isLiveBackend ? remoteUsers : demoUsers;
  const total = isLiveBackend ? remoteTotal : demoUsers.length;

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
    if (isLiveBackend) {
      await fetchRemoteUsers(true);
    }
  }, [isLiveBackend, fetchRemoteUsers]);

  const sendFriendRequest = useCallback(
    async (recipientId: string) => {
      if (sendingIds[recipientId] || sentIds[recipientId]) return;

      setActionError(null);
      setSendingIds((prev) => ({ ...prev, [recipientId]: true }));

      try {
        if (isLiveBackend) {
          await sendFriendRequestApi(recipientId);
        }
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
    isDemoMode: !isLiveBackend,
    refresh,
    sendFriendRequest,
  };
}
