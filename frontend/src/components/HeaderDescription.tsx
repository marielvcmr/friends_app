// -c headerDescription
import React, { type ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

export interface HeaderDescriptionProps {
  title: string;
  description?: string;
  onBack?: () => void;
  backAccessibilityLabel?: string;
  rightAccessory?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function HeaderDescription({
  title,
  description,
  onBack,
  backAccessibilityLabel = 'Go back',
  rightAccessory,
  style,
}: HeaderDescriptionProps) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.warmTint} pointerEvents="none" />
      <View style={styles.contentRow}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={backAccessibilityLabel}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
          >
            <Image
              source={ICONS.arrowLeft}
              style={styles.backIcon}
              resizeMode="contain"
            />
          </Pressable>
        ) : null}

        <View style={styles.textColumn}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {description ? (
            <Text style={styles.description} numberOfLines={2}>
              {description}
            </Text>
          ) : null}
        </View>
        {rightAccessory ? (
          <View style={styles.rightSlot}>{rightAccessory}</View>
        ) : null}
      </View>
      <View style={styles.accentBar} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.primaryLight,
    position: 'relative',
  },
  warmTint: {
    position: 'absolute',
    right: -24,
    top: -24,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FDE8D8',
    opacity: 0.65,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg - 2,
    gap: spacing.md,
  },
  textColumn: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    opacity: 0.75,
  },
  backIcon: {
    width: 18,
    height: 18,
    tintColor: colors.textPrimary,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: colors.textPrimary,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rightSlot: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  accentBar: {
    height: 3,
    width: '100%',
    backgroundColor: colors.primary,
  },
});
