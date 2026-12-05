import React from 'react';
import { Stack } from 'expo-router';
import { ChatsProvider } from '@/hooks/useChats';
import { colors } from '@/styles/theme';

export default function ChatsLayout() {
  return (
    <ChatsProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="userChatScreen" />
      </Stack>
    </ChatsProvider>
  );
}
