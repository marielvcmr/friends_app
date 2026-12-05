import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import {
  ApiError,
  getChatMessagesApi,
  listChatsApi,
  markChatReadApi,
  uploadMediaApi,
  type ChatMessage,
  type ChatParticipant,
  type ChatSummary,
  type PickedImageAsset,
} from '@/api';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { env } from '@/utils/env';
import { createUuid } from '@/utils/uuid';

interface SocketSendAck {
  ok: boolean;
  message?: ChatMessage;
  error?: {
    code?: string;
    message?: string;
  };
}

function getChatSortTime(chat: ChatSummary): number {
  const raw = chat.lastMessage?.createdAt ?? chat.updatedAt ?? '';
  const ts = Date.parse(raw);
  return Number.isNaN(ts) ? 0 : ts;
}

function mergeMessagesChronological(
  existing: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  const byClientId = new Map<string, string>();

  const upsert = (msg: ChatMessage) => {
    const normalized: ChatMessage = {
      ...msg,
      status: msg.status ?? 'sent',
    };

    if (normalized.clientMessageId && byClientId.has(normalized.clientMessageId)) {
      const existingKey = byClientId.get(normalized.clientMessageId)!;
      const prev = byId.get(existingKey);
      // Prefer persisted message (non-local _id) over optimistic placeholder
      const isIncomingPersisted = !normalized._id.startsWith('local-');
      const isPrevPersisted = prev && !prev._id.startsWith('local-');

      if (isIncomingPersisted || !isPrevPersisted) {
        byId.delete(existingKey);
        byId.set(normalized._id, {
          ...prev,
          ...normalized,
          imageUri: normalized.imageUri ?? prev?.imageUri ?? null,
        });
        byClientId.set(normalized.clientMessageId, normalized._id);
      }
      return;
    }

    const prevById = byId.get(normalized._id);
    byId.set(normalized._id, {
      ...prevById,
      ...normalized,
      imageUri: normalized.imageUri ?? prevById?.imageUri ?? null,
    });
    if (normalized.clientMessageId) {
      byClientId.set(normalized.clientMessageId, normalized._id);
    }
  };

  for (const m of existing) upsert(m);
  for (const m of incoming) upsert(m);

  return Array.from(byId.values()).sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    if (diff !== 0) return diff;
    return a._id.localeCompare(b._id);
  });
}

