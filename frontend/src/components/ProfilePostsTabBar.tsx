// -c profilePostsTabBar
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';

export type ProfilePostsTab = 'timeline' | 'notes' | 'moments';

export interface ProfilePostsTabBarProps {
  activeTab: ProfilePostsTab;
  timelineCount: number;
  notesCount: number;
  momentsCount: number;
  onChangeTab: (tab: ProfilePostsTab) => void;
  style?: StyleProp<ViewStyle>;
}

export function ProfilePostsTabBar({
  activeTab,
  timelineCount,
  notesCount,
  momentsCount,
  onChangeTab,
  style,
}: ProfilePostsTabBarProps) {
  const tabs: { key: ProfilePostsTab; label: string; count: number }[] = [
    { key: 'timeline', label: 'Timeline', count: timelineCount },
    { key: 'notes', label: 'Notes', count: notesCount },
    { key: 'moments', label: 'Moments', count: momentsCount },
  ];

  return (
    <View style={[styles.container, style]} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            onPress={() => onChangeTab(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${tab.label}, ${tab.count} items`}
            style={({ pressed }) => [
              styles.tab,
              isActive && styles.tabActive,
              pressed && !isActive && styles.tabPressed,
            ]}
          >
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
            <Text style={[styles.count, isActive && styles.countActive]}>
              {tab.count}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#ECEAE4',
    borderRadius: radii.button,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.input - 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
  },
  tabActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabPressed: {
    opacity: 0.75,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  labelActive: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  count: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  countActive: {
    fontWeight: '700',
    color: colors.primary,
  },
});
