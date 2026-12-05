import { apiRequest } from './client';

export type FriendshipStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'removed';

export interface FriendshipDto {
  _id: string;
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
  updatedAt: string;
}

export interface SendFriendRequestResponse {
  friendship: FriendshipDto;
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
