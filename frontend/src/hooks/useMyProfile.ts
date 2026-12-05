import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  addMyPhotoApi,
  ApiError,
  createPostApi,
  deleteMyPhotoApi,
  deletePostApi,
  listUserPostsApi,
  updatePostApi,
  uploadMediaApi,
  type PickedImageAsset,
  type PrivateUser,
  type WallPost,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { env } from '@/utils/env';

const FALLBACK_USER: PrivateUser = {
  _id: '',
  username: '',
  email: '',
  name: '',
  lastName: '',
  birthDate: '',
  age: 18,
  bio: '',
  interests: [],
  avatarColor: 'purple',
  avatarMediaId: null,
  photoIds: [],
};

export function useMyProfile() {
  const { user, token, refreshMe, setCurrentUser, logout } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token && user);
  const currentUser = user ?? FALLBACK_USER;

  const [posts, setPosts] = useState<WallPost[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(isLiveBackend);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [postActionError, setPostActionError] = useState<string | null>(null);
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
  const [photoActionError, setPhotoActionError] = useState<string | null>(null);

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
      void loadPosts('initial');
    } else {
      setPosts([]);
      setIsLoadingPosts(false);
    }
  }, [isLiveBackend, loadPosts]);

  useFocusEffect(
    useCallback(() => {
      if (isLiveBackend) {
        void loadPosts('silent');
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
    async (
      text: string,
      imageAsset?: PickedImageAsset | null
    ): Promise<boolean> => {
      if (isSavingPost || !isLiveBackend) return false;
      setIsSavingPost(true);
      setPostActionError(null);

      try {
        let mediaId: string | undefined;
        if (imageAsset) {
          const { media } = await uploadMediaApi({
            asset: imageAsset,
            purpose: 'post',
          });
          mediaId = media._id;
        }

        const payload = {
          ...(text.trim() ? { text: text.trim() } : {}),
          ...(mediaId ? { mediaId } : {}),
        };
        const { post } = await createPostApi(payload);
        setPosts((prev) => [post, ...prev]);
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
    [isSavingPost, isLiveBackend]
  );

  const editPost = useCallback(
    async (postId: string, text: string): Promise<boolean> => {
      if (isSavingPost || !isLiveBackend) return false;
      setIsSavingPost(true);
      setPostActionError(null);

      try {
        const { post } = await updatePostApi(postId, { text });
        setPosts((prev) =>
          prev.map((item) => (item._id === postId ? post : item))
        );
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
      if (!isLiveBackend) return false;
      setPostActionError(null);
      try {
        await deletePostApi(postId);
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

  const addGalleryPhoto = useCallback(
    async (asset: PickedImageAsset): Promise<boolean> => {
      if (isUpdatingPhoto || !isLiveBackend) return false;
      setIsUpdatingPhoto(true);
      setPhotoActionError(null);

      try {
        const { media } = await uploadMediaApi({
          asset,
          purpose: 'profile',
        });
        const { user: updatedUser } = await addMyPhotoApi(media._id);
        setCurrentUser(updatedUser);
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setPhotoActionError(err.message);
        } else {
          setPhotoActionError('Could not upload gallery photo. Try again.');
        }
        return false;
      } finally {
        setIsUpdatingPhoto(false);
      }
    },
    [isUpdatingPhoto, isLiveBackend, setCurrentUser]
  );

  const removeGalleryPhoto = useCallback(
    async (mediaId: string): Promise<boolean> => {
      if (isUpdatingPhoto || !isLiveBackend || !user) return false;
      setIsUpdatingPhoto(true);
      setPhotoActionError(null);

      try {
        await deleteMyPhotoApi(mediaId);
        setCurrentUser({
          ...user,
          photoIds: user.photoIds.filter((id) => id !== mediaId),
        });
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setPhotoActionError(err.message);
        } else {
          setPhotoActionError('Could not delete photo. Please try again.');
        }
        return false;
      } finally {
        setIsUpdatingPhoto(false);
      }
    },
    [isUpdatingPhoto, isLiveBackend, user, setCurrentUser]
  );

  const clearPostActionError = useCallback(() => {
    setPostActionError(null);
  }, []);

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
    isUpdatingPhoto,
    photoActionError,
    clearPostActionError,
    refresh,
    retryPosts: () => loadPosts('initial'),
    createPost,
    editPost,
    deletePost,
    addGalleryPhoto,
    removeGalleryPhoto,
    logout,
  };
}
