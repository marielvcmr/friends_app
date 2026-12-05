// -c interestsFilterSelector
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { spacing } from '@/styles/theme';
import { INTERESTS_CATALOG, type InterestOption } from '@/utils/interests';
import { InterestCard } from './InterestCard';

export interface InterestsFilterSelectorProps {
  selectedInterests: string[];
  onToggleInterest: (interestId: string) => void;
  onClearAll?: () => void;
  interests?: InterestOption[];
  showAllOption?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function InterestsFilterSelector({
  selectedInterests,
  onToggleInterest,
  onClearAll,
  interests = INTERESTS_CATALOG,
  showAllOption = true,
  contentContainerStyle,
}: InterestsFilterSelectorProps) {
  const isAllSelected = selectedInterests.length === 0;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
    >
      {showAllOption ? (
        <InterestCard
          label="All"
          size="sm"
          selected={isAllSelected}
          onPress={() => onClearAll?.()}
        />
      ) : null}

      {interests.map((item) => (
        <InterestCard
          key={item.id}
          label={item.label}
          size="sm"
          selected={selectedInterests.includes(item.id)}
          onPress={() => onToggleInterest(item.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
