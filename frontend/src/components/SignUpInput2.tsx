// -c signUpInput2
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, radii, spacing, typography } from '@/styles/theme';

export interface SignUpInput2Props extends TextInputProps {
  label: string;
  helperText?: string;
  error?: string;
  showCounter?: boolean;
}

export function SignUpInput2({
  label,
  helperText,
  error,
  showCounter = false,
  multiline = false,
  maxLength,
  value = '',
  style,
  onFocus,
  onBlur,
  ...textInputProps
}: SignUpInput2Props) {
  const [isFocused, setIsFocused] = useState(false);

  const borderColor = error
    ? colors.danger
    : isFocused
      ? colors.borderFocus
      : colors.border;

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {showCounter && typeof maxLength === 'number' ? (
          <Text style={styles.counter}>
            {value.length}/{maxLength}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.inputBox,
          multiline && styles.inputBoxMultiline,
          { borderColor },
        ]}
      >
        <TextInput
          {...textInputProps}
          value={value}
          multiline={multiline}
          maxLength={maxLength}
          textAlignVertical={multiline ? 'top' : 'center'}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, multiline && styles.inputMultiline, style]}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
        />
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.label,
  },
  counter: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  inputBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.input,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  inputBoxMultiline: {
    minHeight: 112,
    justifyContent: 'flex-start',
    paddingVertical: spacing.md,
  },
  input: {
    fontSize: 15,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  inputMultiline: {
    minHeight: 88,
    paddingVertical: 0,
    lineHeight: 21,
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
