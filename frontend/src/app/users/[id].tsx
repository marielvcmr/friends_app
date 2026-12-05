import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RelationshipStatus, WallPost } from '@/api';
import {
  AuthenticatedImage,
  Button,
  HeaderDescription,
  InterestCard,
  ProfilePostsSection,
  UserIcon,
} from '@/components';
import { useMediaSource } from '@/hooks/useMediaSource';
import { useUserProfile } from '@/hooks/useUserProfile';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { getInterestLabel } from '@/utils/interests';

interface ViewerMedia {
  mediaId?: string | null;
  fallbackUri?: string | null;
  caption?: string | null;
}

const RELATIONSHIP_BADGE: Record<
  RelationshipStatus,
  { label: string; tone: 'primary' | 'success' | 'neutral' } | null
> = {
  accepted: { label: 'Friends', tone: 'success' },
  pending_sent: { label: 'Pending', tone: 'primary' },
  pending_received: { label: 'Requested', tone: 'primary' },
  self: { label: 'You', tone: 'neutral' },
  none: null,
};

export default function UserProfileScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const userId = (Array.isArray(params.id) ? params.id[0] : params.id) ?? '';

  const {
    mainUser,
    profile,
    posts,
    canViewPrivateContent,
    isLoading,
    isRefreshing,
    isLoadingPosts,
    isMutating,
    error,
    postsError,
    actionError,
    refresh,
    retryPosts,
    addFriend,
    cancelRequest,
    acceptRequest,
    rejectRequest,
    removeFriend,
    resolveChatForProfile,
  } = useUserProfile(userId);

  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [viewerMedia, setViewerMedia] = useState<ViewerMedia | null>(null);

  const { source: avatarSource } = useMediaSource(profile?.avatarMediaId);

  const handleOpenChat = async () => {
    if (!profile) return;
    const resolved = await resolveChatForProfile();
    if (!resolved) {
      Alert.alert(
        'Chat unavailable',
        `Could not open conversation with ${profile.name} right now.`
      );
      return;
    }

    router.push({
      pathname: '/(tabs)/chats/userChatScreen',
      params: {
        chatId: resolved.chatId,
        mainUser: JSON.stringify(mainUser),
        userInChat: JSON.stringify({
          _id: profile._id,
          username: profile.username,
          name: profile.name,
          lastName: profile.lastName,
          avatarColor: profile.avatarColor,
          avatarMediaId: profile.avatarMediaId,
        }),
        canSend: String(resolved.canSend),
      },
    });
  };

  const handleConfirmRemove = async () => {
    setShowRemoveConfirm(false);
    await removeFriend();
  };

  const handlePressPostImage = (post: WallPost) => {
    setViewerMedia({
      mediaId: post.mediaId,
      fallbackUri: post.imageUri,
      caption: post.text,
    });
  };

  const badgeInfo = profile
    ? RELATIONSHIP_BADGE[profile.relationshipStatus]
    : null;

  const commonSet = new Set(profile?.commonInterests ?? []);
  const orderedInterests = profile
    ? [
        ...profile.interests.filter((id) => commonSet.has(id)),
        ...profile.interests.filter((id) => !commonSet.has(id)),
      ]
    : [];
  const commonCount = profile?.commonInterests.length ?? 0;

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
          title={profile ? `${profile.name} ${profile.lastName}` : 'Profile'}
          description={
            profile
              ? `@${profile.username} · ${profile.age} years old`
              : 'User profile'
          }
          onBack={() => router.back()}
          backAccessibilityLabel="Back"
          rightAccessory={
            badgeInfo ? (
              <View
                style={[
                  styles.statusPill,
                  badgeInfo.tone === 'success'
                    ? styles.statusPillSuccess
                    : badgeInfo.tone === 'primary'
                      ? styles.statusPillPrimary
                      : styles.statusPillNeutral,
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    badgeInfo.tone === 'success'
                      ? styles.statusPillTextSuccess
                      : badgeInfo.tone === 'primary'
                        ? styles.statusPillTextPrimary
                        : styles.statusPillTextNeutral,
                  ]}
                >
                  {badgeInfo.label}
                </Text>
              </View>
            ) : undefined
          }
          style={styles.header}
        />

        {actionError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorBannerText}>{actionError}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateSubtitle}>Loading profile...</Text>
          </View>
        ) : error || !profile ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Could not load profile</Text>
            <Text style={styles.stateSubtitle}>
              {error ?? 'This user may no longer be available.'}
            </Text>
            <Button
              label="Try again"
              variant="primary"
              size="sm"
              fullWidth={false}
              onPress={refresh}
              style={styles.stateButton}
            />
          </View>
        ) : (
          <View style={styles.sectionsStack}>
            {/* Profile Hero Card */}
            <View style={styles.profileCard}>
              <View style={styles.heroRow}>
                {profile.avatarMediaId && avatarSource ? (
                  <Pressable
                    onPress={() =>
                      setViewerMedia({
                        mediaId: profile.avatarMediaId,
                        caption: `${profile.name} ${profile.lastName}`,
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`View ${profile.name}'s avatar`}
                  >
                    <AuthenticatedImage
                      mediaId={profile.avatarMediaId}
                      style={styles.avatarPhoto}
                      accessibilityLabel={`${profile.name}'s avatar`}
                    />
                  </Pressable>
                ) : (
                  <UserIcon
                    firstName={profile.name}
                    lastName={profile.lastName}
                    color={profile.avatarColor}
                    size={76}
                  />
                )}

                <View style={styles.heroIdentity}>
                  <Text style={styles.heroName} numberOfLines={2}>
                    {profile.name} {profile.lastName}, {profile.age}
                  </Text>
                  <Text style={styles.heroHandle} numberOfLines={1}>
                    @{profile.username}
                  </Text>
                  {profile.relationshipStatus !== 'self' ? (
                    <Text
                      style={[
                        styles.commonSummary,
                        commonCount > 0 && styles.commonSummaryActive,
                      ]}
                    >
                      {commonCount === 0
                        ? 'Discover new interests together'
                        : commonCount === 1
                          ? '1 interest in common'
                          : `${commonCount} interests in common`}
                    </Text>
                  ) : null}
                </View>
              </View>

              {profile.bio ? (
                <Text style={styles.bio}>{profile.bio}</Text>
              ) : null}

              {orderedInterests.length > 0 ? (
                <View style={styles.interestsRow}>
                  {orderedInterests.map((interestId) => (
                    <InterestCard
                      key={interestId}
                      label={getInterestLabel(interestId)}
                      size="sm"
                      interactive={false}
                      variant={commonSet.has(interestId) ? 'common' : 'default'}
                    />
                  ))}
                </View>
              ) : null}

              {/* Relationship Action Controls */}
              {profile.relationshipStatus !== 'self' ? (
                <View style={styles.actionsBar}>
                  {profile.relationshipStatus === 'none' ? (
                    <Button
                      label="Add friend"
                      variant="primary"
                      size="md"
                      leftIcon={ICONS.userPlus}
                      loading={isMutating}
                      onPress={addFriend}
                    />
                  ) : profile.relationshipStatus === 'pending_sent' ? (
                    <View style={styles.dualActionRow}>
                      <Button
                        label="Pending"
                        variant="secondary"
                        size="md"
                        leftIcon={ICONS.check}
                        disabled
                        onPress={() => undefined}
                        style={styles.flexBtn}
                      />
                      <Button
                        label="Cancel request"
                        variant="outline"
                        size="md"
                        loading={isMutating}
                        onPress={cancelRequest}
                        style={styles.flexBtn}
                      />
                    </View>
                  ) : profile.relationshipStatus === 'pending_received' ? (
                    <View style={styles.dualActionRow}>
                      <Button
                        label="Decline"
                        variant="outline"
                        size="md"
                        leftIcon={ICONS.close}
                        iconTintColor={colors.danger}
                        disabled={isMutating}
                        onPress={rejectRequest}
                        style={styles.flexBtn}
                        textStyle={styles.dangerOutlineText}
                      />
                      <Button
                        label="Accept"
                        variant="primary"
                        size="md"
                        leftIcon={ICONS.check}
                        loading={isMutating}
                        onPress={acceptRequest}
                        style={styles.flexBtn}
                      />
                    </View>
                  ) : profile.relationshipStatus === 'accepted' ? (
                    <View style={styles.dualActionRow}>
                      <Button
                        label="Chat"
                        variant="primary"
                        size="md"
                        leftIcon={ICONS.chat}
                        disabled={isMutating}
                        onPress={handleOpenChat}
                        style={styles.flexBtn}
                      />
                      <Button
                        label="Remove friend"
                        variant="outline"
                        size="md"
                        loading={isMutating}
                        onPress={() => setShowRemoveConfirm(true)}
                        style={styles.flexBtn}
                        textStyle={styles.dangerOutlineText}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* Additional Photos Gallery (Friends & Owner only) */}
            {canViewPrivateContent &&
            profile.photoIds &&
            profile.photoIds.length > 0 ? (
              <View style={styles.photosSection}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeading}>Photos</Text>
                  <Text style={styles.sectionMeta}>
                    {profile.photoIds.length}/6
                  </Text>
                </View>
                <View style={styles.photoGrid}>
                  {profile.photoIds.map((photoId) => (
                    <Pressable
                      key={photoId}
                      onPress={() => setViewerMedia({ mediaId: photoId })}
                      accessibilityRole="button"
                      accessibilityLabel={`Open photo from ${profile.name}`}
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

            {/* Unified Posts Section: ProfilePostsTabBar + Timeline / Notes / Moments */}
            <ProfilePostsSection
              posts={posts}
              author={profile}
              canViewPosts={canViewPrivateContent}
              isLoading={isLoadingPosts}
              error={postsError}
              onRetry={retryPosts}
              onPressImage={handlePressPostImage}
            />
          </View>
        )}
      </ScrollView>

      {/* Remove Friend Confirmation Modal */}
      <Modal
        visible={showRemoveConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRemoveConfirm(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowRemoveConfirm(false)}
            accessibilityLabel="Cancel remove friend"
          />
          {profile ? (
            <View style={styles.confirmCard}>
              <Text style={styles.confirmTitle}>
                Remove {profile.name} as a friend?
              </Text>
              <Text style={styles.confirmSubtitle}>
                Their additional photos and wall posts will become private. Your
                existing chat history stays available in read-only mode.
              </Text>
              <View style={styles.confirmActions}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  size="md"
                  onPress={() => setShowRemoveConfirm(false)}
                  style={styles.flexBtn}
                />
                <Button
                  label="Remove"
                  variant="danger"
                  size="md"
                  onPress={handleConfirmRemove}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          ) : null}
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
  statusPill: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  statusPillSuccess: {
    backgroundColor: '#E4F4F0',
    borderColor: '#B8E5D9',
  },
  statusPillPrimary: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderColor: colors.primaryLight,
  },
  statusPillNeutral: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderColor: colors.border,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusPillTextSuccess: {
    color: colors.success,
  },
  statusPillTextPrimary: {
    color: colors.primary,
  },
  statusPillTextNeutral: {
    color: colors.textSecondary,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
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
    gap: 3,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  heroHandle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  commonSummary: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  commonSummaryActive: {
    color: colors.primary,
  },
  bio: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionsBar: {
    paddingTop: spacing.xs,
  },
  dualActionRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  flexBtn: {
    flex: 1,
  },
  dangerOutlineText: {
    color: colors.danger,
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
  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  stateCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  stateTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stateButton: {
    marginTop: spacing.sm,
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
