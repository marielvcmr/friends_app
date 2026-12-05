import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { WallPost } from '@/api';
import {
  AuthenticatedImage,
  Button,
  HeaderDescription,
  InterestCard,
  PostComposerModal,
  ProfilePostsSection,
  UserIcon,
} from '@/components';
import { useMediaSource } from '@/hooks/useMediaSource';
import { useMyProfile } from '@/hooks/useMyProfile';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { getInterestLabel } from '@/utils/interests';

interface ViewerMedia {
  mediaId?: string | null;
  fallbackUri?: string | null;
  caption?: string | null;
}

export default function ProfileScreen() {
  const {
    user,
    author,
    posts,
    isLoadingPosts,
    isRefreshing,
    postsError,
    isSavingPost,
    postActionError,
    clearPostActionError,
    refresh,
    retryPosts,
    createPost,
    editPost,
    deletePost,
    logout,
  } = useMyProfile();

  const [composerVisible, setComposerVisible] = useState(false);
  const [editingPost, setEditingPost] = useState<WallPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<WallPost | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [viewerMedia, setViewerMedia] = useState<ViewerMedia | null>(null);

  const { source: avatarSource } = useMediaSource(user.avatarMediaId);

  const handleOpenAddPost = () => {
    clearPostActionError();
    setEditingPost(null);
    setComposerVisible(true);
  };

  const handleOpenEditPost = (post: WallPost) => {
    clearPostActionError();
    setEditingPost(post);
    setComposerVisible(true);
  };

  const handleCloseComposer = () => {
    setComposerVisible(false);
    setEditingPost(null);
    clearPostActionError();
  };

  const handleSubmitPost = async (text: string) => {
    const ok = editingPost
      ? await editPost(editingPost._id, text)
      : await createPost(text);
    if (ok) {
      handleCloseComposer();
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!deletingPost) return;
    const targetId = deletingPost._id;
    setDeletingPost(null);
    await deletePost(targetId);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
    router.replace('/(auth)/loginScreen');
  };

  const handlePressPostImage = (post: WallPost) => {
    setViewerMedia({
      mediaId: post.mediaId,
      fallbackUri: post.imageUri,
      caption: post.text,
    });
  };

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <HeaderDescription
          title="Profile"
          description="Your personal info and wall"
          rightAccessory={
            <Pressable
              onPress={() => setShowLogoutConfirm(true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Log out"
              style={({ pressed }) => [
                styles.logoutPill,
                pressed && styles.logoutPillPressed,
              ]}
            >
              <Text style={styles.logoutPillText}>Log out</Text>
            </Pressable>
          }
          style={styles.header}
        />

        <View style={styles.sectionsStack}>
          {/* My Profile Hero Card */}
          <View style={styles.profileCard}>
            <View style={styles.heroRow}>
              {user.avatarMediaId && avatarSource ? (
                <Pressable
                  onPress={() =>
                    setViewerMedia({
                      mediaId: user.avatarMediaId,
                      caption: `${user.name} ${user.lastName}`,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel="View your profile photo"
                >
                  <AuthenticatedImage
                    mediaId={user.avatarMediaId}
                    style={styles.avatarPhoto}
                    accessibilityLabel="Your profile photo"
                  />
                </Pressable>
              ) : (
                <UserIcon
                  firstName={user.name}
                  lastName={user.lastName}
                  color={user.avatarColor}
                  size={76}
                />
              )}

              <View style={styles.heroIdentity}>
                <Text style={styles.heroName} numberOfLines={2}>
                  {user.name} {user.lastName}, {user.age}
                </Text>
                <Text style={styles.heroHandle} numberOfLines={1}>
                  @{user.username}
                </Text>
                <Text style={styles.heroEmail} numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
            </View>

            {user.bio ? (
              <Text style={styles.bio}>{user.bio}</Text>
            ) : (
              <Text style={styles.bioPlaceholder}>
                Add a short bio so friends know what you&apos;re into.
              </Text>
            )}

            {user.interests.length > 0 ? (
              <View style={styles.interestsRow}>
                {user.interests.map((interestId) => (
                  <InterestCard
                    key={interestId}
                    label={getInterestLabel(interestId)}
                    size="sm"
                    interactive={false}
                    variant="common"
                  />
                ))}
              </View>
            ) : null}

            {/* Primary Actions: Add post + Edit profile */}
            <View style={styles.actionsRow}>
              <Button
                label="Add"
                variant="primary"
                size="md"
                leftIcon={ICONS.add}
                iconSize={16}
                onPress={handleOpenAddPost}
                accessibilityLabel="Add new post"
                style={styles.actionBtn}
              />
              <Button
                label="Edit profile"
                variant="outline"
                size="md"
                onPress={() => router.push('/edit-profile')}
                accessibilityLabel="Edit profile"
                style={styles.actionBtn}
              />
            </View>
          </View>

          {/* Additional Photos Gallery */}
          {user.photoIds && user.photoIds.length > 0 ? (
            <View style={styles.photosSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>Photos</Text>
                <Text style={styles.sectionMeta}>{user.photoIds.length}/6</Text>
              </View>
              <View style={styles.photoGrid}>
                {user.photoIds.map((photoId) => (
                  <Pressable
                    key={photoId}
                    onPress={() => setViewerMedia({ mediaId: photoId })}
                    accessibilityRole="button"
                    accessibilityLabel="View gallery photo"
                    style={({ pressed }) => [
                      styles.photoTile,
                      pressed && styles.photoTilePressed,
                    ]}
                  >
                    <AuthenticatedImage
                      mediaId={photoId}
                      style={styles.photoTileImage}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Reused ProfilePostsSection with owner actions + Add shortcut */}
          <ProfilePostsSection
            posts={posts}
            author={author}
            canViewPosts
            isLoading={isLoadingPosts}
            error={postsError}
            onRetry={retryPosts}
            onPressImage={handlePressPostImage}
            onEditPost={handleOpenEditPost}
            onDeletePost={setDeletingPost}
            headerAction={
              <Button
                label="Add"
                variant="secondary"
                size="sm"
                fullWidth={false}
                leftIcon={ICONS.add}
                iconSize={14}
                onPress={handleOpenAddPost}
                style={styles.postsAddBtn}
              />
            }
          />
        </View>
      </ScrollView>

      {/* Create / Edit Post Modal */}
      <PostComposerModal
        visible={composerVisible}
        mode={editingPost ? 'edit' : 'create'}
        initialText={editingPost?.text ?? ''}
        isSubmitting={isSavingPost}
        error={postActionError}
        onSubmit={handleSubmitPost}
        onClose={handleCloseComposer}
      />

      {/* Delete Post Confirmation Modal */}
      <Modal
        visible={Boolean(deletingPost)}
        transparent
        animationType="fade"
        onRequestClose={() => setDeletingPost(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setDeletingPost(null)}
            accessibilityLabel="Cancel delete post"
          />
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Delete post?</Text>
            <Text style={styles.confirmSubtitle}>
              This post will be permanently removed from your wall.
            </Text>
            <View style={styles.confirmActions}>
              <Button
                label="Cancel"
                variant="secondary"
                size="md"
                onPress={() => setDeletingPost(null)}
                style={styles.actionBtn}
              />
              <Button
                label="Delete"
                variant="danger"
                size="md"
                onPress={handleConfirmDeletePost}
                style={styles.actionBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Log Out Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutConfirm(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowLogoutConfirm(false)}
            accessibilityLabel="Cancel log out"
          />
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Log out?</Text>
            <Text style={styles.confirmSubtitle}>
              You can sign back in anytime with your username or email.
            </Text>
            <View style={styles.confirmActions}>
              <Button
                label="Cancel"
                variant="secondary"
                size="md"
                onPress={() => setShowLogoutConfirm(false)}
                style={styles.actionBtn}
              />
              <Button
                label="Log out"
                variant="danger"
                size="md"
                onPress={handleConfirmLogout}
                style={styles.actionBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Full-Screen Photo Viewer Modal */}
      <Modal
        visible={Boolean(viewerMedia)}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerMedia(null)}
      >
        <View style={styles.viewerBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setViewerMedia(null)}
            accessibilityLabel="Close photo viewer"
          />
          <Pressable
            onPress={() => setViewerMedia(null)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close photo"
            style={styles.viewerCloseButton}
          >
            <Image
              source={ICONS.close}
              style={styles.viewerCloseIcon}
              resizeMode="contain"
            />
          </Pressable>

          {viewerMedia ? (
            <View style={styles.viewerContent}>
              <AuthenticatedImage
                mediaId={viewerMedia.mediaId}
                fallbackUri={viewerMedia.fallbackUri}
                contentFit="contain"
                style={styles.viewerImage}
              />
              {viewerMedia.caption ? (
                <Text style={styles.viewerCaption}>{viewerMedia.caption}</Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  logoutPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  logoutPillPressed: {
    opacity: 0.72,
  },
  logoutPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  sectionsStack: {
    gap: spacing.xl,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatarPhoto: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  heroIdentity: {
    flex: 1,
    gap: 2,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  heroHandle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  heroEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  bio: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  bioPlaceholder: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    paddingTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
  postsAddBtn: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  photosSection: {
    gap: spacing.sm + 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoTile: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: radii.input,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoTilePressed: {
    opacity: 0.88,
  },
  photoTileImage: {
    width: '100%',
    height: '100%',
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
    gap: spacing.md,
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
    marginTop: spacing.xs,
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
    gap: spacing.md,
  },
  viewerImage: {
    width: '100%',
    height: 420,
    borderRadius: radii.card,
    backgroundColor: 'transparent',
  },
  viewerCaption: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
});
