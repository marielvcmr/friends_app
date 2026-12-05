// -c loginInput
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type TextInputProps,
} from 'react-native';
import { colors, radii, spacing, typography } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

export interface LoginInputProps
  extends Omit<TextInputProps, 'secureTextEntry'> {
  leftIcon: ImageSourcePropType;
  isPassword?: boolean;
  error?: string;
}

export function LoginInput({
  leftIcon,
  isPassword = false,
  error,
  style,
  onFocus,
  onBlur,
  ...textInputProps
}: LoginInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const borderColor = error
    ? colors.danger
    : isFocused
      ? colors.borderFocus
      : colors.border;

  const iconTint = error
    ? colors.danger
    : isFocused
      ? colors.primary
      : colors.textSecondary;

  return (
    <View style={styles.wrapper}>
      <View style={[styles.inputBox, { borderColor }]}>
        <Image
          source={leftIcon}
          style={[styles.leftIcon, { tintColor: iconTint }]}
          resizeMode="contain"
        />

        <TextInput
          {...textInputProps}
          secureTextEntry={isPassword && hidden}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, style]}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Image
              source={hidden ? ICONS.eye : ICONS.eyeOff}
              style={styles.eyeIcon}
              resizeMode="contain"
            />
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.input,
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  leftIcon: {
    width: 20,
    height: 20,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  eyeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeIcon: {
    width: 20,
    height: 20,
    tintColor: colors.textSecondary,
  },
  errorText: {
    ...typography.error,
    marginTop: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
});
