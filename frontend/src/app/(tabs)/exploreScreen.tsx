import React from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ExploreUser } from '@/api';
import {
  Button,
  HeaderDescription,
  InterestsFilterSelector,
  SearchBar,
  UserCard,
} from '@/components';
import { useExplore } from '@/hooks/useExplore';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';

export default function ExploreScreen() {
  const {
    users,
    searchQuery,
    setSearchQuery,
    selectedInterests,
    toggleInterest,
    clearInterests,
    clearFilters,
    isLoading,
    isRefreshing,
    error,
    actionError,
    sendingIds,
    sentIds,
    refresh,
    sendFriendRequest,
  } = useExplore();

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedInterests.length > 0;

  const handleOpenUser = (selectedUser: ExploreUser) => {
    // TODO: Navigate to `/users/${selectedUser._id}` once the user profile screen is ready.
    Alert.alert(
      `${selectedUser.name} ${selectedUser.lastName}`,
      `Profile screen for @${selectedUser.username} will open here once it is implemented.`
    );
  };

  const renderEmptyState = () => {
    if (isLoading) {
      return (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.stateSubtitle}>Finding people for you...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Could not load Explore</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Button
            label="Try again"
            variant="primary"
            size="sm"
            fullWidth={false}
            onPress={refresh}
            style={styles.stateButton}
          />
        </View>
      );
    }

    return (
      <View style={styles.stateCard}>
        <Text style={styles.stateTitle}>
          {hasActiveFilters ? 'No matches found' : 'No people to show yet'}
        </Text>
        <Text style={styles.stateSubtitle}>
          {hasActiveFilters
            ? 'Try adjusting your search or clearing the selected interest filters.'
            : 'Check back later to discover new people with shared interests.'}
        </Text>
        {hasActiveFilters ? (
          <Button
            label="Clear filters"
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={clearFilters}
            style={styles.stateButton}
          />
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top']}>
      <FlatList
        data={isLoading || error ? [] : users}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <UserCard
            user={item}
            onPress={handleOpenUser}
            onAddFriend={sendFriendRequest}
            isSending={Boolean(sendingIds[item._id])}
            isSent={Boolean(sentIds[item._id])}
          />
        )}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <HeaderDescription
              title="Explore"
              description="People you might click with"
            />

            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by name or username"
            />

            <InterestsFilterSelector
              selectedInterests={selectedInterests}
              onToggleInterest={toggleInterest}
              onClearAll={clearInterests}
            />

            {actionError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{actionError}</Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  listHeader: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  separator: {
    height: spacing.md,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  stateCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  stateTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stateButton: {
    marginTop: spacing.sm,
  },
});
