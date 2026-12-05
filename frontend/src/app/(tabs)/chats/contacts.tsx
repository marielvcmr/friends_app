import React, { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ChatSummary } from '@/api';
import { ContactsDirectory } from '@/components';
import { useChats } from '@/hooks/useChats';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

export default function ChatContactsScreen() {
  const { mainUser, chats, markAsRead } = useChats();
  const [query, setQuery] = useState('');

  // Show all current friends (chats where canSend is true)
  const friendContacts = useMemo(
    () => chats.filter((chat) => chat.canSend),
    [chats]
  );

  const handleSelectContact = (chat: ChatSummary) => {
    void markAsRead(chat._id, chat.lastMessage?._id);
    router.replace({
      pathname: '/(tabs)/chats/userChatScreen',
      params: {
        chatId: chat._id,
        mainUser: JSON.stringify(mainUser),
        userInChat: JSON.stringify(chat.peer),
        canSend: String(chat.canSend),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back to chats"
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backPressed,
          ]}
        >
          <Image
            source={ICONS.arrowLeft}
            style={styles.backIcon}
            resizeMode="contain"
          />
          <Text style={styles.backText}>Chats</Text>
        </Pressable>

        <Text style={styles.title}>Contacts</Text>

        <View style={styles.countWrap}>
          <Text style={styles.countText}>{friendContacts.length}</Text>
        </View>
      </View>

      <ContactsDirectory
        contacts={friendContacts}
        mainUser={mainUser}
        searchQuery={query}
        onChangeSearch={setQuery}
        onSelectContact={handleSelectContact}
        onPressMyCard={() => router.replace('/(tabs)/profile')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 72,
  },
  backPressed: {
    opacity: 0.65,
  },
  backIcon: {
    width: 18,
    height: 18,
    tintColor: colors.primary,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  countWrap: {
    minWidth: 72,
    alignItems: 'flex-end',
  },
  countText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
});
