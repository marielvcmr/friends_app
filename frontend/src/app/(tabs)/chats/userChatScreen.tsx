import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import type { ChatMessage, ChatParticipant } from '@/api';
import {
  AuthenticatedImage,
  Button,
  Message,
  MessageInput,
  UserIcon,
} from '@/components';
import { useChats } from '@/hooks/useChats';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { pickImageAsset } from '@/utils/imagePicker';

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
    if (
      parsed &&
      typeof parsed._id === 'string' &&
      typeof parsed.name === 'string'
    ) {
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
  const insets = useSafeAreaInsets();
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
    isLoadingMessages,
    hasMoreMessages,
    loadChatMessages,
    loadOlderMessages,
    markAsRead,
    sendTextMessage,
    sendImageMessage,
    retryMessage,
    clearChat,
    removeFriendByPeerId,
  } = useChats();

  const resolvedChatId =
    props.chatId ??
    (Array.isArray(params.chatId) ? params.chatId[0] : params.chatId) ??
    '';

  const storedChat = resolvedChatId ? getChatById(resolvedChatId) : undefined;

  const activeMainUser = useMemo<ChatParticipant>(
    () =>
      props.mainUser ??
      parseParticipantParam(params.mainUser) ??
      contextMainUser,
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
    if (typeof storedChat?.canSend === 'boolean') return storedChat.canSend;
    const paramCanSend = Array.isArray(params.canSend)
      ? params.canSend[0]
      : params.canSend;
    if (paramCanSend === 'false') return false;
    return true;
  }, [props.canSend, params.canSend, storedChat?.canSend]);

  const messages = getMessages(resolvedChatId);
  const loadingHistory = isLoadingMessages(resolvedChatId);
  const canLoadOlder = hasMoreMessages(resolvedChatId);

  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [viewerMessage, setViewerMessage] = useState<ChatMessage | null>(null);

  // Header three-dots popup menu & confirmation modals
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isRemovingFriend, setIsRemovingFriend] = useState(false);

  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (resolvedChatId) {
      void loadChatMessages(resolvedChatId);
    }
  }, [resolvedChatId, loadChatMessages]);

  // Mark latest persisted message as read whenever messages are visible
  const latestPersistedMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (!messages[i]._id.startsWith('local-')) {
        return messages[i]._id;
      }
    }
    return undefined;
  }, [messages]);

  useEffect(() => {
    if (resolvedChatId && latestPersistedMessageId) {
      void markAsRead(resolvedChatId, latestPersistedMessageId);
    }
  }, [resolvedChatId, latestPersistedMessageId, markAsRead]);

  const handleSend = async () => {
    if (!activeCanSend || !resolvedChatId) return;
    const textToSend = draft.trim();
    if (!textToSend) return;

    setDraft('');
    setSendError(null);
    const result = await sendTextMessage(resolvedChatId, textToSend);
    if (!result.ok && result.error) {
      setSendError(result.error);
    }
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 60);
  };

  const handlePickImage = async () => {
    if (!activeCanSend || !resolvedChatId || isUploadingImage) return;
    setSendError(null);

    const { asset, error } = await pickImageAsset('library');
    if (error) {
      Alert.alert('Image selection', error);
      return;
    }
    if (!asset) return;

    setIsUploadingImage(true);
    try {
      const result = await sendImageMessage(resolvedChatId, asset);
      if (!result.ok && result.error) {
        setSendError(result.error);
      }
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 80);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRetry = async (failedMessage: ChatMessage) => {
    setSendError(null);
    const result = await retryMessage(failedMessage);
    if (!result.ok && result.error) {
      setSendError(result.error);
    }
  };

  const handleOpenPeerProfile = () => {
    setMenuOpen(false);
    if (!activeUserInChat) return;
    router.push({
      pathname: '/users/[id]',
      params: { id: activeUserInChat._id },
    });
  };

  const handleRequestClearChat = () => {
    setMenuOpen(false);
    setConfirmClearOpen(true);
  };

  const handleConfirmClearChat = async () => {
    if (!resolvedChatId || isClearing) return;
    setIsClearing(true);
    setSendError(null);
    try {
      const result = await clearChat(resolvedChatId);
      setConfirmClearOpen(false);
      if (!result.ok && result.error) {
        setSendError(result.error);
      }
    } finally {
      setIsClearing(false);
    }
  };

  const handleRequestRemoveFriend = () => {
    setMenuOpen(false);
    setConfirmRemoveOpen(true);
  };

  const handleConfirmRemoveFriend = async () => {
    if (!activeUserInChat || isRemovingFriend) return;
    setIsRemovingFriend(true);
    setSendError(null);
    try {
      const result = await removeFriendByPeerId(activeUserInChat._id);
      setConfirmRemoveOpen(false);
      if (!result.ok && result.error) {
        setSendError(result.error);
      }
    } finally {
      setIsRemovingFriend(false);
    }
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
            style={styles.headerIconButton}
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
              mediaId={activeUserInChat.avatarMediaId}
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

          <Button
            label=""
            variant="ghost"
            fullWidth={false}
            size="sm"
            leftIcon={ICONS.moreVertical}
            iconSize={20}
            iconTintColor={colors.textPrimary}
            accessibilityLabel="Chat options"
            onPress={() => setMenuOpen(true)}
            style={styles.headerIconButton}
          />
        </View>

        {sendError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorBannerText}>{sendError}</Text>
          </View>
        ) : null}

        {/* Messages List */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <Message
              message={item}
              isMine={item.senderId === activeMainUser._id}
              onRetry={handleRetry}
              onPressImage={setViewerMessage}
            />
          )}
          ListHeaderComponent={
            canLoadOlder ? (
              <View style={styles.loadOlderWrapper}>
                <Button
                  label="Load older messages"
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  loading={loadingHistory}
                  onPress={() => loadOlderMessages(resolvedChatId)}
                />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            loadingHistory ? (
              <View style={styles.emptyConversation}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.emptySubtitle}>Loading messages...</Text>
              </View>
            ) : (
              <View style={styles.emptyConversation}>
                <UserIcon
                  firstName={activeUserInChat.name}
                  lastName={activeUserInChat.lastName}
                  color={activeUserInChat.avatarColor}
                  mediaId={activeUserInChat.avatarMediaId}
                  size={68}
                />
                <Text style={styles.emptyTitle}>
                  Start chatting with {activeUserInChat.name}
                </Text>
                <Text style={styles.emptySubtitle}>
                  Messages between {activeMainUser.name || 'you'} and{' '}
                  {activeUserInChat.name} appear here.
                </Text>
              </View>
            )
          }
          contentContainerStyle={styles.messagesContent}
          ItemSeparatorComponent={() => <View style={styles.messageGap} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (messages.length > 0 && !canLoadOlder) {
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
          disabled={!activeCanSend || isUploadingImage}
        />
      </KeyboardAvoidingView>

      {/* Top-Right Three-Dots Popup Menu */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <View style={styles.popupBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
            accessibilityLabel="Close chat options"
          />
          <View
            style={[
              styles.popupMenu,
              { top: Math.max(insets.top, 12) + 54 },
            ]}
          >
            <Pressable
              onPress={handleOpenPeerProfile}
              accessibilityRole="menuitem"
              style={({ pressed }) => [
                styles.popupItem,
                pressed && styles.popupItemPressed,
              ]}
            >
              <Image
                source={ICONS.user}
                style={styles.popupIcon}
                resizeMode="contain"
              />
              <Text style={styles.popupItemText}>View profile</Text>
            </Pressable>

            <View style={styles.popupDivider} />

            <Pressable
              onPress={handleRequestClearChat}
              accessibilityRole="menuitem"
              style={({ pressed }) => [
                styles.popupItem,
                pressed && styles.popupItemPressed,
              ]}
            >
              <Image
                source={ICONS.close}
                style={styles.popupIcon}
                resizeMode="contain"
              />
              <Text style={styles.popupItemText}>Clear chat</Text>
            </Pressable>

            {activeCanSend ? (
              <>
                <View style={styles.popupDivider} />
                <Pressable
                  onPress={handleRequestRemoveFriend}
                  accessibilityRole="menuitem"
                  style={({ pressed }) => [
                    styles.popupItem,
                    pressed && styles.popupItemDangerPressed,
                  ]}
                >
                  <Image
                    source={ICONS.users}
                    style={[styles.popupIcon, styles.popupIconDanger]}
                    resizeMode="contain"
                  />
                  <Text style={styles.popupItemDangerText}>Remove friend</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Clear Chat Confirmation Modal */}
      <Modal
        visible={confirmClearOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmClearOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setConfirmClearOpen(false)}
            accessibilityLabel="Cancel clear chat"
          />
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Clear chat for both?</Text>
            <Text style={styles.confirmSubtitle}>
              This will empty the message history in your conversation with{' '}
              {activeUserInChat.name} for both participants.
            </Text>

            <View style={styles.confirmActions}>
              <Button
                label="Cancel"
                variant="secondary"
                size="md"
                onPress={() => setConfirmClearOpen(false)}
                style={styles.confirmBtn}
              />
              <Button
                label="Clear"
                variant="danger"
                size="md"
                loading={isClearing}
                onPress={handleConfirmClearChat}
                style={styles.confirmBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Remove Friend Confirmation Modal */}
      <Modal
        visible={confirmRemoveOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmRemoveOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setConfirmRemoveOpen(false)}
            accessibilityLabel="Cancel remove friend"
          />
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Remove {activeUserInChat.name}?
            </Text>
            <Text style={styles.confirmSubtitle}>
              You will no longer see each other&apos;s private photos or wall
              posts. Your chat history will stay available in read-only mode.
            </Text>

            <View style={styles.confirmActions}>
              <Button
                label="Cancel"
                variant="secondary"
                size="md"
                onPress={() => setConfirmRemoveOpen(false)}
                style={styles.confirmBtn}
              />
              <Button
                label="Remove"
                variant="danger"
                size="md"
                loading={isRemovingFriend}
                onPress={handleConfirmRemoveFriend}
                style={styles.confirmBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Full-Screen Chat Image Viewer */}
      <Modal
        visible={Boolean(viewerMessage)}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerMessage(null)}
      >
        <View style={styles.viewerBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setViewerMessage(null)}
            accessibilityLabel="Close image viewer"
          />
          <Pressable
            onPress={() => setViewerMessage(null)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close image"
            style={styles.viewerCloseButton}
          >
            <Image
              source={ICONS.close}
              style={styles.viewerCloseIcon}
              resizeMode="contain"
            />
          </Pressable>
          {viewerMessage ? (
            <View style={styles.viewerContent}>
              <AuthenticatedImage
                mediaId={viewerMessage.mediaId}
                fallbackUri={viewerMessage.imageUri}
                contentFit="contain"
                style={styles.viewerImage}
              />
            </View>
          ) : null}
        </View>
      </Modal>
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
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  headerIconButton: {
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
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  messagesContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  loadOlderWrapper: {
    alignItems: 'center',
    marginBottom: spacing.md,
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
  popupBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 25, 0.14)',
  },
  popupMenu: {
    position: 'absolute',
    right: spacing.md,
    width: 210,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  popupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 46,
  },
  popupItemPressed: {
    backgroundColor: colors.background,
  },
  popupItemDangerPressed: {
    backgroundColor: colors.dangerSoft,
  },
  popupIcon: {
    width: 17,
    height: 17,
    tintColor: colors.textPrimary,
  },
  popupIconDanger: {
    tintColor: colors.danger,
  },
  popupItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  popupItemDangerText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
  },
  popupDivider: {
    height: 1,
    backgroundColor: colors.background,
    marginHorizontal: spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 25, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.card + 6,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  confirmTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  confirmSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  confirmBtn: {
    flex: 1,
  },
  viewerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 15, 18, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  viewerCloseButton: {
    position: 'absolute',
    top: 48,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  viewerCloseIcon: {
    width: 16,
    height: 16,
    tintColor: colors.white,
  },
  viewerContent: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
  },
  viewerImage: {
    width: '100%',
    height: 420,
    borderRadius: radii.card,
    backgroundColor: 'transparent',
  },
});
