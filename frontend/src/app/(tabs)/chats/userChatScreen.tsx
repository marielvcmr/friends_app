import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ChatMessage, ChatParticipant } from '@/api';
import { Button, Message, MessageInput, UserIcon } from '@/components';
import { useChats } from '@/hooks/useChats';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

export interface UserChatScreenProps {
  chatId?: string;
  mainUser?: ChatParticipant;
  userInChat?: ChatParticipant;
  canSend?: boolean;
}

function parseParticipantParam(
  raw?: string | string[]
): ChatParticipant | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<ChatParticipant>;
    if (parsed && typeof parsed._id === 'string' && typeof parsed.name === 'string') {
      return {
        _id: parsed._id,
        username: parsed.username ?? 'user',
        name: parsed.name,
        lastName: parsed.lastName ?? '',
        avatarColor: parsed.avatarColor ?? 'purple',
        avatarMediaId: parsed.avatarMediaId ?? null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export default function UserChatScreen(props: UserChatScreenProps) {
  const params = useLocalSearchParams<{
    chatId?: string;
    mainUser?: string;
    userInChat?: string;
    canSend?: string;
  }>();

  const {
    mainUser: contextMainUser,
    getChatById,
    getMessages,
    markAsRead,
    sendMessage,
  } = useChats();

  const resolvedChatId =
    props.chatId ??
    (Array.isArray(params.chatId) ? params.chatId[0] : params.chatId) ??
    '';

  const storedChat = resolvedChatId ? getChatById(resolvedChatId) : undefined;

  const activeMainUser = useMemo<ChatParticipant>(
    () => props.mainUser ?? parseParticipantParam(params.mainUser) ?? contextMainUser,
    [props.mainUser, params.mainUser, contextMainUser]
  );

  const activeUserInChat = useMemo<ChatParticipant | null>(
    () =>
      props.userInChat ??
      parseParticipantParam(params.userInChat) ??
      storedChat?.peer ??
      null,
    [props.userInChat, params.userInChat, storedChat?.peer]
  );

  const activeCanSend = useMemo(() => {
    if (typeof props.canSend === 'boolean') return props.canSend;
    const paramCanSend = Array.isArray(params.canSend)
      ? params.canSend[0]
      : params.canSend;
    if (paramCanSend === 'false') return false;
    if (paramCanSend === 'true') return true;
    return storedChat?.canSend ?? true;
  }, [props.canSend, params.canSend, storedChat?.canSend]);

  const messages = getMessages(resolvedChatId);
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (resolvedChatId) {
      markAsRead(resolvedChatId);
    }
  }, [resolvedChatId, markAsRead]);

  const handleSend = () => {
    if (!activeCanSend || !resolvedChatId) return;
    const sent = sendMessage(resolvedChatId, activeMainUser._id, draft);
    if (sent) {
      setDraft('');
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
    }
  };

  const handlePickImage = () => {
    Alert.alert(
      'Attach image',
      'Image attachments will be enabled once the backend media upload endpoint is connected.'
    );
  };

  const handleOpenPeerProfile = () => {
    if (!activeUserInChat) return;
    Alert.alert(
      `${activeUserInChat.name} ${activeUserInChat.lastName}`,
      `Profile screen for @${activeUserInChat.username} will open here once implemented.`
    );
  };

  if (!activeUserInChat) {
    return (
      <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
        <View style={globalStyles.centeredContainer}>
          <Text style={styles.missingTitle}>Chat not found</Text>
          <Button
            label="Back to Chats"
            variant="primary"
            fullWidth={false}
            size="sm"
            onPress={() => router.back()}
            style={styles.missingButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={globalStyles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      >
        {/* Chat Top Header */}
        <View style={styles.topBar}>
          <Button
            label=""
            variant="ghost"
            fullWidth={false}
            size="sm"
            leftIcon={ICONS.arrowLeft}
            iconSize={20}
            iconTintColor={colors.textPrimary}
            accessibilityLabel="Back to chats"
            onPress={() => router.back()}
            style={styles.backButton}
          />

          <Pressable
            onPress={handleOpenPeerProfile}
            style={styles.peerRow}
            accessibilityRole="button"
            accessibilityLabel={`Open ${activeUserInChat.name}'s profile`}
          >
            <UserIcon
              firstName={activeUserInChat.name}
              lastName={activeUserInChat.lastName}
              color={activeUserInChat.avatarColor}
              size={40}
            />
            <View style={styles.peerIdentity}>
              <Text style={styles.peerName} numberOfLines={1}>
                {activeUserInChat.name} {activeUserInChat.lastName}
              </Text>
              <Text style={styles.peerHandle} numberOfLines={1}>
                @{activeUserInChat.username}
              </Text>
            </View>
          </Pressable>

          {!activeCanSend ? (
            <View style={styles.readOnlyPill}>
              <Text style={styles.readOnlyPillText}>Read-only</Text>
            </View>
          ) : null}
        </View>

        {/* Messages List */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <Message
              message={item}
              isMine={item.senderId === activeMainUser._id}
            />
          )}
          ListHeaderComponent={
            messages.length > 0 ? (
              <View style={styles.dayDividerWrapper}>
                <View style={styles.dayDividerPill}>
                  <Text style={styles.dayDividerText}>Today</Text>
                </View>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyConversation}>
              <UserIcon
                firstName={activeUserInChat.name}
                lastName={activeUserInChat.lastName}
                color={activeUserInChat.avatarColor}
                size={68}
              />
              <Text style={styles.emptyTitle}>
                Start chatting with {activeUserInChat.name}
              </Text>
              <Text style={styles.emptySubtitle}>
                Messages between {activeMainUser.name} and{' '}
                {activeUserInChat.name} appear here.
              </Text>
            </View>
          }
          contentContainerStyle={styles.messagesContent}
          ItemSeparatorComponent={() => <View style={styles.messageGap} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (messages.length > 0) {
              listRef.current?.scrollToEnd({ animated: false });
            }
          }}
        />

        {/* Bottom Composer */}
        <MessageInput
          value={draft}
          onChangeText={setDraft}
          onSend={handleSend}
          onPickImage={handlePickImage}
          disabled={!activeCanSend}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    minHeight: 40,
    borderRadius: radii.full,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  peerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  peerIdentity: {
    flex: 1,
  },
  peerName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  peerHandle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  readOnlyPill: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
  readOnlyPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  messagesContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  dayDividerWrapper: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dayDividerPill: {
    backgroundColor: '#ECEAE4',
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  dayDividerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  messageGap: {
    height: spacing.md,
  },
  emptyConversation: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  missingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  missingButton: {
    marginTop: spacing.xs,
  },
});
