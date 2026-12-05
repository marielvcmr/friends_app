// -c sentRequestCard
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { FriendshipItem } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { formatRelativeTime } from '@/utils/dates';
import { Button } from './Button';
import { UserIcon } from './UserIcon';

export interface SentRequestCardProps {
  request: FriendshipItem;
  onCancel: (request: FriendshipItem) => void;
  onPress?: (request: FriendshipItem) => void;
  isCancelling?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SentRequestCard({
  request,
  onCancel,
  onPress,
  isCancelling = false,
  style,
}: SentRequestCardProps) {
  const { peer } = request;
  const relativeTime = formatRelativeTime(request.updatedAt);

  return (
    <Pressable
      onPress={() => onPress?.(request)}
      accessibilityRole="button"
      accessibilityLabel={`Sent request to ${peer.name} ${peer.lastName}`}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
        style,
      ]}
    >
      <UserIcon
        firstName={peer.name}
        lastName={peer.lastName}
        color={peer.avatarColor}
        mediaId={peer.avatarMediaId}
        size={48}
      />

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {peer.name} {peer.lastName}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {relativeTime ? `Sent ${relativeTime}` : `@${peer.username}`}
        </Text>
      </View>

      <Button
        label="Cancel"
        variant="outline"
        size="sm"
        fullWidth={false}
        loading={isCancelling}
        onPress={() => onCancel(request)}
        accessibilityLabel={`Cancel friend request to ${peer.name}`}
        style={styles.cancelButton}
        textStyle={styles.cancelButtonText}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.md + 2,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardPressed: {
    borderColor: colors.primaryLight,
    opacity: 0.96,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  meta: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  cancelButton: {
    borderRadius: radii.input,
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs + 2,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
