// -c momentsCard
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

export interface MomentsCardProps {
  post: WallPost;
  author: PostAuthor;
  onPressImage?: (post: WallPost) => void;
  style?: StyleProp<ViewStyle>;
}

export function MomentsCard({
  post,
  author,
  onPressImage,
  style,
}: MomentsCardProps) {
  const relativeTime = formatRelativeTime(post.createdAt);

  return (
    <View style={[styles.card, style]}>
      <Pressable
        onPress={() => onPressImage?.(post)}
        disabled={!onPressImage}
        accessibilityRole="button"
        accessibilityLabel={`Open photo moment by ${author.name}`}
        style={({ pressed }) => [
          styles.imageWrapper,
          pressed && styles.imagePressed,
        ]}
      >
        <AuthenticatedImage
          mediaId={post.mediaId}
          fallbackUri={post.imageUri}
          style={styles.image}
          accessibilityLabel={post.text ?? `Moment by ${author.name}`}
        />
        {relativeTime ? (
          <View style={styles.timeBadge}>
            <Text style={styles.timeBadgeText}>{relativeTime}</Text>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.footer}>
        <View style={styles.authorRow}>
          <UserIcon
            firstName={author.name}
            lastName={author.lastName}
            color={author.avatarColor}
            size={28}
          />
          <Text style={styles.authorName} numberOfLines={1}>
            {author.name} {author.lastName}
          </Text>
          <View style={styles.momentPill}>
            <Text style={styles.momentPillText}>Moment</Text>
          </View>
        </View>

        {post.text ? (
          <Text style={styles.caption} numberOfLines={3}>
            {post.text}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  imageWrapper: {
    width: '100%',
    height: 230,
    position: 'relative',
  },
  imagePressed: {
    opacity: 0.92,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  timeBadge: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
    backgroundColor: 'rgba(23, 23, 25, 0.68)',
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
  timeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.white,
  },
  footer: {
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  authorName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  momentPill: {
    backgroundColor: '#E4F4F0',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  momentPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
