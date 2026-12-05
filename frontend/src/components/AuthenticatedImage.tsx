// -c authenticatedImage
import React from 'react';
import {
  ActivityIndicator,
  Image as RNImage,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image as ExpoImage, type ImageContentFit } from 'expo-image';
import { useMediaSource } from '@/hooks/useMediaSource';
import { colors } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

export interface AuthenticatedImageProps {
  mediaId?: string | null;
  fallbackUri?: string | null;
  contentFit?: ImageContentFit;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function AuthenticatedImage({
  mediaId,
  fallbackUri,
  contentFit = 'cover',
  style,
  accessibilityLabel = 'Image',
}: AuthenticatedImageProps) {
  const { source, isLoading, hasError } = useMediaSource(mediaId, fallbackUri);

  return (
    <View style={[styles.container, style]}>
      {source ? (
        <ExpoImage
          source={source}
          contentFit={contentFit}
          transition={200}
          accessibilityLabel={accessibilityLabel}
          style={styles.image}
        />
      ) : isLoading ? (
        <View style={styles.placeholder}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      ) : (
        <View style={styles.placeholder}>
          <RNImage
            source={ICONS.library}
            style={styles.fallbackIcon}
            resizeMode="contain"
          />
          <Text style={styles.fallbackText}>
            {hasError ? 'Image unavailable' : 'Photo'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#ECEAE4',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
  },
  fallbackIcon: {
    width: 24,
    height: 24,
    tintColor: colors.textMuted,
  },
  fallbackText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
