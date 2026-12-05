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
