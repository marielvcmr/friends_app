// -c signUpInput1
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, radii, spacing, typography } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

export interface SignUpInput1Props
  extends Omit<TextInputProps, 'secureTextEntry'> {
  label: string;
  prefix?: string;
  isPassword?: boolean;
  helperText?: string;
  error?: string;
}

export function SignUpInput1({
  label,
  prefix,
  isPassword = false,
  helperText,
  error,
  style,
  onFocus,
  onBlur,
  ...textInputProps
}: SignUpInput1Props) {
  const [isFocused, setIsFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const borderColor = error
    ? colors.danger
    : isFocused
      ? colors.borderFocus
      : colors.border;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      <View style={[styles.inputBox, { borderColor }]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}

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

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.input,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  prefix: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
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
  helperText: {
    ...typography.helper,
    marginTop: spacing.xs + 2,
  },
  errorText: {
    ...typography.error,
    marginTop: spacing.xs + 2,
  },
});
