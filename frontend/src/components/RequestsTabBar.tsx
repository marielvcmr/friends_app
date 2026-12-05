// -c requestsTabBar
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { RequestsTab } from '@/hooks/useRequests';
import { colors, radii, spacing } from '@/styles/theme';

export interface RequestsTabBarProps {
  activeTab: RequestsTab;
  receivedCount: number;
  sentCount: number;
  onChangeTab: (tab: RequestsTab) => void;
  style?: StyleProp<ViewStyle>;
}

export function RequestsTabBar({
  activeTab,
  receivedCount,
  sentCount,
  onChangeTab,
  style,
}: RequestsTabBarProps) {
  const tabs: { key: RequestsTab; label: string; count: number }[] = [
    { key: 'received', label: 'Received', count: receivedCount },
    { key: 'sent', label: 'Sent', count: sentCount },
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
            accessibilityLabel={`${tab.label}, ${tab.count} requests`}
            style={({ pressed }) => [
              styles.tab,
              isActive && styles.tabActive,
              pressed && !isActive && styles.tabPressed,
            ]}
          >
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
            <Text style={[styles.dot, isActive && styles.dotActive]}>·</Text>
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
    minHeight: 44,
    borderRadius: radii.input - 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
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
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  labelActive: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dot: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  dotActive: {
    color: colors.primary,
  },
  count: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  countActive: {
    fontWeight: '700',
    color: colors.primary,
  },
});
