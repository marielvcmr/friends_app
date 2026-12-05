// -c receivedRequestCard
import React, { useState } from 'react';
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
import {
  colors,
  radii,
  spacing,
  type AvatarColorKey,
} from '@/styles/theme';
import { formatRelativeTime } from '@/utils/dates';
import { ICONS } from '@/utils/icons';
import { getInterestLabel } from '@/utils/interests';
import { InterestCard } from './InterestCard';
import { RequestActionSlider } from './RequestActionSlider';
import { UserIcon } from './UserIcon';

const BANNER_TINTS: Record<AvatarColorKey, string> = {
  purple: '#ECE7FF',
  red: '#FDECEB',
  teal: '#E4F4F0',
  blue: '#E3EEFF',
  orange: '#FDEEE4',
  slate: '#E4ECFA',
  magenta: '#F8E6F3',
};

export interface ReceivedRequestCardProps {
  request: FriendshipItem;
  onAccept: (request: FriendshipItem) => void;
  onReject: (request: FriendshipItem) => void;
  onPressProfile?: (request: FriendshipItem) => void;
  isProcessing?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ReceivedRequestCard({
  request,
  onAccept,
  onReject,
  onPressProfile,
  isProcessing = false,
  style,
}: ReceivedRequestCardProps) {
  const [expanded, setExpanded] = useState(false);

  const { peer, commonInterests, updatedAt } = request;
  const commonSet = new Set(commonInterests);
  const commonCount = commonInterests.length;
  const orderedInterests = [
    ...peer.interests.filter((id) => commonSet.has(id)),
    ...peer.interests.filter((id) => !commonSet.has(id)),
  ];
  const relativeTime = formatRelativeTime(updatedAt);
  const bannerBg = BANNER_TINTS[peer.avatarColor] ?? colors.primarySoft;

  const commonText =
    commonCount === 0
      ? 'Discover new interests together'
      : commonCount === 1
        ? '1 interest in common'
        : `${commonCount} interests in common`;

  return (
    <View style={[styles.card, style]}>
      {/* Top Banner + Centered Avatar */}
      <Pressable
        onPress={() => onPressProfile?.(request)}
        style={[styles.banner, { backgroundColor: bannerBg }]}
        accessibilityRole="button"
        accessibilityLabel={`Open ${peer.name} ${peer.lastName}'s profile`}
      >
        <View style={styles.bannerBubble} pointerEvents="none" />

        <View style={styles.avatarRing}>
          <UserIcon
            firstName={peer.name}
            lastName={peer.lastName}
            color={peer.avatarColor}
            mediaId={peer.avatarMediaId}
            size={76}
          />
        </View>
      </Pressable>

      {/* Card Body (Collapsed by default; expands to reveal details + call-style swipe slider) */}
      <View style={styles.body}>
        <Pressable
          onPress={() => onPressProfile?.(request)}
          style={styles.identityBlock}
        >
          <Text style={styles.name} numberOfLines={1}>
            {peer.name} {peer.lastName}, {peer.age}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            @{peer.username}
            {relativeTime ? ` · Sent ${relativeTime}` : ''}
          </Text>
        </Pressable>

        {expanded ? (
          <View style={styles.detailsSection}>
            {peer.bio ? <Text style={styles.bio}>{peer.bio}</Text> : null}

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

            <Text
              style={[
                styles.commonText,
                commonCount > 0 && styles.commonTextActive,
              ]}
            >
              {commonText}
            </Text>

            <RequestActionSlider
              onAccept={() => onAccept(request)}
              onReject={() => onReject(request)}
              isProcessing={isProcessing}
              style={styles.slider}
            />
          </View>
        ) : null}

        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={
            expanded
              ? 'Hide bio, interests and actions'
              : 'Show bio, interests and actions'
          }
          style={({ pressed }) => [
            styles.expandToggle,
            pressed && styles.expandTogglePressed,
          ]}
        >
          <Text style={styles.expandLabel}>
            {expanded ? 'Show less' : 'View bio & interests'}
          </Text>
          <Image
            source={ICONS.chevronDown}
            style={[
              styles.chevronIcon,
              expanded && styles.chevronIconRotated,
            ]}
            resizeMode="contain"
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.card + 4,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  banner: {
    height: 124,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  bannerBubble: {
    position: 'absolute',
    right: -20,
    top: -28,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  avatarRing: {
    padding: 4,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  body: {
    paddingHorizontal: spacing.lg + 2,
    paddingTop: spacing.md + 2,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm + 2,
  },
  identityBlock: {
    gap: 3,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailsSection: {
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  bio: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  commonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  commonTextActive: {
    color: colors.primary,
  },
  slider: {
    marginTop: spacing.xs,
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.background,
    borderRadius: radii.sm,
    minHeight: 40,
  },
  expandTogglePressed: {
    backgroundColor: colors.background,
  },
  expandLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chevronIcon: {
    width: 16,
    height: 16,
    tintColor: colors.textSecondary,
  },
  chevronIconRotated: {
    transform: [{ rotate: '180deg' }],
  },
});
