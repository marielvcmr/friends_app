// -c userChatCard
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ChatSummary } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { formatRelativeTime } from '@/utils/dates';
import { UserIcon } from './UserIcon';

export interface UserChatCardProps {
  chat: ChatSummary;
  mainUserId: string;
  onPress: (chat: ChatSummary) => void;
  showDivider?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function UserChatCard({
  chat,
  mainUserId,
  onPress,
  showDivider = true,
  style,
}: UserChatCardProps) {
  const { peer, lastMessage, unreadCount, canSend, updatedAt } = chat;
  const hasUnread = unreadCount > 0;
  const relativeTime = formatRelativeTime(
    lastMessage?.createdAt ?? updatedAt ?? ''
  );

  let previewText = 'Say hi to start chatting';
  if (lastMessage) {
    const prefix = lastMessage.senderId === mainUserId ? 'You: ' : '';
    previewText =
      lastMessage.type === 'image'
        ? `${prefix}Photo`
        : `${prefix}${lastMessage.text ?? ''}`;
  }

  return (
    <Pressable
      onPress={() => onPress(chat)}
      accessibilityRole="button"
      accessibilityLabel={`Open chat with ${peer.name} ${peer.lastName}`}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.rowPressed,
        style,
      ]}
    >
      <UserIcon
        firstName={peer.name}
        lastName={peer.lastName}
        color={peer.avatarColor}
        mediaId={peer.avatarMediaId}
        size={48}
      />

      <View style={[styles.content, showDivider && styles.contentDivider]}>
        <View style={styles.topRow}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {peer.name} {peer.lastName}
            </Text>
            {!canSend ? (
              <View style={styles.readOnlyBadge}>
                <Text style={styles.readOnlyText}>Read-only</Text>
              </View>
            ) : null}
          </View>

          {relativeTime ? (
            <Text style={[styles.time, hasUnread && styles.timeUnread]}>
              {relativeTime}
            </Text>
          ) : null}
        </View>

        <View style={styles.bottomRow}>
          <Text
            style={[styles.preview, hasUnread && styles.previewUnread]}
            numberOfLines={1}
          >
            {previewText}
          </Text>

          {hasUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingLeft: spacing.md + 2,
    gap: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingRight: spacing.md + 2,
    gap: 3,
  },
  contentDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#ECEAE4',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  nameRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  readOnlyBadge: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  readOnlyText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  time: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  timeUnread: {
    color: colors.primary,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  preview: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
  },
  previewUnread: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCount: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
});
