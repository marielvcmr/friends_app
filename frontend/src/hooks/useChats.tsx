import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ChatMessage, ChatParticipant, ChatSummary } from '@/api';
import { useAuth } from '@/hooks/useAuth';

export const DEFAULT_DEMO_MAIN_USER: ChatParticipant = {
  _id: 'demo-me',
  username: 'alexrivera',
  name: 'Alex',
  lastName: 'Rivera',
  avatarColor: 'purple',
  avatarMediaId: null,
};

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function createInitialDemoData(mainUserId: string): {
  chats: ChatSummary[];
  messagesByChatId: Record<string, ChatMessage[]>;
} {
  const maya: ChatParticipant = {
    _id: 'demo-peer-maya',
    username: 'mayachen',
    name: 'Maya',
    lastName: 'Chen',
    avatarColor: 'purple',
  };

  const lucas: ChatParticipant = {
    _id: 'demo-peer-lucas',
    username: 'lucasperez',
    name: 'Lucas',
    lastName: 'Perez',
    avatarColor: 'magenta',
  };

  const sofia: ChatParticipant = {
    _id: 'demo-peer-sofia',
    username: 'sofiagomez',
    name: 'Sofia',
    lastName: 'Gomez',
    avatarColor: 'orange',
  };

  const mayaMessages: ChatMessage[] = [
    {
      _id: 'msg-m-1',
      chatId: 'chat-maya',
      senderId: maya._id,
      type: 'text',
      text: 'Hey! Saw we both love film photography and ramen.',
      mediaId: null,
      createdAt: minutesAgoIso(55),
      status: 'sent',
    },
    {
      _id: 'msg-m-2',
      chatId: 'chat-maya',
      senderId: mainUserId,
      type: 'text',
      text: 'Yes!! Have you tried the new spot downtown yet?',
      mediaId: null,
      createdAt: minutesAgoIso(40),
      status: 'sent',
    },
    {
      _id: 'msg-m-3',
      chatId: 'chat-maya',
      senderId: maya._id,
      type: 'text',
      text: 'Not yet! Want to check it out this Saturday afternoon?',
      mediaId: null,
      createdAt: minutesAgoIso(6),
      status: 'sent',
    },
    {
      _id: 'msg-m-4',
      chatId: 'chat-maya',
      senderId: maya._id,
      type: 'text',
      text: 'I can bring my 35mm camera too!',
      mediaId: null,
      createdAt: minutesAgoIso(4),
      status: 'sent',
    },
  ];

  const lucasMessages: ChatMessage[] = [
    {
      _id: 'msg-l-1',
      chatId: 'chat-lucas',
      senderId: mainUserId,
      type: 'text',
      text: 'How did the homemade pasta turn out?',
      mediaId: null,
      createdAt: minutesAgoIso(180),
      status: 'sent',
    },
    {
      _id: 'msg-l-2',
      chatId: 'chat-lucas',
      senderId: lucas._id,
      type: 'text',
      text: 'Way better than expected! Sending you the recipe tonight.',
      mediaId: null,
      createdAt: minutesAgoIso(95),
      status: 'sent',
    },
  ];

  const sofiaMessages: ChatMessage[] = [
    {
      _id: 'msg-s-1',
      chatId: 'chat-sofia',
      senderId: sofia._id,
      type: 'text',
      text: 'Thanks for the book recommendation earlier!',
      mediaId: null,
      createdAt: minutesAgoIso(60 * 30),
      status: 'sent',
    },
    {
      _id: 'msg-s-2',
      chatId: 'chat-sofia',
      senderId: mainUserId,
      type: 'text',
      text: 'Anytime, hope you enjoy it!',
      mediaId: null,
      createdAt: minutesAgoIso(60 * 28),
      status: 'sent',
    },
  ];

  const chats: ChatSummary[] = [
    {
      _id: 'chat-maya',
      peer: maya,
      lastMessage: mayaMessages[mayaMessages.length - 1],
      unreadCount: 2,
      canSend: true,
      updatedAt: mayaMessages[mayaMessages.length - 1].createdAt,
    },
    {
      _id: 'chat-lucas',
      peer: lucas,
      lastMessage: lucasMessages[lucasMessages.length - 1],
      unreadCount: 1,
      canSend: true,
      updatedAt: lucasMessages[lucasMessages.length - 1].createdAt,
    },
    {
      _id: 'chat-sofia',
      peer: sofia,
      lastMessage: sofiaMessages[sofiaMessages.length - 1],
      unreadCount: 0,
      canSend: false,
      updatedAt: sofiaMessages[sofiaMessages.length - 1].createdAt,
    },
  ];

  return {
    chats,
    messagesByChatId: {
      'chat-maya': mayaMessages,
      'chat-lucas': lucasMessages,
      'chat-sofia': sofiaMessages,
    },
  };
}

interface ChatsContextValue {
  mainUser: ChatParticipant;
  chats: ChatSummary[];
  filteredChats: ChatSummary[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  getChatById: (chatId: string) => ChatSummary | undefined;
  getMessages: (chatId: string) => ChatMessage[];
  markAsRead: (chatId: string) => void;
  sendMessage: (
    chatId: string,
    senderId: string,
    text: string
  ) => ChatMessage | null;
}

const ChatsContext = createContext<ChatsContextValue | undefined>(undefined);

export function ChatsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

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
    return DEFAULT_DEMO_MAIN_USER;
  }, [user]);

  const initial = useMemo(
    () => createInitialDemoData(mainUser._id),
    [mainUser._id]
  );

  const [chats, setChats] = useState<ChatSummary[]>(initial.chats);
  const [messagesByChatId, setMessagesByChatId] = useState<
    Record<string, ChatMessage[]>
  >(initial.messagesByChatId);
  const [searchQuery, setSearchQuery] = useState('');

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

  const markAsRead = useCallback((chatId: string) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat._id === chatId && chat.unreadCount > 0
          ? { ...chat, unreadCount: 0 }
          : chat
      )
    );
  }, []);

  const sendMessage = useCallback(
    (chatId: string, senderId: string, rawText: string): ChatMessage | null => {
      const trimmed = rawText.trim();
      if (!trimmed) return null;

      const newMessage: ChatMessage = {
        _id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        chatId,
        senderId,
        clientMessageId: `cid-${Date.now()}`,
        type: 'text',
        text: trimmed,
        mediaId: null,
        createdAt: new Date().toISOString(),
        status: 'sent',
      };

      setMessagesByChatId((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), newMessage],
      }));

      setChats((prev) => {
        const updated = prev.map((chat) =>
          chat._id === chatId
            ? {
                ...chat,
                lastMessage: newMessage,
                updatedAt: newMessage.createdAt,
                unreadCount: 0,
              }
            : chat
        );
        return [...updated].sort(
          (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
        );
      });

      return newMessage;
    },
    []
  );

  const value = useMemo<ChatsContextValue>(
    () => ({
      mainUser,
      chats,
      filteredChats,
      searchQuery,
      setSearchQuery,
      getChatById,
      getMessages,
      markAsRead,
      sendMessage,
    }),
    [
      mainUser,
      chats,
      filteredChats,
      searchQuery,
      getChatById,
      getMessages,
      markAsRead,
      sendMessage,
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
