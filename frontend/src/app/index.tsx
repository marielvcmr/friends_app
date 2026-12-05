import React from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';
import { APP_LOGO } from '@/utils/icons';

export default function Index() {
  const { isHydrating, isAuthenticated } = useAuth();

  if (isHydrating) {
    return (
      <View style={globalStyles.centeredContainer}>
        <Image source={APP_LOGO} style={styles.logo} resizeMode="cover" />
        <ActivityIndicator
          size="small"
          color={colors.primary}
          style={styles.spinner}
        />
      </View>
    );
  }

  return (
    <Redirect
      href={isAuthenticated ? '/(tabs)/exploreScreen' : '/(auth)/loginScreen'}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 64,
    height: 64,
    borderRadius: radii.card,
  },
  spinner: {
    marginTop: spacing.lg,
  },
});
