// -c interestCard
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';

export type InterestCardVariant = 'default' | 'common';
export type InterestCardSize = 'md' | 'sm';

export interface InterestCardProps {
  label: string;
  selected?: boolean;
  variant?: InterestCardVariant;
  size?: InterestCardSize;
  interactive?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

export function InterestCard({
  label,
  selected = false,
  variant = 'default',
  size = 'md',
  interactive = true,
  disabled = false,
  onPress,
}: InterestCardProps) {
  const isCommon = !selected && variant === 'common';

  const chipStyle = [
    styles.chip,
    size === 'sm' ? styles.chipSm : styles.chipMd,
    selected
      ? styles.chipSelected
      : isCommon
        ? styles.chipCommon
        : styles.chipUnselected,
  ];

  const textStyle = [
    styles.label,
    size === 'sm' && styles.labelSm,
    selected
      ? styles.labelSelected
      : isCommon
        ? styles.labelCommon
        : styles.labelUnselected,
  ];

  if (!interactive || !onPress) {
    return (
      <View style={chipStyle}>
        <Text style={textStyle} numberOfLines={1}>
          {label}
        </Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        ...chipStyle,
        pressed && !disabled && styles.chipPressed,
        disabled && !selected && styles.chipDisabled,
      ]}
    >
      <Text style={textStyle} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipMd: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    minHeight: 42,
  },
  chipSm: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    minHeight: 32,
  },
  chipUnselected: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  chipCommon: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryLight,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: 0.85,
  },
  chipDisabled: {
    opacity: 0.45,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  labelSm: {
    fontSize: 12,
  },
  labelUnselected: {
    color: colors.textPrimary,
  },
  labelCommon: {
    color: colors.primary,
  },
  labelSelected: {
    color: colors.white,
  },
});
