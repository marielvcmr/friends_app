import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  getUserProfileApi,
  listChatsApi,
  listUserPostsApi,
  sendFriendRequestApi,
  updateFriendshipApi,
  type ChatParticipant,
  type UserProfileDetail,
  type WallPost,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function createDemoProfile(userId: string): {
  profile: UserProfileDetail;
  posts: WallPost[];
} {
  const isLucas = userId === 'demo-peer-lucas';
  const profile: UserProfileDetail = isLucas
    ? {
        _id: userId,
        username: 'lucasperez',
        name: 'Lucas',
        lastName: 'Perez',
        age: 26,
        bio: 'Building side projects by day, climbing and cooking pasta from scratch by night.',
        interests: ['tech', 'cooking', 'fitness', 'travel', 'movies'],
        avatarMediaId: null,
        avatarColor: 'magenta',
        relationshipStatus: 'accepted',
        commonInterests: ['tech', 'travel'],
        photoIds: [],
        friendshipId: 'demo-friend-lucas',
      }
    : {
        _id: userId,
        username: 'mayachen',
        name: 'Maya',
        lastName: 'Chen',
        age: 24,
        bio: 'Weekend film photographer, indie concert hunter, and always down to try new ramen spots.',
        interests: ['music', 'photography', 'travel', 'food', 'art'],
        avatarMediaId: null,
        avatarColor: 'purple',
        relationshipStatus: 'accepted',
        commonInterests: ['music', 'photography', 'travel'],
        photoIds: [],
        friendshipId: 'demo-friend-maya',
      };

  const posts: WallPost[] = [
    {
      _id: `${userId}-post-1`,
      authorId: userId,
      text: 'Just finished a long afternoon walk with the 35mm camera. Golden hour never misses.',
      mediaId: null,
      createdAt: hoursAgoIso(3),
      updatedAt: hoursAgoIso(3),
    },
    {
      _id: `${userId}-post-2`,
      authorId: userId,
      text: 'Looking for concert buddies this weekend — drop a message if you are going!',
      mediaId: null,
      createdAt: hoursAgoIso(22),
      updatedAt: hoursAgoIso(22),
    },
  ];

  return { profile, posts };
}

