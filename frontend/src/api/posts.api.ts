import { apiRequest } from './client';
import type { PaginatedResponse } from './users.api';

export interface WallPost {
  _id: string;
  authorId: string;
  text: string | null;
  mediaId: string | null;
  imageUri?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostPayload {
  text?: string;
  mediaId?: string;
}

export interface UpdatePostPayload {
  text?: string;
  mediaId?: string;
}

export interface PostResponse {
  post: WallPost;
}

export function listUserPostsApi(
  userId: string,
  page = 1,
  limit = 50
): Promise<PaginatedResponse<WallPost>> {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));

  return apiRequest<PaginatedResponse<WallPost>>(
    `/users/${userId}/posts?${params.toString()}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export function createPostApi(
  payload: CreatePostPayload
): Promise<PostResponse> {
  return apiRequest<PostResponse>('/posts', {
    method: 'POST',
    body: payload,
    auth: true,
  });
}

export function updatePostApi(
  postId: string,
  payload: UpdatePostPayload
): Promise<PostResponse> {
  return apiRequest<PostResponse>(`/posts/${postId}`, {
    method: 'PATCH',
    body: payload,
    auth: true,
  });
}

export function deletePostApi(postId: string): Promise<void> {
  return apiRequest<void>(`/posts/${postId}`, {
    method: 'DELETE',
    auth: true,
  });
}
