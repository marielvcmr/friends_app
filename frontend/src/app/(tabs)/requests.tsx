import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { globalStyles } from '@/styles/globalStyles';

export default function RequestsScreen() {
  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <View style={globalStyles.centeredContainer}>
        <Text style={globalStyles.title}>Requests</Text>
      </View>
    </SafeAreaView>
  );
}
