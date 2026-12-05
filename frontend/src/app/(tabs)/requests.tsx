import React from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { FriendshipItem } from '@/api';
import {
  Button,
  HeaderDescription,
  ReceivedRequestCard,
  RequestsTabBar,
  SentRequestCard,
  UserIcon,
} from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { useRequests } from '@/hooks/useRequests';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';

export default function RequestsScreen() {
  const { user } = useAuth();
  const {
    activeTab,
    setActiveTab,
    received,
    sent,
    receivedCount,
    sentCount,
    isLoading,
    isRefreshing,
    error,
    actionError,
    processingIds,
    matchedFriend,
    refresh,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    dismissMatch,
  } = useRequests();

  const handleOpenProfile = (item: FriendshipItem) => {
    router.push({
      pathname: '/users/[id]',
      params: { id: item.peer._id },
    });
  };

  const handleOpenMatchChat = () => {
    if (!matchedFriend) return;
    const { peer, chatId } = matchedFriend;
    dismissMatch();

    if (!chatId) {
      router.push('/(tabs)/chats');
      return;
    }

    router.push({
      pathname: '/(tabs)/chats/userChatScreen',
      params: {
        chatId,
        mainUser: user
          ? JSON.stringify({
              _id: user._id,
              username: user.username,
              name: user.name,
              lastName: user.lastName,
              avatarColor: user.avatarColor,
              avatarMediaId: user.avatarMediaId,
            })
          : undefined,
        userInChat: JSON.stringify({
          _id: peer._id,
          username: peer.username,
          name: peer.name,
          lastName: peer.lastName,
          avatarColor: peer.avatarColor,
          avatarMediaId: peer.avatarMediaId,
        }),
        canSend: 'true',
      },
    });
  };

  const renderHeader = () => (
    <View style={styles.topSection}>
      <HeaderDescription
        title="Requests"
        description="Accept or decline friend requests"
      />

      <RequestsTabBar
        activeTab={activeTab}
        receivedCount={receivedCount}
        sentCount={sentCount}
        onChangeTab={setActiveTab}
      />

      {actionError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorBannerText}>{actionError}</Text>
        </View>
      ) : null}
    </View>
  );

  const renderLoadingOrError = () => {
    if (isLoading) {
      return (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.stateSubtitle}>Loading friend requests...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Could not load requests</Text>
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
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      {activeTab === 'received' ? (
        <FlatList
          data={isLoading || error ? [] : received}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <ReceivedRequestCard
              request={item}
              onAccept={acceptRequest}
              onReject={rejectRequest}
              onPressProfile={handleOpenProfile}
              isProcessing={Boolean(processingIds[item._id])}
            />
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            isLoading || error ? (
              renderLoadingOrError() ?? undefined
            ) : (
              <View style={styles.stateCard}>
                <Text style={styles.stateTitle}>All caught up</Text>
                <Text style={styles.stateSubtitle}>
                  You have no pending friend requests right now.
                </Text>
                <Button
                  label="Explore people"
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={() => router.replace('/(tabs)/exploreScreen')}
                  style={styles.stateButton}
                />
              </View>
            )
          }
          contentContainerStyle={styles.scrollContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      ) : (
        <FlatList
          data={isLoading || error ? [] : sent}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <SentRequestCard
              request={item}
              onCancel={cancelRequest}
              onPress={handleOpenProfile}
              isCancelling={Boolean(processingIds[item._id])}
            />
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            isLoading || error ? (
              renderLoadingOrError() ?? undefined
            ) : (
              <View style={styles.stateCard}>
                <Text style={styles.stateTitle}>No sent requests</Text>
                <Text style={styles.stateSubtitle}>
                  When you tap Add on someone in Explore, your pending requests
                  will show up here.
                </Text>
                <Button
                  label="Go to Explore"
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={() => router.replace('/(tabs)/exploreScreen')}
                  style={styles.stateButton}
                />
              </View>
            )
          }
          contentContainerStyle={styles.scrollContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      )}

      {/* Match celebration modal */}
      <Modal
        visible={Boolean(matchedFriend)}
        transparent
        animationType="fade"
        onRequestClose={dismissMatch}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {matchedFriend ? (
              <>
                <View style={styles.matchBadge}>
                  <Text style={styles.matchBadgeText}>IT&apos;S A MATCH</Text>
                </View>

                <UserIcon
                  firstName={matchedFriend.peer.name}
                  lastName={matchedFriend.peer.lastName}
                  color={matchedFriend.peer.avatarColor}
                  size={84}
                  style={styles.matchAvatar}
                />

                <Text style={styles.matchTitle}>
                  You and {matchedFriend.peer.name} are friends!
                </Text>
                <Text style={styles.matchSubtitle}>
                  Say hello and start a conversation whenever you&apos;re ready.
                </Text>

                <View style={styles.modalActions}>
                  <Button
                    label="Send a message"
                    variant="primary"
                    onPress={handleOpenMatchChat}
                  />
                  <Button
                    label="Keep browsing"
                    variant="ghost"
                    onPress={dismissMatch}
                  />
                </View>
              </>
            ) : null}
          </View>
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
  topSection: {
    gap: spacing.md,
    marginBottom: spacing.lg,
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
  separator: {
    height: spacing.md,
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
    alignItems: 'center',
  },
  matchBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.full,
    marginBottom: spacing.md,
  },
  matchBadgeText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  matchAvatar: {
    marginBottom: spacing.md,
  },
  matchTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  matchSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs + 2,
    marginBottom: spacing.xl,
  },
  modalActions: {
    width: '100%',
    gap: spacing.sm,
  },
});
