import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabIcon } from '@/components';
import { useSocket } from '@/hooks/useSocket';
import { colors, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

const TAB_BAR_BASE_HEIGHT = 56;
const TAB_ICON_SIZE = 22;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { pendingRequestsCount, unreadChatsCount } = useSocket();
  const bottomPadding = Math.max(insets.bottom, spacing.sm);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: TAB_BAR_BASE_HEIGHT + bottomPadding,
          paddingTop: spacing.xs + 2,
          paddingBottom: bottomPadding,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="exploreScreen"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => (
            <TabIcon source={ICONS.compass} color={color} size={TAB_ICON_SIZE} />
          ),
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Requests',
          tabBarIcon: ({ color }) => (
            <TabIcon
              source={ICONS.userPlus}
              color={color}
              size={TAB_ICON_SIZE}
              badgeCount={pendingRequestsCount}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarIcon: ({ color }) => (
            <TabIcon
              source={ICONS.chat}
              color={color}
              size={TAB_ICON_SIZE}
              badgeCount={unreadChatsCount}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: 'Friends',
          tabBarIcon: ({ color }) => (
            <TabIcon source={ICONS.users} color={color} size={TAB_ICON_SIZE} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <TabIcon source={ICONS.user} color={color} size={TAB_ICON_SIZE} />
          ),
        }}
      />
    </Tabs>
  );
}
