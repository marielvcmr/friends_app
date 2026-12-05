// -c button
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  size?: 'md' | 'sm';
  leftIcon?: ImageSourcePropType;
  iconSize?: number;
  iconTintColor?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  fullWidth = true,
  size = 'md',
  leftIcon,
  iconSize = 18,
  iconTintColor,
  style,
  textStyle,
  accessibilityLabel,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const getContainerStyle = (pressed: boolean): ViewStyle => {
    switch (variant) {
      case 'primary':
        if (isDisabled) {
          return {
            backgroundColor: colors.primaryLight,
            borderWidth: 0,
          };
        }
        return {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderWidth: 0,
        };
      case 'secondary':
        return {
          backgroundColor: pressed ? colors.primaryLight : colors.primarySoft,
          borderWidth: 0,
          opacity: isDisabled ? 0.6 : 1,
        };
      case 'outline':
        return {
          backgroundColor: pressed ? colors.background : colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: isDisabled ? 0.55 : 1,
        };
      case 'danger':
        return {
          backgroundColor: pressed ? '#F8D4D2' : colors.dangerSoft,
          borderWidth: 0,
          opacity: isDisabled ? 0.55 : 1,
        };
      case 'ghost':
        return {
          backgroundColor: pressed ? colors.primarySoft : 'transparent',
          borderWidth: 0,
          opacity: isDisabled ? 0.55 : 1,
        };
    }
  };

  const getLabelColor = (): string => {
    switch (variant) {
      case 'primary':
        return isDisabled ? colors.primary : colors.white;
      case 'secondary':
      case 'ghost':
        return colors.primary;
      case 'outline':
        return colors.textPrimary;
      case 'danger':
        return colors.danger;
    }
  };

  const labelColor = getLabelColor();
  const resolvedTint = iconTintColor ?? labelColor;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sizeSm : styles.sizeMd,
        fullWidth && styles.fullWidth,
        getContainerStyle(pressed),
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <View style={styles.content}>
          {leftIcon ? (
            <Image
              source={leftIcon}
              style={{
                width: iconSize,
                height: iconSize,
                tintColor: resolvedTint,
              }}
              resizeMode="contain"
            />
          ) : null}
          {label ? (
            <Text
              style={[
                styles.label,
                size === 'sm' && styles.labelSm,
                { color: labelColor },
                textStyle,
              ]}
            >
              {label}
            </Text>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  sizeMd: {
    minHeight: 54,
    paddingVertical: spacing.md,
  },
  sizeSm: {
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  labelSm: {
    fontSize: 14,
  },
});
