// -c friendsUserCard
import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { FriendshipItem } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { UserIcon } from './UserIcon';

export interface FriendsUserCardProps {
  friendship: FriendshipItem;
  onPressProfile: (friendship: FriendshipItem) => void;
  onPressChat: (friendship: FriendshipItem) => void;
  onPressOptions: (friendship: FriendshipItem) => void;
  isRemoving?: boolean;
  showDivider?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function FriendsUserCard({
  friendship,
  onPressProfile,
  onPressChat,
  onPressOptions,
  isRemoving = false,
  showDivider = true,
  style,
}: FriendsUserCardProps) {
  const { peer, commonInterests } = friendship;
  const commonCount = commonInterests.length;

  const secondaryLine =
    commonCount > 0
      ? `@${peer.username} · ${commonCount} ${
          commonCount === 1 ? 'interest' : 'interests'
        } in common`
      : `@${peer.username}`;

  return (
    <Pressable
      onPress={() => onPressProfile(friendship)}
      disabled={isRemoving}
      accessibilityRole="button"
      accessibilityLabel={`Open ${peer.name} ${peer.lastName}'s profile`}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.rowPressed,
        isRemoving && styles.rowDisabled,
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

      <View style={[styles.content, showDivider && styles.contentDivider]}>
        <View style={styles.identity}>
          <Text style={styles.name} numberOfLines={1}>
            {peer.name} {peer.lastName}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {secondaryLine}
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => onPressChat(friendship)}
            disabled={isRemoving}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Message ${peer.name}`}
            style={({ pressed }) => [
              styles.chatButton,
              pressed && styles.actionPressed,
            ]}
          >
            <Image
              source={ICONS.chat}
              style={styles.chatIcon}
              resizeMode="contain"
            />
            <Text style={styles.chatLabel}>Chat</Text>
          </Pressable>

          <Pressable
            onPress={() => onPressOptions(friendship)}
            disabled={isRemoving}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`More options for ${peer.name}`}
            style={({ pressed }) => [
              styles.moreButton,
              pressed && styles.actionPressed,
            ]}
          >
            <Image
              source={ICONS.moreHorizontal}
              style={styles.moreIcon}
              resizeMode="contain"
            />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingLeft: spacing.md + 2,
    gap: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.background,
  },
  rowDisabled: {
    opacity: 0.55,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingRight: spacing.md,
    gap: spacing.sm,
  },
  contentDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#ECEAE4',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  chatIcon: {
    width: 15,
    height: 15,
    tintColor: colors.primary,
  },
  chatLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  moreButton: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  moreIcon: {
    width: 18,
    height: 18,
    tintColor: colors.textSecondary,
  },
  actionPressed: {
    opacity: 0.72,
  },
});
