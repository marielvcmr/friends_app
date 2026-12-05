import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ColorValue,
  type ImageSourcePropType,
} from 'react-native';
import { colors, radii } from '@/styles/theme';

export interface TabIconProps {
  source: ImageSourcePropType;
  color: ColorValue;
  size?: number;
  badgeCount?: number;
}

export function TabIcon({
  source,
  color,
  size = 22,
  badgeCount = 0,
}: TabIconProps) {
  const badgeLabel = badgeCount > 99 ? '99+' : String(badgeCount);

  return (
    <View style={styles.container}>
      <Image
        source={source}
        style={{ width: size, height: size, tintColor: color }}
        resizeMode="contain"
      />
      {badgeCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {badgeLabel}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: radii.full,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
    textAlign: 'center',
  },
});