export function useUserProfile(userId: string) {
  const { user, token } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token);

  const [profile, setProfile] = useState<UserProfileDetail | null>(null);
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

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

  const loadPosts = useCallback(
    async (targetUserId: string) => {
      if (!isLiveBackend) return;
      setIsLoadingPosts(true);
      setPostsError(null);
      try {
        const postsRes = await listUserPostsApi(targetUserId, 1, 50);
        setPosts(postsRes.data);
      } catch (err) {
        if (err instanceof ApiError) {
          setPostsError(err.message);
        } else {
          setPostsError('Could not load posts right now.');
        }
      } finally {
        setIsLoadingPosts(false);
      }
    },
    [isLiveBackend]
  );

  const loadProfile = useCallback(
    async (refreshing = false) => {
      if (!userId) {
        setProfile(null);
        setPosts([]);
        setIsLoading(false);
        setError('Missing user id.');
        return;
      }

      if (!isLiveBackend) {
        const demo = createDemoProfile(userId);
        setProfile(demo.profile);
        setPosts(demo.posts);
        setIsLoading(false);
        setIsRefreshing(false);
        setError(null);
        return;
      }

      if (refreshing) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
      setActionError(null);

      try {
        const { user: fetched } = await getUserProfileApi(userId);
        setProfile(fetched);

        const canSeeWall =
          fetched.relationshipStatus === 'accepted' ||
          fetched.relationshipStatus === 'self';

        if (canSeeWall) {
          await loadPosts(fetched._id);
        } else {
          setPosts([]);
          setPostsError(null);
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Could not load this profile. Please try again.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [userId, isLiveBackend, loadPosts]
  );

  useEffect(() => {
    loadProfile(false);
  }, [loadProfile]);

  const refresh = useCallback(async () => {
    await loadProfile(true);
  }, [loadProfile]);

  const retryPosts = useCallback(async () => {
    if (profile) {
      await loadPosts(profile._id);
    }
  }, [profile, loadPosts]);

  const addFriend = useCallback(async () => {
    if (!profile || isMutating) return;
    setIsMutating(true);
    setActionError(null);

    try {
      if (isLiveBackend) {
        const { friendship } = await sendFriendRequestApi(profile._id);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                relationshipStatus: 'pending_sent',
                friendshipId: friendship._id,
              }
            : prev
        );
      } else {
        setProfile((prev) =>
          prev ? { ...prev, relationshipStatus: 'pending_sent' } : prev
        );
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Could not send friend request.');
      }
    } finally {
      setIsMutating(false);
    }
  }, [profile, isMutating, isLiveBackend]);

  const cancelRequest = useCallback(async () => {
    if (!profile || !profile.friendshipId || isMutating) return;
    setIsMutating(true);
    setActionError(null);

    try {
      if (isLiveBackend) {
        await updateFriendshipApi(profile.friendshipId, 'cancel');
      }
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              relationshipStatus: 'none',
              friendshipId: undefined,
            }
          : prev
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Could not cancel friend request.');
      }
    } finally {
      setIsMutating(false);
    }
  }, [profile, isMutating, isLiveBackend]);

  const acceptRequest = useCallback(async () => {
    if (!profile || !profile.friendshipId || isMutating) return;
    setIsMutating(true);
    setActionError(null);

    try {
      if (isLiveBackend) {
        await updateFriendshipApi(profile.friendshipId, 'accept');
        await loadProfile(true);
      } else {
        setProfile((prev) =>
          prev ? { ...prev, relationshipStatus: 'accepted' } : prev
        );
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Could not accept friend request.');
      }
    } finally {
      setIsMutating(false);
    }
  }, [profile, isMutating, isLiveBackend, loadProfile]);

  const rejectRequest = useCallback(async () => {
    if (!profile || !profile.friendshipId || isMutating) return;
    setIsMutating(true);
    setActionError(null);

    try {
      if (isLiveBackend) {
        await updateFriendshipApi(profile.friendshipId, 'reject');
      }
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              relationshipStatus: 'none',
              friendshipId: undefined,
            }
          : prev
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Could not decline friend request.');
      }
    } finally {
      setIsMutating(false);
    }
  }, [profile, isMutating, isLiveBackend]);

  const removeFriend = useCallback(async (): Promise<boolean> => {
    if (!profile || !profile.friendshipId || isMutating) return false;
    setIsMutating(true);
    setActionError(null);

    try {
      if (isLiveBackend) {
        await updateFriendshipApi(profile.friendshipId, 'remove');
      }
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              relationshipStatus: 'none',
              friendshipId: undefined,
              photoIds: undefined,
            }
          : prev
      );
      setPosts([]);
      setPostsError(null);
      return true;
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Could not remove friend.');
      }
      return false;
    } finally {
      setIsMutating(false);
    }
  }, [profile, isMutating, isLiveBackend]);

  const resolveChatForProfile = useCallback(async (): Promise<{
    chatId: string;
    canSend: boolean;
  } | null> => {
    if (!profile) return null;

    if (!isLiveBackend) {
      if (profile._id === 'demo-peer-maya') {
        return { chatId: 'chat-maya', canSend: true };
      }
      if (profile._id === 'demo-peer-lucas') {
        return { chatId: 'chat-lucas', canSend: true };
      }
      return { chatId: `chat-${profile._id}`, canSend: true };
    }

    try {
      const chatsResponse = await listChatsApi(1, 50);
      const match = chatsResponse.data.find(
        (chat) => chat.peer._id === profile._id
      );
      if (match) {
        return { chatId: match._id, canSend: match.canSend };
      }
    } catch {
      // Ignore lookup failure
    }
    return null;
  }, [profile, isLiveBackend]);

  const canViewPrivateContent =
    profile?.relationshipStatus === 'accepted' ||
    profile?.relationshipStatus === 'self';

  return {
    mainUser,
    profile,
    posts,
    canViewPrivateContent,
    isLoading,
    isRefreshing,
    isLoadingPosts,
    isMutating,
    error,
    postsError,
    actionError,
    refresh,
    retryPosts,
    addFriend,
    cancelRequest,
    acceptRequest,
    rejectRequest,
    removeFriend,
    resolveChatForProfile,
  };
}
