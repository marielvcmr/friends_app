import { apiRequest } from './client';
import type { PaginatedResponse, PublicUser } from './users.api';

export type FriendshipStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'removed';

export type FriendshipListFilter = 'received' | 'sent' | 'accepted';

export type FriendshipAction = 'accept' | 'reject' | 'cancel' | 'remove';

export interface FriendshipDto {
  _id: string;
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
  updatedAt: string;
}

export interface FriendshipItem extends FriendshipDto {
  peer: PublicUser;
  commonInterests: string[];
}

export interface SendFriendRequestResponse {
  friendship: FriendshipDto;
}

export interface UpdateFriendshipResponse {
  friendship: FriendshipDto;
  chat?: {
    _id: string;
  };
}

export interface ListFriendshipsParams {
  status: FriendshipListFilter;
  page?: number;
  limit?: number;
}

export function sendFriendRequestApi(
  recipientId: string
): Promise<SendFriendRequestResponse> {
  return apiRequest<SendFriendRequestResponse>('/friendships', {
    method: 'POST',
    body: { recipientId },
    auth: true,
  });
}

export function listFriendshipsApi(
  params: ListFriendshipsParams
): Promise<PaginatedResponse<FriendshipItem>> {
  const searchParams = new URLSearchParams();
  searchParams.set('status', params.status);

  if (params.page) {
    searchParams.set('page', String(params.page));
  }
  if (params.limit) {
    searchParams.set('limit', String(params.limit));
  }

  return apiRequest<PaginatedResponse<FriendshipItem>>(
    `/friendships?${searchParams.toString()}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export function updateFriendshipApi(
  friendshipId: string,
  action: FriendshipAction
): Promise<UpdateFriendshipResponse> {
  return apiRequest<UpdateFriendshipResponse>(`/friendships/${friendshipId}`, {
    method: 'PATCH',
    body: { action },
    auth: true,
  });
}
