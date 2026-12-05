// -c interestsSectionGrid
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/styles/theme';
import {
  INTERESTS_CATALOG,
  MAX_INTERESTS,
  MIN_INTERESTS,
  type InterestOption,
} from '@/utils/interests';
import { InterestCard } from './InterestCard';

export interface InterestsSectionGridProps {
  selectedInterests: string[];
  onToggleInterest: (interestId: string) => void;
  interests?: InterestOption[];
  error?: string;
}

export function InterestsSectionGrid({
  selectedInterests,
  onToggleInterest,
  interests = INTERESTS_CATALOG,
  error,
}: InterestsSectionGridProps) {
  const count = selectedInterests.length;
  const reachedMax = count >= MAX_INTERESTS;
  const isValidCount = count >= MIN_INTERESTS && count <= MAX_INTERESTS;

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Interests</Text>
        <Text
          style={[
            styles.counter,
            isValidCount && styles.counterValid,
          ]}
        >
          {count}/{MAX_INTERESTS}
        </Text>
      </View>

      <Text style={styles.helperText}>
        Choose {MIN_INTERESTS}–{MAX_INTERESTS} interests so we can suggest people you click with.
      </Text>

      <View style={styles.grid}>
        {interests.map((item) => {
          const isSelected = selectedInterests.includes(item.id);
          return (
            <InterestCard
              key={item.id}
              label={item.label}
              selected={isSelected}
              disabled={!isSelected && reachedMax}
              onPress={() => onToggleInterest(item.id)}
            />
          );
        })}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.label,
  },
  counter: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  counterValid: {
    color: colors.primary,
  },
  helperText: {
    ...typography.helper,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  errorText: {
    ...typography.error,
    marginTop: spacing.sm,
  },
});
