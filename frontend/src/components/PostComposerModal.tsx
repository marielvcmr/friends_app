// -c postComposerModal
import React, { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { Button } from './Button';

export const MAX_POST_LENGTH = 500;

export interface PostComposerModalProps {
  visible: boolean;
  mode?: 'create' | 'edit';
  initialText?: string;
  isSubmitting?: boolean;
  error?: string | null;
  onSubmit: (text: string) => void;
  onClose: () => void;
}

export function PostComposerModal({
  visible,
  mode = 'create',
  initialText = '',
  isSubmitting = false,
  error = null,
  onSubmit,
  onClose,
}: PostComposerModalProps) {
  const [text, setText] = useState(initialText);

  useEffect(() => {
    if (visible) {
      setText(initialText);
    }
  }, [visible, initialText]);

  const trimmed = text.trim();
  const canSubmit = trimmed.length > 0 && trimmed.length <= MAX_POST_LENGTH;
  const isEdit = mode === 'edit';

  const handleSubmit = () => {
    if (!canSubmit || isSubmitting) return;
    onSubmit(trimmed);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
          accessibilityLabel="Close post composer"
        />

        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <Text style={styles.title}>
                {isEdit ? 'Edit post' : 'New post'}
              </Text>
              <Text style={styles.subtitle}>
                {isEdit
                  ? 'Update your wall note'
                  : 'Share a note with your friends'}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (!isSubmitting) onClose();
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.closeButton}
            >
              <Image
                source={ICONS.close}
                style={styles.closeIcon}
                resizeMode="contain"
              />
            </Pressable>
          </View>

          <View style={styles.inputBox}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="What's on your mind?"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={MAX_POST_LENGTH}
              textAlignVertical="top"
              autoFocus
              editable={!isSubmitting}
              style={styles.input}
            />
            <Text
              style={[
                styles.counter,
                text.length >= MAX_POST_LENGTH && styles.counterMax,
              ]}
            >
              {text.length}/{MAX_POST_LENGTH}
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.footer}>
            <Button
              label="Cancel"
              variant="secondary"
              size="sm"
              fullWidth={false}
              disabled={isSubmitting}
              onPress={onClose}
              style={styles.footerButton}
            />
            <Button
              label={isEdit ? 'Save' : 'Post'}
              variant="primary"
              size="sm"
              fullWidth={false}
              disabled={!canSubmit}
              loading={isSubmitting}
              onPress={handleSubmit}
              style={styles.footerButton}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 25, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radii.card + 6,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    width: 12,
    height: 12,
    tintColor: colors.textSecondary,
  },
  inputBox: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: spacing.xs,
  },
  input: {
    minHeight: 120,
    maxHeight: 200,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  counter: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'right',
  },
  counterMax: {
    color: colors.danger,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  footerButton: {
    minWidth: 96,
  },
});
