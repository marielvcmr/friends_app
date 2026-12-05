import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/hooks/useAuth';
import { ChatsProvider } from '@/hooks/useChats';
import { SocketProvider } from '@/hooks/useSocket';
import { colors } from '@/styles/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SocketProvider>
          <ChatsProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="users/[id]" />
              <Stack.Screen name="edit-profile" />
            </Stack>
          </ChatsProvider>
        </SocketProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
