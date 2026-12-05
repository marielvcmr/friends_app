// -c messageInput
import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { Button } from './Button';

export interface MessageInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onPickImage?: () => void;
  disabled?: boolean;
  disabledMessage?: string;
  placeholder?: string;
  sending?: boolean;
  maxLength?: number;
  style?: StyleProp<ViewStyle>;
}

export function MessageInput({
  value,
  onChangeText,
  onSend,
  onPickImage,
  disabled = false,
  disabledMessage = 'This conversation is read-only. Reconnect as friends to send messages.',
  placeholder = 'Message...',
  sending = false,
  maxLength = 500,
  style,
}: MessageInputProps) {
  if (disabled) {
    return (
      <View style={[styles.readOnlyContainer, style]}>
        <Text style={styles.readOnlyText}>{disabledMessage}</Text>
      </View>
    );
  }

  const canSend = value.trim().length > 0 && !sending;

  return (
    <View style={[styles.bar, style]}>
      {onPickImage ? (
        <Button
          label=""
          variant="ghost"
          fullWidth={false}
          size="sm"
          leftIcon={ICONS.library}
          iconSize={22}
          iconTintColor={colors.textSecondary}
          onPress={onPickImage}
          accessibilityLabel="Attach image"
          style={styles.iconButton}
        />
      ) : null}

      <View style={styles.inputWrapper}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={maxLength}
          style={styles.input}
          returnKeyType="send"
          blurOnSubmit={false}
        />
      </View>

      <Button
        label=""
        variant="primary"
        fullWidth={false}
        size="sm"
        leftIcon={ICONS.send}
        iconSize={18}
        iconTintColor={canSend ? colors.white : colors.primary}
        disabled={!canSend}
        loading={sending}
        onPress={onSend}
        accessibilityLabel="Send message"
        style={styles.sendButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  iconButton: {
    width: 44,
    height: 44,
    minHeight: 44,
    borderRadius: radii.full,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  inputWrapper: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    maxHeight: 112,
    justifyContent: 'center',
  },
  input: {
    fontSize: 15,
    lineHeight: 20,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  sendButton: {
    width: 44,
    height: 44,
    minHeight: 44,
    borderRadius: radii.full,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  readOnlyContainer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  readOnlyText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
});
