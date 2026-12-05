// -c userIcon
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useMediaSource } from '@/hooks/useMediaSource';
import {
  avatarColors,
  colors,
  type AvatarColorKey,
} from '@/styles/theme';
import { getInitials } from '@/utils/initials';

export interface UserIconProps {
  initials?: string;
  firstName?: string;
  lastName?: string;
  color?: AvatarColorKey;
  customColor?: string;
  textColor?: string;
  imageUri?: string | null;
  mediaId?: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function UserIcon({
  initials,
  firstName,
  lastName,
  color = 'purple',
  customColor,
  textColor,
  imageUri,
  mediaId,
  size = 48,
  style,
}: UserIconProps) {
  const { source: mediaSource } = useMediaSource(
    imageUri ? null : mediaId,
    imageUri
  );

  const backgroundColor = customColor ?? avatarColors[color];
  const displayInitials =
    initials?.trim().slice(0, 2).toUpperCase() ||
    getInitials(firstName, lastName, 'F');

  const resolvedTextColor =
    textColor ?? (color === 'orange' ? colors.black : colors.white);

  const fontSize = Math.round(size * 0.36);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={`Avatar ${displayInitials}`}
    >
      {mediaSource ? (
        <ExpoImage
          source={mediaSource}
          contentFit="cover"
          transition={180}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            {
              fontSize,
              color: resolvedTextColor,
            },
          ]}
          numberOfLines={1}
        >
          {displayInitials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
