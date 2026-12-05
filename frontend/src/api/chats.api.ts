import type { AvatarColorKey } from '@/styles/theme';
import { apiRequest } from './client';
import type { PaginatedResponse } from './users.api';

export interface ChatParticipant {
  _id: string;
  username: string;
  name: string;
  lastName: string;
  avatarColor: AvatarColorKey;
  avatarMediaId?: string | null;
}

export type MessageType = 'text' | 'image';
export type MessageDeliveryStatus = 'sending' | 'sent' | 'failed';

export interface ChatMessage {
  _id: string;
  chatId: string;
  senderId: string;
  clientMessageId?: string;
  type: MessageType;
  text: string | null;
  mediaId: string | null;
  imageUri?: string | null;
  createdAt: string;
  status?: MessageDeliveryStatus;
}

export interface ChatSummary {
  _id: string;
  peer: ChatParticipant;
  lastMessage: ChatMessage | null;
  unreadCount: number;
  canSend: boolean;
  updatedAt?: string;
}

export interface ChatListResponse extends PaginatedResponse<ChatSummary> {
  unreadChatCount: number;
}

export interface ChatReadMarker {
  chatId: string;
  userId: string;
  messageId: string;
}

export interface ChatMessagesResponse {
  data: ChatMessage[];
  nextCursor: string | null;
}

export function listChatsApi(
  page = 1,
  limit = 20
): Promise<ChatListResponse> {
  return apiRequest<ChatListResponse>(
    `/chats?page=${page}&limit=${limit}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export function getChatMessagesApi(
  chatId: string,
  before?: string,
  limit = 30
): Promise<ChatMessagesResponse> {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (before) params.set('before', before);

  return apiRequest<ChatMessagesResponse>(
    `/chats/${chatId}/messages?${params.toString()}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export function markChatReadApi(
  chatId: string,
  messageId: string
): Promise<ChatReadMarker> {
  return apiRequest<ChatReadMarker>(`/chats/${chatId}/read`, {
    method: 'PATCH',
    body: { messageId },
    auth: true,
  });
}

export function clearChatMessagesApi(chatId: string): Promise<void> {
  return apiRequest<void>(`/chats/${chatId}/messages`, {
    method: 'DELETE',
    auth: true,
  });
}
