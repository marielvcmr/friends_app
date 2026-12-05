// -c timelinePostCard
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { WallPost } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { formatRelativeTime } from '@/utils/dates';
import { AuthenticatedImage } from './AuthenticatedImage';
import type { PostAuthor } from './NotesCard';
import { UserIcon } from './UserIcon';

export interface TimelinePostCardProps {
  post: WallPost;
  author: PostAuthor;
  isLast?: boolean;
  onPressImage?: (post: WallPost) => void;
  onEdit?: (post: WallPost) => void;
  onDelete?: (post: WallPost) => void;
  style?: StyleProp<ViewStyle>;
}

export function TimelinePostCard({
  post,
  author,
  isLast = false,
  onPressImage,
  onEdit,
  onDelete,
  style,
}: TimelinePostCardProps) {
  const hasPhoto = Boolean(post.mediaId || post.imageUri);
  const hasText = Boolean(post.text?.trim());
  const relativeTime = formatRelativeTime(post.createdAt);
  const showActions = Boolean(onEdit || onDelete);

  const badgeLabel = hasPhoto && hasText
    ? 'Moment'
    : hasPhoto
      ? 'Photo'
      : 'Note';

  return (
    <View style={[styles.row, style]}>
      {/* Vertical timeline rail */}
      <View style={styles.railColumn} pointerEvents="none">
        <View
          style={[
            styles.dot,
            hasPhoto ? styles.dotMoment : styles.dotNote,
          ]}
        />
        {!isLast ? <View style={styles.line} /> : null}
      </View>

      {/* Post content card */}
      <View style={styles.card}>
        <View style={styles.header}>
          <UserIcon
            firstName={author.name}
            lastName={author.lastName}
            color={author.avatarColor}
            mediaId={author.avatarMediaId}
            size={32}
          />
          <View style={styles.authorMeta}>
            <Text style={styles.authorName} numberOfLines={1}>
              {author.name} {author.lastName}
            </Text>
            <Text style={styles.timestamp} numberOfLines={1}>
              {relativeTime || 'Recently'}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              hasPhoto ? styles.badgeMoment : styles.badgeNote,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                hasPhoto ? styles.badgeTextMoment : styles.badgeTextNote,
              ]}
            >
              {badgeLabel}
            </Text>
          </View>
        </View>

        {hasText ? <Text style={styles.bodyText}>{post.text}</Text> : null}

        {hasPhoto ? (
          <Pressable
            onPress={() => onPressImage?.(post)}
            disabled={!onPressImage}
            accessibilityRole="button"
            accessibilityLabel={`View image from ${author.name}'s post`}
            style={({ pressed }) => [
              styles.imageContainer,
              pressed && styles.imagePressed,
            ]}
          >
            <AuthenticatedImage
              mediaId={post.mediaId}
              fallbackUri={post.imageUri}
              style={styles.image}
              accessibilityLabel={post.text ?? `Post photo by ${author.name}`}
            />
          </Pressable>
        ) : null}

        {showActions ? (
          <View style={styles.actionsRow}>
            {onEdit ? (
              <Pressable
                onPress={() => onEdit(post)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Edit post"
                style={({ pressed }) => [
                  styles.actionChip,
                  pressed && styles.actionPressed,
                ]}
              >
                <Text style={styles.editLabel}>Edit</Text>
              </Pressable>
            ) : null}
            {onDelete ? (
              <Pressable
                onPress={() => onDelete(post)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Delete post"
                style={({ pressed }) => [
                  styles.actionChip,
                  pressed && styles.actionPressed,
                ]}
              >
                <Text style={styles.deleteLabel}>Delete</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm + 2,
  },
  railColumn: {
    width: 16,
    alignItems: 'center',
    paddingTop: 18,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  dotNote: {
    backgroundColor: colors.primary,
  },
  dotMoment: {
    backgroundColor: colors.success,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: '#E3E0D9',
    marginTop: 4,
    marginBottom: -18,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  authorMeta: {
    flex: 1,
    gap: 1,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timestamp: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  badgeNote: {
    backgroundColor: colors.primarySoft,
  },
  badgeMoment: {
    backgroundColor: '#E4F4F0',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextNote: {
    color: colors.primary,
  },
  badgeTextMoment: {
    color: colors.success,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  imageContainer: {
    width: '100%',
    height: 210,
    borderRadius: radii.input,
    overflow: 'hidden',
  },
  imagePressed: {
    opacity: 0.92,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  actionChip: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  actionPressed: {
    opacity: 0.65,
  },
  editLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  deleteLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
});
