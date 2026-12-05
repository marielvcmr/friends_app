import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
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
    filteredChats,
    searchQuery,
    setSearchQuery,
    markAsRead,
  } = useChats();

  const handleOpenChat = (chat: ChatSummary) => {
    markAsRead(chat._id);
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

  const chatCards: React.ReactNode[] = [];
  for (let i = 0; i < filteredChats.length; i += 1) {
    const chat = filteredChats[i];
    chatCards.push(
      <UserChatCard
        key={chat._id}
        chat={chat}
        mainUserId={mainUser._id}
        onPress={handleOpenChat}
        showDivider={i < filteredChats.length - 1}
      />
    );
  }

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerSection}>
          <HeaderDescription
            title="Chats"
            description="Conversations with your friends"
          />

          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search chats"
          />
        </View>

        {chatCards.length > 0 ? (
          <View style={styles.list}>{chatCards}</View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {hasSearch ? 'No chats found' : 'No conversations yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {hasSearch
                ? 'Try a different name, username, or message keyword.'
                : 'Accept a friend request or add someone from Explore to start chatting.'}
            </Text>
            {hasSearch ? (
              <Button
                label="Clear search"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() => setSearchQuery('')}
                style={styles.emptyButton}
              />
            ) : null}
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
  list: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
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
