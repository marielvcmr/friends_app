import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { globalStyles } from '@/styles/globalStyles';

export default function ExploreScreen() {
  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <View style={globalStyles.centeredContainer}>
        <Text style={globalStyles.title}>Explore</Text>
      </View>
    </SafeAreaView>
  );
}
