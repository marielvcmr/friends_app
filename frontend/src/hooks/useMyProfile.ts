import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ApiError,
  createPostApi,
  deletePostApi,
  listUserPostsApi,
  updatePostApi,
  type PrivateUser,
  type WallPost,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

const DEMO_MY_USER: PrivateUser = {
  _id: 'demo-me',
  username: 'alexrivera',
  email: 'alex.rivera@example.com',
  name: 'Alex',
  lastName: 'Rivera',
  birthDate: '2001-05-14',
  age: 25,
  bio: 'Coffee enthusiast, weekend hiker, and always collecting vinyl records.',
  interests: ['music', 'travel', 'photography', 'food', 'tech'],
  avatarColor: 'purple',
  avatarMediaId: null,
  photoIds: [],
};

function createDemoMyPosts(authorId: string): WallPost[] {
  const now = Date.now();
  return [
    {
      _id: 'demo-my-post-1',
      authorId,
      text: 'Just finished organizing my weekend playlist. Always open to indie recommendations!',
      mediaId: null,
      createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

export function useMyProfile() {
  const { user, token, refreshMe, setCurrentUser, logout } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token && user);

  const [demoUser, setDemoUser] = useState<PrivateUser>(DEMO_MY_USER);
  const currentUser = user ?? demoUser;

  const [posts, setPosts] = useState<WallPost[]>(() =>
    isLiveBackend ? [] : createDemoMyPosts(currentUser._id)
  );
  const [isLoadingPosts, setIsLoadingPosts] = useState(isLiveBackend);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [postActionError, setPostActionError] = useState<string | null>(null);

  const loadPosts = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
      if (!isLiveBackend || !user) {
        setIsLoadingPosts(false);
        setIsRefreshing(false);
        return;
      }

      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else if (mode === 'initial') {
        setIsLoadingPosts(true);
      }
      setPostsError(null);

      try {
        const res = await listUserPostsApi(user._id, 1, 50);
        setPosts(res.data);
      } catch (err) {
        if (err instanceof ApiError) {
          setPostsError(err.message);
        } else {
          setPostsError('Could not load your posts right now.');
        }
      } finally {
        setIsLoadingPosts(false);
        setIsRefreshing(false);
      }
    },
    [isLiveBackend, user]
  );

  useEffect(() => {
    if (isLiveBackend) {
      loadPosts('initial');
    } else {
      setIsLoadingPosts(false);
    }
  }, [isLiveBackend, loadPosts]);

  useFocusEffect(
    useCallback(() => {
      if (isLiveBackend) {
        loadPosts('silent');
      }
    }, [isLiveBackend, loadPosts])
  );

  const refresh = useCallback(async () => {
    if (!isLiveBackend) return;
    setIsRefreshing(true);
    try {
      await Promise.all([refreshMe(), loadPosts('refresh')]);
    } finally {
      setIsRefreshing(false);
    }
  }, [isLiveBackend, refreshMe, loadPosts]);

  const createPost = useCallback(
    async (text: string): Promise<boolean> => {
      if (isSavingPost) return false;
      setIsSavingPost(true);
      setPostActionError(null);

      try {
        if (isLiveBackend) {
          const { post } = await createPostApi({ text });
          setPosts((prev) => [post, ...prev]);
        } else {
          const nowIso = new Date().toISOString();
          const localPost: WallPost = {
            _id: `demo-post-${Date.now()}`,
            authorId: currentUser._id,
            text,
            mediaId: null,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          setPosts((prev) => [localPost, ...prev]);
        }
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setPostActionError(err.message);
        } else {
          setPostActionError('Could not publish post. Please try again.');
        }
        return false;
      } finally {
        setIsSavingPost(false);
      }
    },
    [isSavingPost, isLiveBackend, currentUser._id]
  );

  const editPost = useCallback(
    async (postId: string, text: string): Promise<boolean> => {
      if (isSavingPost) return false;
      setIsSavingPost(true);
      setPostActionError(null);

      try {
        if (isLiveBackend) {
          const { post } = await updatePostApi(postId, { text });
          setPosts((prev) =>
            prev.map((item) => (item._id === postId ? post : item))
          );
        } else {
          const nowIso = new Date().toISOString();
          setPosts((prev) =>
            prev.map((item) =>
              item._id === postId ? { ...item, text, updatedAt: nowIso } : item
            )
          );
        }
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setPostActionError(err.message);
        } else {
          setPostActionError('Could not update post. Please try again.');
        }
        return false;
      } finally {
        setIsSavingPost(false);
      }
    },
    [isSavingPost, isLiveBackend]
  );

  const deletePost = useCallback(
    async (postId: string): Promise<boolean> => {
      setPostActionError(null);
      try {
        if (isLiveBackend) {
          await deletePostApi(postId);
        }
        setPosts((prev) => prev.filter((item) => item._id !== postId));
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setPostActionError(err.message);
        } else {
          setPostActionError('Could not delete post. Please try again.');
        }
        return false;
      }
    },
    [isLiveBackend]
  );

  const clearPostActionError = useCallback(() => {
    setPostActionError(null);
  }, []);

  const updateLocalUser = useCallback(
    (nextUser: PrivateUser) => {
      if (user) {
        setCurrentUser(nextUser);
      } else {
        setDemoUser(nextUser);
      }
    },
    [user, setCurrentUser]
  );

  const author = useMemo(
    () => ({
      _id: currentUser._id,
      username: currentUser.username,
      name: currentUser.name,
      lastName: currentUser.lastName,
      avatarColor: currentUser.avatarColor,
      avatarMediaId: currentUser.avatarMediaId,
    }),
    [currentUser]
  );

  return {
    user: currentUser,
    author,
    posts,
    isLiveBackend,
    isLoadingPosts,
    isRefreshing,
    postsError,
    isSavingPost,
    postActionError,
    clearPostActionError,
    refresh,
    retryPosts: () => loadPosts('initial'),
    createPost,
    editPost,
    deletePost,
    updateLocalUser,
    logout,
  };
}
