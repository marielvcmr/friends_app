import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import type { FriendshipItem } from '@/api';
import {
  Button,
  FriendsUserCard,
  HeaderDescription,
  SearchBar,
  UserIcon,
} from '@/components';
import { useFriends } from '@/hooks/useFriends';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';

export default function FriendsScreen() {
  const {
    mainUser,
    filteredFriends,
    totalCount,
    searchQuery,
    setSearchQuery,
    isLoading,
    isRefreshing,
    error,
    actionError,
    removingIds,
    refresh,
    removeFriend,
    resolveChatForPeer,
  } = useFriends();

  const [menuFriend, setMenuFriend] = useState<FriendshipItem | null>(null);
  const [confirmRemoveFriend, setConfirmRemoveFriend] =
    useState<FriendshipItem | null>(null);

  const handleOpenProfile = (friendship: FriendshipItem) => {
    setMenuFriend(null);
    router.push({
      pathname: '/users/[id]',
      params: { id: friendship.peer._id },
    });
  };

  const handleOpenChat = async (friendship: FriendshipItem) => {
    setMenuFriend(null);
    const resolved = await resolveChatForPeer(friendship.peer._id);
    if (!resolved) {
      Alert.alert(
        'Chat unavailable',
        `Could not open conversation with ${friendship.peer.name} right now.`
      );
      return;
    }

    router.push({
      pathname: '/(tabs)/chats/userChatScreen',
      params: {
        chatId: resolved.chatId,
        mainUser: JSON.stringify(mainUser),
        userInChat: JSON.stringify({
          _id: friendship.peer._id,
          username: friendship.peer.username,
          name: friendship.peer.name,
          lastName: friendship.peer.lastName,
          avatarColor: friendship.peer.avatarColor,
          avatarMediaId: friendship.peer.avatarMediaId,
        }),
        canSend: String(resolved.canSend),
      },
    });
  };

  const handleRequestRemove = (friendship: FriendshipItem) => {
    setMenuFriend(null);
    setConfirmRemoveFriend(friendship);
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemoveFriend) return;
    const target = confirmRemoveFriend;
    setConfirmRemoveFriend(null);
    await removeFriend(target);
  };

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.headerSection}>
          <HeaderDescription
            title="Friends"
            description="People you have connected with"
            rightAccessory={
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{totalCount}</Text>
              </View>
            }
          />

          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search friends by name or username"
          />

          {actionError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{actionError}</Text>
            </View>
          ) : null}
        </View>

        {isLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateSubtitle}>Loading your friends...</Text>
          </View>
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Could not load friends</Text>
            <Text style={styles.stateSubtitle}>{error}</Text>
            <Button
              label="Try again"
              variant="primary"
              size="sm"
              fullWidth={false}
              onPress={refresh}
              style={styles.stateButton}
            />
          </View>
        ) : filteredFriends.length > 0 ? (
          <View style={styles.listCard}>
            {filteredFriends.map((friendship, index) => (
              <FriendsUserCard
                key={friendship._id}
                friendship={friendship}
                onPressProfile={handleOpenProfile}
                onPressChat={handleOpenChat}
                onPressOptions={setMenuFriend}
                isRemoving={Boolean(removingIds[friendship._id])}
                showDivider={index < filteredFriends.length - 1}
              />
            ))}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>
              {hasSearch ? 'No friends match your search' : 'No friends yet'}
            </Text>
            <Text style={styles.stateSubtitle}>
              {hasSearch
                ? 'Try a different name or username.'
                : 'Explore people with shared interests or check your incoming requests.'}
            </Text>
            <Button
              label={hasSearch ? 'Clear search' : 'Explore people'}
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={
                hasSearch
                  ? () => setSearchQuery('')
                  : () => router.replace('/(tabs)/exploreScreen')
              }
              style={styles.stateButton}
            />
          </View>
        )}
      </ScrollView>

      {/* Friend Options Modal */}
      <Modal
        visible={Boolean(menuFriend)}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuFriend(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuFriend(null)}
            accessibilityLabel="Close options"
          />
          {menuFriend ? (
            <View style={styles.modalCard}>
              <View style={styles.menuHeader}>
                <UserIcon
                  firstName={menuFriend.peer.name}
                  lastName={menuFriend.peer.lastName}
                  color={menuFriend.peer.avatarColor}
                  size={44}
                />
                <View style={styles.menuIdentity}>
                  <Text style={styles.menuName} numberOfLines={1}>
                    {menuFriend.peer.name} {menuFriend.peer.lastName}
                  </Text>
                  <Text style={styles.menuHandle} numberOfLines={1}>
                    @{menuFriend.peer.username}
                  </Text>
                </View>
              </View>

              <View style={styles.menuActions}>
                <Button
                  label="View profile"
                  variant="secondary"
                  size="md"
                  onPress={() => handleOpenProfile(menuFriend)}
                />
                <Button
                  label="Send message"
                  variant="primary"
                  size="md"
                  onPress={() => handleOpenChat(menuFriend)}
                />
                <Button
                  label="Remove friend"
                  variant="danger"
                  size="md"
                  onPress={() => handleRequestRemove(menuFriend)}
                />
                <Button
                  label="Cancel"
                  variant="ghost"
                  size="sm"
                  onPress={() => setMenuFriend(null)}
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Remove Friend Confirmation Modal */}
      <Modal
        visible={Boolean(confirmRemoveFriend)}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmRemoveFriend(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setConfirmRemoveFriend(null)}
            accessibilityLabel="Cancel remove friend"
          />
          {confirmRemoveFriend ? (
            <View style={styles.modalCard}>
              <Text style={styles.confirmTitle}>
                Remove {confirmRemoveFriend.peer.name}?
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
                  onPress={() => setConfirmRemoveFriend(null)}
                  style={styles.confirmBtn}
                />
                <Button
                  label="Remove"
                  variant="danger"
                  size="md"
                  onPress={handleConfirmRemove}
                  style={styles.confirmBtn}
                />
              </View>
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
  headerSection: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  countPill: {
    minWidth: 34,
    height: 30,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: colors.primaryLight,
    paddingHorizontal: spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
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
    marginTop: spacing.sm,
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
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.card + 6,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuIdentity: {
    flex: 1,
    gap: 2,
  },
  menuName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  menuHandle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  menuActions: {
    gap: spacing.sm,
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
});
