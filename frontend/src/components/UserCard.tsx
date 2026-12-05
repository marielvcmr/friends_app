// -c userCard
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ExploreUser } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { getInterestLabel } from '@/utils/interests';
import { Button } from './Button';
import { InterestCard } from './InterestCard';
import { UserIcon } from './UserIcon';

export interface UserCardProps {
  user: ExploreUser;
  onPress?: (user: ExploreUser) => void;
  onAddFriend: (userId: string) => void;
  isSending?: boolean;
  isSent?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function UserCard({
  user,
  onPress,
  onAddFriend,
  isSending = false,
  isSent = false,
  style,
}: UserCardProps) {
  const commonSet = new Set(user.commonInterests);
  const commonCount = user.commonInterests.length;

  // Show shared interests first so they stand out immediately
  const orderedInterests = [
    ...user.interests.filter((id) => commonSet.has(id)),
    ...user.interests.filter((id) => !commonSet.has(id)),
  ];

  const commonText =
    commonCount === 0
      ? 'Explore new interests together'
      : commonCount === 1
        ? '1 interest in common'
        : `${commonCount} interests in common`;

  return (
    <Pressable
      onPress={() => onPress?.(user)}
      accessibilityRole="button"
      accessibilityLabel={`View ${user.name} ${user.lastName}'s profile`}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
        style,
      ]}
    >
      {/* Top Row: Avatar + Identity + Add Button */}
      <View style={styles.topRow}>
        <UserIcon
          firstName={user.name}
          lastName={user.lastName}
          color={user.avatarColor}
          mediaId={user.avatarMediaId}
          size={52}
        />

        <View style={styles.identity}>
          <Text style={styles.name} numberOfLines={1}>
            {user.name} {user.lastName}, {user.age}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            @{user.username}
          </Text>
        </View>

        <Button
          label={isSent ? 'Sent' : 'Add'}
          variant={isSent ? 'secondary' : 'primary'}
          size="sm"
          fullWidth={false}
          leftIcon={isSent ? ICONS.check : ICONS.userPlus}
          iconSize={16}
          loading={isSending}
          disabled={isSent}
          onPress={() => onAddFriend(user._id)}
          accessibilityLabel={
            isSent
              ? `Friend request sent to ${user.name}`
              : `Add ${user.name} as friend`
          }
          style={styles.addButton}
          textStyle={styles.addButtonText}
        />
      </View>

      {/* Bio */}
      {user.bio ? (
        <Text style={styles.bio} numberOfLines={3}>
          {user.bio}
        </Text>
      ) : null}

      {/* Interests chips reusing InterestCard */}
      {orderedInterests.length > 0 ? (
        <View style={styles.interestsRow}>
          {orderedInterests.map((interestId) => (
            <InterestCard
              key={interestId}
              label={getInterestLabel(interestId)}
              size="sm"
              interactive={false}
              variant={commonSet.has(interestId) ? 'common' : 'default'}
            />
          ))}
        </View>
      ) : null}

      {/* Footer: Common interests count */}
      <View style={styles.footer}>
        <View
          style={[
            styles.commonDot,
            commonCount > 0 ? styles.commonDotActive : styles.commonDotMuted,
          ]}
        />
        <Text
          style={[
            styles.commonText,
            commonCount > 0 && styles.commonTextActive,
          ]}
        >
          {commonText}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.96,
    borderColor: colors.primaryLight,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
  username: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  addButton: {
    borderRadius: radii.full,
    minHeight: 40,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.xs + 2,
  },
  addButtonText: {
    fontSize: 13,
  },
  bio: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  commonDot: {
    width: 7,
    height: 7,
    borderRadius: radii.full,
  },
  commonDotActive: {
    backgroundColor: colors.primary,
  },
  commonDotMuted: {
    backgroundColor: colors.textMuted,
  },
  commonText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  commonTextActive: {
    color: colors.primary,
  },
});
