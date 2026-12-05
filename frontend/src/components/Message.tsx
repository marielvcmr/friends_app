// -c message
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ChatMessage } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { formatMessageTime } from '@/utils/dates';
import { AuthenticatedImage } from './AuthenticatedImage';

export interface MessageProps {
  message: ChatMessage;
  isMine: boolean;
  onRetry?: (message: ChatMessage) => void;
  onPressImage?: (message: ChatMessage) => void;
  style?: StyleProp<ViewStyle>;
}

export function Message({
  message,
  isMine,
  onRetry,
  onPressImage,
  style,
}: MessageProps) {
  const timeLabel = formatMessageTime(message.createdAt);
  const isFailed = message.status === 'failed';
  const isSending = message.status === 'sending';
  const isImageMessage =
    message.type === 'image' && Boolean(message.mediaId || message.imageUri);

  return (
    <View
      style={[
        styles.row,
        isMine ? styles.rowMine : styles.rowTheirs,
        style,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isMine ? styles.bubbleMine : styles.bubbleTheirs,
          isImageMessage && styles.bubbleImage,
        ]}
      >
        {isImageMessage ? (
          <Pressable
            onPress={() => onPressImage?.(message)}
            accessibilityRole="imagebutton"
            accessibilityLabel="View full image"
          >
            <AuthenticatedImage
              mediaId={message.mediaId}
              fallbackUri={message.imageUri}
              style={styles.attachmentImage}
              accessibilityLabel="Chat image attachment"
            />
          </Pressable>
        ) : (
          <Text
            style={[
              styles.text,
              isMine ? styles.textMine : styles.textTheirs,
            ]}
          >
            {message.text}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.metaRow,
          isMine ? styles.metaMine : styles.metaTheirs,
        ]}
      >
        {timeLabel ? <Text style={styles.time}>{timeLabel}</Text> : null}
        {isSending ? <Text style={styles.statusText}>· Sending</Text> : null}
        {isFailed ? (
          <Pressable
            onPress={() => onRetry?.(message)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Retry sending message"
          >
            <Text style={styles.failedText}>· Failed, tap to retry</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    gap: 4,
  },
  rowMine: {
    alignItems: 'flex-end',
  },
  rowTheirs: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 3,
    borderRadius: radii.card,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 6,
  },
  bubbleTheirs: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 6,
  },
  bubbleImage: {
    padding: 4,
    overflow: 'hidden',
  },
  attachmentImage: {
    width: 220,
    height: 220,
    borderRadius: radii.input,
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
  },
  textMine: {
    color: colors.white,
  },
  textTheirs: {
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  metaMine: {
    justifyContent: 'flex-end',
  },
  metaTheirs: {
    justifyContent: 'flex-start',
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  statusText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  failedText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.danger,
  },
});
