import type { AvatarColorKey } from '@/styles/theme';
import type { PrivateUser } from './auth.api';
import { apiRequest } from './client';

export interface PublicUser {
  _id: string;
  username: string;
  name: string;
  lastName: string;
  age: number;
  bio: string;
  interests: string[];
  avatarMediaId: string | null;
  avatarColor: AvatarColorKey;
}

export type RelationshipStatus =
  | 'self'
  | 'accepted'
  | 'pending_sent'
  | 'pending_received'
  | 'none';

export interface ExploreUser extends PublicUser {
  commonInterests: string[];
}

export interface UserProfileDetail extends PublicUser {
  relationshipStatus: RelationshipStatus;
  commonInterests: string[];
  photoIds?: string[];
  friendshipId?: string;
}

export interface UserProfileResponse {
  user: UserProfileDetail;
}

export interface UpdateMyProfilePayload {
  username?: string;
  email?: string;
  name?: string;
  lastName?: string;
  birthDate?: string;
  bio?: string;
  interests?: string[];
  avatarColor?: AvatarColorKey;
  password?: string;
  currentPassword?: string;
}

export interface UpdateMyProfileResponse {
  user: PrivateUser;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface ExploreUsersParams {
  q?: string;
  interests?: string[];
  page?: number;
  limit?: number;
}

export function getExploreUsersApi(
  params: ExploreUsersParams = {}
): Promise<PaginatedResponse<ExploreUser>> {
  const searchParams = new URLSearchParams();

  const trimmedQuery = params.q?.trim();
  if (trimmedQuery) {
    searchParams.set('q', trimmedQuery.slice(0, 50));
  }

  if (params.interests && params.interests.length > 0) {
    searchParams.set('interests', params.interests.join(','));
  }

  if (params.page) {
    searchParams.set('page', String(params.page));
  }

  if (params.limit) {
    searchParams.set('limit', String(params.limit));
  }

  const query = searchParams.toString();
  const path = query ? `/users?${query}` : '/users';

  return apiRequest<PaginatedResponse<ExploreUser>>(path, {
    method: 'GET',
    auth: true,
  });
}

export function getUserProfileApi(
  userId: string
): Promise<UserProfileResponse> {
  return apiRequest<UserProfileResponse>(`/users/${userId}`, {
    method: 'GET',
    auth: true,
  });
}

export function updateMyProfileApi(
  payload: UpdateMyProfilePayload
): Promise<UpdateMyProfileResponse> {
  return apiRequest<UpdateMyProfileResponse>('/users/me', {
    method: 'PATCH',
    body: payload,
    auth: true,
  });
}

export function deleteMyAccountApi(currentPassword: string): Promise<void> {
  return apiRequest<void>('/users/me', {
    method: 'DELETE',
    body: { currentPassword },
    auth: true,
  });
}

export function setMyAvatarApi(
  mediaId: string,
  token?: string | null
): Promise<UpdateMyProfileResponse> {
  return apiRequest<UpdateMyProfileResponse>('/users/me/avatar', {
    method: 'PUT',
    body: { mediaId },
    auth: true,
    token,
  });
}

export function deleteMyAvatarApi(): Promise<void> {
  return apiRequest<void>('/users/me/avatar', {
    method: 'DELETE',
    auth: true,
  });
}

export function addMyPhotoApi(
  mediaId: string
): Promise<UpdateMyProfileResponse> {
  return apiRequest<UpdateMyProfileResponse>('/users/me/photos', {
    method: 'POST',
    body: { mediaId },
    auth: true,
  });
}

export function deleteMyPhotoApi(mediaId: string): Promise<void> {
  return apiRequest<void>(`/users/me/photos/${mediaId}`, {
    method: 'DELETE',
    auth: true,
  });
}
