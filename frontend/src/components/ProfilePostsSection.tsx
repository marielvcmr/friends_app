// -c profilePostsSection
import React, { useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { WallPost } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { Button } from './Button';
import { MomentsCard } from './MomentsCard';
import { NotesCard, type PostAuthor } from './NotesCard';
import {
  ProfilePostsTabBar,
  type ProfilePostsTab,
} from './ProfilePostsTabBar';
import { TimelinePostCard } from './TimelinePostCard';

export interface ProfilePostsSectionProps {
  posts: WallPost[];
  author: PostAuthor;
  canViewPosts: boolean;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onPressImage?: (post: WallPost) => void;
  onEditPost?: (post: WallPost) => void;
  onDeletePost?: (post: WallPost) => void;
  headerAction?: ReactNode;
  initialTab?: ProfilePostsTab;
  style?: StyleProp<ViewStyle>;
}

export function ProfilePostsSection({
  posts,
  author,
  canViewPosts,
  isLoading = false,
  error = null,
  onRetry,
  onPressImage,
  onEditPost,
  onDeletePost,
  headerAction,
  initialTab = 'timeline',
  style,
}: ProfilePostsSectionProps) {
  const [activeTab, setActiveTab] = useState<ProfilePostsTab>(initialTab);

  const isMomentPost = (post: WallPost) =>
    Boolean(post.mediaId || post.imageUri);

  // Moments: posts with a photo (with or without caption/comment)
  const moments = useMemo(
    () => posts.filter((post) => isMomentPost(post)),
    [posts]
  );

  // Notes: pure text-only posts (no photo)
  const notes = useMemo(
    () => posts.filter((post) => !isMomentPost(post) && Boolean(post.text?.trim())),
    [posts]
  );

  if (!canViewPosts) {
    return (
      <View style={[styles.wrapper, style]}>
        <Text style={styles.sectionTitle}>Posts</Text>
        <View style={styles.lockedCard}>
          <View style={styles.lockIconWrap}>
            <Image
              source={ICONS.lock}
              style={styles.lockIcon}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.stateTitle}>Wall is private</Text>
          <Text style={styles.stateSubtitle}>
            Become friends with {author.name} to see their timeline, notes, and
            photo moments.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleGroup}>
          <Text style={styles.sectionTitle}>Posts</Text>
          <Text style={styles.sectionCount}>
            {posts.length} {posts.length === 1 ? 'post' : 'posts'}
          </Text>
        </View>
        {headerAction ? <View>{headerAction}</View> : null}
      </View>

      <ProfilePostsTabBar
        activeTab={activeTab}
        timelineCount={posts.length}
        notesCount={notes.length}
        momentsCount={moments.length}
        onChangeTab={setActiveTab}
      />

      {isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.stateSubtitle}>Loading posts...</Text>
        </View>
      ) : error ? (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Could not load posts</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          {onRetry ? (
            <Button
              label="Try again"
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={onRetry}
              style={styles.retryButton}
            />
          ) : null}
        </View>
      ) : activeTab === 'timeline' ? (
        posts.length > 0 ? (
          <View style={styles.timelineList}>
            {posts.map((post, index) => (
              <TimelinePostCard
                key={post._id}
                post={post}
                author={author}
                isLast={index === posts.length - 1}
                onPressImage={onPressImage}
                onEdit={onEditPost}
                onDelete={onDeletePost}
              />
            ))}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>No posts yet</Text>
            <Text style={styles.stateSubtitle}>
              {author.name} hasn&apos;t shared anything on their wall yet.
            </Text>
          </View>
        )
      ) : activeTab === 'notes' ? (
        notes.length > 0 ? (
          <View style={styles.cardsStack}>
            {notes.map((post) => (
              <NotesCard
                key={post._id}
                post={post}
                author={author}
                onEdit={onEditPost}
                onDelete={onDeletePost}
              />
            ))}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>No notes yet</Text>
            <Text style={styles.stateSubtitle}>
              Text updates from {author.name} will show up here.
            </Text>
          </View>
        )
      ) : moments.length > 0 ? (
        <View style={styles.cardsStack}>
          {moments.map((post) => (
            <MomentsCard
              key={post._id}
              post={post}
              author={author}
              onPressImage={onPressImage}
              onEdit={onEditPost}
              onDelete={onDeletePost}
            />
          ))}
        </View>
      ) : (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>No moments yet</Text>
          <Text style={styles.stateSubtitle}>
            Photo posts from {author.name} will show up here.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    gap: spacing.sm,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  sectionCount: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  timelineList: {
    paddingTop: spacing.xs,
  },
  cardsStack: {
    gap: spacing.md,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  lockedCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  lockIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  lockIcon: {
    width: 20,
    height: 20,
    tintColor: colors.primary,
  },
  stateCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.sm,
  },
});
