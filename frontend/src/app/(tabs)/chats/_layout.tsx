import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '@/styles/theme';

export default function ChatsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="contacts" />
      <Stack.Screen name="userChatScreen" />
    </Stack>
  );
}
