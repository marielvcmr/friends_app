// -c notesCard
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { PublicUser, WallPost } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { formatRelativeTime } from '@/utils/dates';
import { UserIcon } from './UserIcon';

export type PostAuthor = Pick<
  PublicUser,
  '_id' | 'username' | 'name' | 'lastName' | 'avatarColor' | 'avatarMediaId'
>;

export interface NotesCardProps {
  post: WallPost;
  author: PostAuthor;
  style?: StyleProp<ViewStyle>;
}

export function NotesCard({ post, author, style }: NotesCardProps) {
  const relativeTime = formatRelativeTime(post.createdAt);

  return (
    <View style={[styles.card, style]}>
      <View style={styles.accentStrip} />

      <View style={styles.body}>
        <View style={styles.header}>
          <UserIcon
            firstName={author.name}
            lastName={author.lastName}
            color={author.avatarColor}
            size={34}
          />
          <View style={styles.authorInfo}>
            <Text style={styles.authorName} numberOfLines={1}>
              {author.name} {author.lastName}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              @{author.username}
              {relativeTime ? ` · ${relativeTime}` : ''}
            </Text>
          </View>
          <View style={styles.typePill}>
            <Text style={styles.typePillText}>Note</Text>
          </View>
        </View>

        {post.text ? <Text style={styles.noteText}>{post.text}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  accentStrip: {
    width: 4,
    backgroundColor: colors.primaryLight,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  authorInfo: {
    flex: 1,
    gap: 1,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  typePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  noteText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
});
