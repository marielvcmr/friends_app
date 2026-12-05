import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ChatSummary } from '@/api';
import {
  Button,
  HeaderDescription,
  SearchBar,
  UserChatCard,
} from '@/components';
import { useChats } from '@/hooks/useChats';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';

export default function ChatsScreen() {
  const {
    mainUser,
    activeChats,
    filteredChats,
    friendsCount,
    searchQuery,
    setSearchQuery,
    isLoadingChats,
    isRefreshingChats,
    chatsError,
    refreshChats,
    markAsRead,
  } = useChats();

  useFocusEffect(
    useCallback(() => {
      void refreshChats(true);
    }, [refreshChats])
  );

  const handleOpenChat = (chat: ChatSummary) => {
    void markAsRead(chat._id, chat.lastMessage?._id);
    router.push({
      pathname: '/(tabs)/chats/userChatScreen',
      params: {
        chatId: chat._id,
        mainUser: JSON.stringify(mainUser),
        userInChat: JSON.stringify(chat.peer),
        canSend: String(chat.canSend),
      },
    });
  };

  const hasSearch = searchQuery.trim().length > 0;
  const displayedChats = hasSearch ? filteredChats : activeChats;

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshingChats}
            onRefresh={() => refreshChats(false)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.headerSection}>
          <HeaderDescription
            title="Chats"
            description="Your conversations"
            rightAccessory={
              <Pressable
                onPress={() => router.push('/(tabs)/chats/contacts')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="See all contacts"
                style={({ pressed }) => [
                  styles.seeAllPill,
                  pressed && styles.seeAllPillPressed,
                ]}
              >
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            }
          />

          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search chats or friends"
          />
        </View>

        {isLoadingChats ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.emptySubtitle}>Loading conversations...</Text>
          </View>
        ) : chatsError ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Could not load chats</Text>
            <Text style={styles.emptySubtitle}>{chatsError}</Text>
            <Button
              label="Try again"
              variant="primary"
              size="sm"
              fullWidth={false}
              onPress={() => refreshChats(false)}
              style={styles.emptyButton}
            />
          </View>
        ) : displayedChats.length > 0 ? (
          <View style={styles.list}>
            {displayedChats.map((chat, i) => (
              <UserChatCard
                key={chat._id}
                chat={chat}
                mainUserId={mainUser._id}
                onPress={handleOpenChat}
                showDivider={i < displayedChats.length - 1}
              />
            ))}
          </View>
        ) : hasSearch ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No chats or friends found</Text>
            <Text style={styles.emptySubtitle}>
              Try a different name, username, or message keyword.
            </Text>
            <Button
              label="Clear search"
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={() => setSearchQuery('')}
              style={styles.emptyButton}
            />
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptySubtitle}>
              {friendsCount > 0
                ? 'Search for a friend above to start a new conversation.'
                : 'Accept a friend request or add someone from Explore to start chatting.'}
            </Text>
            {friendsCount > 0 ? (
              <Button
                label="See all contacts"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() => router.push('/(tabs)/chats/contacts')}
                style={styles.emptyButton}
              />
            ) : (
              <Button
                label="Explore people"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() => router.replace('/(tabs)/exploreScreen')}
                style={styles.emptyButton}
              />
            )}
          </View>
        )}
      </ScrollView>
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
  seeAllPill: {
    height: 32,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAllPillPressed: {
    opacity: 0.72,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  list: {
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
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: spacing.sm,
  },
});