interface ChatsContextValue {
  mainUser: ChatParticipant;
  chats: ChatSummary[];
  filteredChats: ChatSummary[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isLoadingChats: boolean;
  isRefreshingChats: boolean;
  chatsError: string | null;
  refreshChats: (silent?: boolean) => Promise<void>;
  getChatById: (chatId: string) => ChatSummary | undefined;
  getMessages: (chatId: string) => ChatMessage[];
  isLoadingMessages: (chatId: string) => boolean;
  hasMoreMessages: (chatId: string) => boolean;
  loadChatMessages: (chatId: string) => Promise<void>;
  loadOlderMessages: (chatId: string) => Promise<void>;
  markAsRead: (chatId: string, explicitMessageId?: string) => Promise<void>;
  sendTextMessage: (
    chatId: string,
    text: string
  ) => Promise<{ ok: boolean; error?: string }>;
  sendImageMessage: (
    chatId: string,
    asset: PickedImageAsset
  ) => Promise<{ ok: boolean; error?: string }>;
  retryMessage: (
    message: ChatMessage
  ) => Promise<{ ok: boolean; error?: string }>;
}

const ChatsContext = createContext<ChatsContextValue | undefined>(undefined);

const EMPTY_MAIN_USER: ChatParticipant = {
  _id: '',
  username: '',
  name: '',
  lastName: '',
  avatarColor: 'purple',
  avatarMediaId: null,
};

export function ChatsProvider({ children }: { children: ReactNode }) {
  const { user, token, isAuthenticated } = useAuth();
  const { socket, setUnreadChatsCount } = useSocket();
  const isLiveBackend = Boolean(
    env.isBackendConfigured && isAuthenticated && token && user
  );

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
    return EMPTY_MAIN_USER;
  }, [user]);

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [messagesByChatId, setMessagesByChatId] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [nextCursorByChatId, setNextCursorByChatId] = useState<
    Record<string, string | null>
  >({});
  const [loadingMessagesByChatId, setLoadingMessagesByChatId] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isRefreshingChats, setIsRefreshingChats] = useState(false);
  const [chatsError, setChatsError] = useState<string | null>(null);

  const messagesRef = useRef(messagesByChatId);
  messagesRef.current = messagesByChatId;

  const refreshChats = useCallback(
    async (silent = false) => {
      if (!isLiveBackend) {
        setChats([]);
        setMessagesByChatId({});
        setNextCursorByChatId({});
        setChatsError(null);
        setIsLoadingChats(false);
        setIsRefreshingChats(false);
        return;
      }

      if (!silent) {
        setIsRefreshingChats(true);
      }
      setChatsError(null);

      try {
        const response = await listChatsApi(1, 50);
        const normalized = response.data.map((chat) => ({
          ...chat,
          updatedAt: chat.lastMessage?.createdAt ?? chat.updatedAt ?? '',
        }));
        setChats(normalized);
        setUnreadChatsCount(
          typeof response.unreadChatCount === 'number'
            ? response.unreadChatCount
            : normalized.filter((c) => c.unreadCount > 0).length
        );
      } catch (err) {
        if (err instanceof ApiError) {
          setChatsError(err.message);
        } else {
          setChatsError('Could not load conversations. Pull to try again.');
        }
      } finally {
        setIsLoadingChats(false);
        setIsRefreshingChats(false);
      }
    },
    [isLiveBackend, setUnreadChatsCount]
  );

  // Initial load & cleanup on logout
  useEffect(() => {
    if (!isLiveBackend) {
      setChats([]);
      setMessagesByChatId({});
      setNextCursorByChatId({});
      setLoadingMessagesByChatId({});
      setChatsError(null);
      setIsLoadingChats(false);
      return;
    }

    setIsLoadingChats(true);
    void refreshChats(true);
  }, [isLiveBackend, refreshChats]);

  // Real-time Socket.IO listeners
  useEffect(() => {
    if (!socket || !isLiveBackend) return;

    const handleMessageNew = (incoming: ChatMessage) => {
      const persisted: ChatMessage = { ...incoming, status: 'sent' };

      setMessagesByChatId((prev) => ({
        ...prev,
        [persisted.chatId]: mergeMessagesChronological(
          prev[persisted.chatId] ?? [],
          [persisted]
        ),
      }));

      setChats((prev) => {
        const exists = prev.some((c) => c._id === persisted.chatId);
        if (!exists) return prev;
        const isOwn = persisted.senderId === mainUser._id;
        const next = prev.map((chat) =>
          chat._id === persisted.chatId
            ? {
                ...chat,
                lastMessage: persisted,
                updatedAt: persisted.createdAt,
                unreadCount: isOwn ? chat.unreadCount : chat.unreadCount + 1,
              }
            : chat
        );
        return next.sort((a, b) => getChatSortTime(b) - getChatSortTime(a));
      });
    };

    const handleChatUpdated = () => {
      void refreshChats(true);
    };

    const handleFriendshipUpdated = () => {
      void refreshChats(true);
    };

    const handleReconnect = () => {
      void refreshChats(true);
    };

    socket.on('message:new', handleMessageNew);
    socket.on('chat:updated', handleChatUpdated);
    socket.on('chat:read', handleChatUpdated);
    socket.on('friendship:updated', handleFriendshipUpdated);
    socket.on('connect', handleReconnect);

    return () => {
      socket.off('message:new', handleMessageNew);
      socket.off('chat:updated', handleChatUpdated);
      socket.off('chat:read', handleChatUpdated);
      socket.off('friendship:updated', handleFriendshipUpdated);
      socket.off('connect', handleReconnect);
    };
  }, [socket, isLiveBackend, mainUser._id, refreshChats]);

  // Refresh when app returns to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && isLiveBackend) {
        void refreshChats(true);
      }
    });
    return () => sub.remove();
  }, [isLiveBackend, refreshChats]);

  const loadChatMessages = useCallback(
    async (chatId: string) => {
      if (!isLiveBackend || !chatId) return;

      setLoadingMessagesByChatId((prev) => ({ ...prev, [chatId]: true }));
      try {
        const res = await getChatMessagesApi(chatId, undefined, 30);
        // Backend returns newest-first; merge sorts chronologically
        setMessagesByChatId((prev) => ({
          ...prev,
          [chatId]: mergeMessagesChronological(prev[chatId] ?? [], res.data),
        }));
        setNextCursorByChatId((prev) => ({
          ...prev,
          [chatId]: res.nextCursor,
        }));
      } catch {
        // Keep any existing messages visible
      } finally {
        setLoadingMessagesByChatId((prev) => ({ ...prev, [chatId]: false }));
      }
    },
    [isLiveBackend]
  );

  const loadOlderMessages = useCallback(
    async (chatId: string) => {
      if (!isLiveBackend || !chatId) return;
      const cursor = nextCursorByChatId[chatId];
      if (!cursor || loadingMessagesByChatId[chatId]) return;

      setLoadingMessagesByChatId((prev) => ({ ...prev, [chatId]: true }));
      try {
        const res = await getChatMessagesApi(chatId, cursor, 30);
        setMessagesByChatId((prev) => ({
          ...prev,
          [chatId]: mergeMessagesChronological(prev[chatId] ?? [], res.data),
        }));
        setNextCursorByChatId((prev) => ({
          ...prev,
          [chatId]: res.nextCursor,
        }));
      } finally {
        setLoadingMessagesByChatId((prev) => ({ ...prev, [chatId]: false }));
      }
    },
    [isLiveBackend, nextCursorByChatId, loadingMessagesByChatId]
  );

  const markAsRead = useCallback(
    async (chatId: string, explicitMessageId?: string) => {
      if (!chatId) return;

      setChats((prev) => {
        const next = prev.map((chat) =>
          chat._id === chatId && chat.unreadCount > 0
            ? { ...chat, unreadCount: 0 }
            : chat
        );
        setUnreadChatsCount(next.filter((c) => c.unreadCount > 0).length);
        return next;
      });

      if (!isLiveBackend) return;

      const list = messagesRef.current[chatId] ?? [];
      const latestPersisted = [...list]
        .reverse()
        .find((m) => !m._id.startsWith('local-'));
      const targetId = explicitMessageId ?? latestPersisted?._id;
      if (!targetId || targetId.startsWith('local-')) return;

      try {
        await markChatReadApi(chatId, targetId);
      } catch {
        // Non-blocking read marker update
      }
    },
    [isLiveBackend, setUnreadChatsCount]
  );

  const emitSocketSend = useCallback(
    (
      payload:
        | {
            chatId: string;
            clientMessageId: string;
            type: 'text';
            text: string;
          }
        | {
            chatId: string;
            clientMessageId: string;
            type: 'image';
            mediaId: string;
          }
    ): Promise<SocketSendAck> => {
      return new Promise((resolve) => {
        if (!socket || !socket.connected) {
          resolve({
            ok: false,
            error: {
              code: 'SOCKET_DISCONNECTED',
              message:
                'Realtime chat connection is not active yet. Check your connection and try again.',
            },
          });
          return;
        }

        const timer = setTimeout(() => {
          resolve({
            ok: false,
            error: {
              code: 'TIMEOUT',
              message: 'Message timed out. Tap to retry.',
            },
          });
        }, 15000);

        socket.emit('message:send', payload, (ack: SocketSendAck) => {
          clearTimeout(timer);
          resolve(
            ack ?? {
              ok: false,
              error: { code: 'UNKNOWN', message: 'Could not send message.' },
            }
          );
        });
      });
    },
    [socket]
  );

  const sendTextMessage = useCallback(
    async (
      chatId: string,
      rawText: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = rawText.trim();
      if (!trimmed || !chatId || !mainUser._id) {
        return { ok: false };
      }

      const clientMessageId = createUuid();
      const optimistic: ChatMessage = {
        _id: `local-${clientMessageId}`,
        chatId,
        senderId: mainUser._id,
        clientMessageId,
        type: 'text',
        text: trimmed,
        mediaId: null,
        createdAt: new Date().toISOString(),
        status: 'sending',
      };

      setMessagesByChatId((prev) => ({
        ...prev,
        [chatId]: mergeMessagesChronological(prev[chatId] ?? [], [optimistic]),
      }));

      const ack = await emitSocketSend({
        chatId,
        clientMessageId,
        type: 'text',
        text: trimmed,
      });

      if (ack.ok && ack.message) {
        const persisted: ChatMessage = { ...ack.message, status: 'sent' };
        setMessagesByChatId((prev) => ({
          ...prev,
          [chatId]: mergeMessagesChronological(prev[chatId] ?? [], [persisted]),
        }));
        setChats((prev) => {
          const next = prev.map((c) =>
            c._id === chatId
              ? {
                  ...c,
                  lastMessage: persisted,
                  updatedAt: persisted.createdAt,
                }
              : c
          );
          return next.sort((a, b) => getChatSortTime(b) - getChatSortTime(a));
        });
        return { ok: true };
      }

      setMessagesByChatId((prev) => ({
        ...prev,
        [chatId]: (prev[chatId] ?? []).map((m) =>
          m.clientMessageId === clientMessageId ? { ...m, status: 'failed' } : m
        ),
      }));
      return {
        ok: false,
        error: ack.error?.message ?? 'Could not send message.',
      };
    },
    [mainUser._id, emitSocketSend]
  );

  const sendImageMessage = useCallback(
    async (
      chatId: string,
      asset: PickedImageAsset
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!chatId || !mainUser._id) return { ok: false };

      const clientMessageId = createUuid();
      const optimistic: ChatMessage = {
        _id: `local-${clientMessageId}`,
        chatId,
        senderId: mainUser._id,
        clientMessageId,
        type: 'image',
        text: null,
        mediaId: null,
        imageUri: asset.uri,
        createdAt: new Date().toISOString(),
        status: 'sending',
      };

      setMessagesByChatId((prev) => ({
        ...prev,
        [chatId]: mergeMessagesChronological(prev[chatId] ?? [], [optimistic]),
      }));

      try {
        const { media } = await uploadMediaApi({
          asset,
          purpose: 'chat',
          chatId,
        });

        // Attach staged mediaId to optimistic message so retry can reuse it
        setMessagesByChatId((prev) => ({
          ...prev,
          [chatId]: (prev[chatId] ?? []).map((m) =>
            m.clientMessageId === clientMessageId
              ? { ...m, mediaId: media._id }
              : m
          ),
        }));

        const ack = await emitSocketSend({
          chatId,
          clientMessageId,
          type: 'image',
          mediaId: media._id,
        });

        if (ack.ok && ack.message) {
          const persisted: ChatMessage = {
            ...ack.message,
            imageUri: asset.uri,
            status: 'sent',
          };
          setMessagesByChatId((prev) => ({
            ...prev,
            [chatId]: mergeMessagesChronological(prev[chatId] ?? [], [
              persisted,
            ]),
          }));
          setChats((prev) => {
            const next = prev.map((c) =>
              c._id === chatId
                ? {
                    ...c,
                    lastMessage: persisted,
                    updatedAt: persisted.createdAt,
                  }
                : c
            );
            return next.sort((a, b) => getChatSortTime(b) - getChatSortTime(a));
          });
          return { ok: true };
        }

        setMessagesByChatId((prev) => ({
          ...prev,
          [chatId]: (prev[chatId] ?? []).map((m) =>
            m.clientMessageId === clientMessageId
              ? { ...m, status: 'failed' }
              : m
          ),
        }));
        return {
          ok: false,
          error: ack.error?.message ?? 'Could not send photo.',
        };
      } catch (err) {
        setMessagesByChatId((prev) => ({
          ...prev,
          [chatId]: (prev[chatId] ?? []).map((m) =>
            m.clientMessageId === clientMessageId
              ? { ...m, status: 'failed' }
              : m
          ),
        }));
        return {
          ok: false,
          error:
            err instanceof ApiError
              ? err.message
              : 'Could not upload image. Please try again.',
        };
      }
    },
    [mainUser._id, emitSocketSend]
  );

  const retryMessage = useCallback(
    async (message: ChatMessage): Promise<{ ok: boolean; error?: string }> => {
      const clientMessageId = message.clientMessageId ?? createUuid();

      setMessagesByChatId((prev) => ({
        ...prev,
        [message.chatId]: (prev[message.chatId] ?? []).map((m) =>
          m._id === message._id
            ? { ...m, clientMessageId, status: 'sending' }
            : m
        ),
      }));

      let ack: SocketSendAck;
      if (message.type === 'image') {
        let mediaId = message.mediaId;
        if (!mediaId && message.imageUri) {
          try {
            const { media } = await uploadMediaApi({
              asset: { uri: message.imageUri },
              purpose: 'chat',
              chatId: message.chatId,
            });
            mediaId = media._id;
          } catch (err) {
            setMessagesByChatId((prev) => ({
              ...prev,
              [message.chatId]: (prev[message.chatId] ?? []).map((m) =>
                m._id === message._id ? { ...m, status: 'failed' } : m
              ),
            }));
            return {
              ok: false,
              error:
                err instanceof ApiError
                  ? err.message
                  : 'Image upload failed again.',
            };
          }
        }

        if (!mediaId) {
          return { ok: false, error: 'Image is no longer available to retry.' };
        }

        ack = await emitSocketSend({
          chatId: message.chatId,
          clientMessageId,
          type: 'image',
          mediaId,
        });
      } else {
        ack = await emitSocketSend({
          chatId: message.chatId,
          clientMessageId,
          type: 'text',
          text: message.text ?? '',
        });
      }

      if (ack.ok && ack.message) {
        const persisted: ChatMessage = {
          ...ack.message,
          imageUri: message.imageUri ?? null,
          status: 'sent',
        };
        setMessagesByChatId((prev) => ({
          ...prev,
          [message.chatId]: mergeMessagesChronological(
            prev[message.chatId] ?? [],
            [persisted]
          ),
        }));
        return { ok: true };
      }

      setMessagesByChatId((prev) => ({
        ...prev,
        [message.chatId]: (prev[message.chatId] ?? []).map((m) =>
          m._id === message._id ? { ...m, status: 'failed' } : m
        ),
      }));
      return {
        ok: false,
        error: ack.error?.message ?? 'Could not resend message.',
      };
    },
    [emitSocketSend]
  );

  const filteredChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return chats;

    return chats.filter((chat) => {
      const fullName = `${chat.peer.name} ${chat.peer.lastName}`.toLowerCase();
      return (
        fullName.includes(query) ||
        chat.peer.username.toLowerCase().includes(query) ||
        (chat.lastMessage?.text?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [chats, searchQuery]);

  const getChatById = useCallback(
    (chatId: string) => chats.find((item) => item._id === chatId),
    [chats]
  );

  const getMessages = useCallback(
    (chatId: string) => messagesByChatId[chatId] ?? [],
    [messagesByChatId]
  );

  const isLoadingMessages = useCallback(
    (chatId: string) => Boolean(loadingMessagesByChatId[chatId]),
    [loadingMessagesByChatId]
  );

  const hasMoreMessages = useCallback(
    (chatId: string) => Boolean(nextCursorByChatId[chatId]),
    [nextCursorByChatId]
  );

  const value = useMemo<ChatsContextValue>(
    () => ({
      mainUser,
      chats,
      filteredChats,
      searchQuery,
      setSearchQuery,
      isLoadingChats,
      isRefreshingChats,
      chatsError,
      refreshChats,
      getChatById,
      getMessages,
      isLoadingMessages,
      hasMoreMessages,
      loadChatMessages,
      loadOlderMessages,
      markAsRead,
      sendTextMessage,
      sendImageMessage,
      retryMessage,
    }),
    [
      mainUser,
      chats,
      filteredChats,
      searchQuery,
      isLoadingChats,
      isRefreshingChats,
      chatsError,
      refreshChats,
      getChatById,
      getMessages,
      isLoadingMessages,
      hasMoreMessages,
      loadChatMessages,
      loadOlderMessages,
      markAsRead,
      sendTextMessage,
      sendImageMessage,
      retryMessage,
    ]
  );

  return (
    <ChatsContext.Provider value={value}>{children}</ChatsContext.Provider>
  );
}

export function useChats(): ChatsContextValue {
  const ctx = useContext(ChatsContext);
  if (!ctx) {
    throw new Error('useChats must be used inside a ChatsProvider.');
  }
  return ctx;
}
