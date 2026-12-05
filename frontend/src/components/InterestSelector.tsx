// -c interestSelector
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing } from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import {
  getInterestLabel,
  INTERESTS_CATALOG,
  type InterestOption,
} from '@/utils/interests';
import { Button } from './Button';
import { InterestCard } from './InterestCard';

export interface InterestSelectorProps {
  selectedInterests: string[];
  onToggleInterest: (interestId: string) => void;
  onClearAll?: () => void;
  interests?: InterestOption[];
  showAllOption?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export function InterestSelector({
  selectedInterests,
  onToggleInterest,
  onClearAll,
  interests = INTERESTS_CATALOG,
  showAllOption = true,
  label = 'Interests',
  style,
}: InterestSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedCount = selectedInterests.length;
  const isAllSelected = selectedCount === 0;

  const handleSelectAll = () => {
    onClearAll?.();
  };

  return (
    <View style={[styles.wrapper, style]}>
      <Pressable
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label} filter, ${
          isAllSelected ? 'All selected' : `${selectedCount} selected`
        }`}
        style={({ pressed }) => [
          styles.trigger,
          !isAllSelected && styles.triggerActive,
          pressed && styles.triggerPressed,
        ]}
      >
        <View style={styles.triggerLeft}>
          <Image
            source={ICONS.filter}
            style={[
              styles.filterIcon,
              {
                tintColor: isAllSelected
                  ? colors.textSecondary
                  : colors.primary,
              },
            ]}
            resizeMode="contain"
          />
          <Text style={styles.triggerLabel}>{label}</Text>
        </View>

        <View style={styles.triggerRight}>
          {isAllSelected ? (
            <Text style={styles.allHint}>All</Text>
          ) : (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>
                {selectedCount} selected
              </Text>
            </View>
          )}
          <Image
            source={ICONS.chevronDown}
            style={styles.chevronIcon}
            resizeMode="contain"
          />
        </View>
      </Pressable>

      {selectedCount > 0 ? (
        <View style={styles.selectedChipsRow}>
          {selectedInterests.map((interestId) => (
            <InterestCard
              key={interestId}
              label={getInterestLabel(interestId)}
              size="sm"
              variant="common"
              onPress={() => onToggleInterest(interestId)}
            />
          ))}
        </View>
      ) : null}

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close interests filter"
          />

          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleGroup}>
                <View style={styles.modalIconWrap}>
                  <Image
                    source={ICONS.filter}
                    style={styles.modalFilterIcon}
                    resizeMode="contain"
                  />
                </View>
                <View>
                  <Text style={styles.modalTitle}>{label}</Text>
                  <Text style={styles.modalSubtitle}>
                    {isAllSelected
                      ? 'Showing all interests'
                      : `${selectedCount} ${
                          selectedCount === 1 ? 'interest' : 'interests'
                        } selected`}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setIsOpen(false)}
                hitSlop={10}
                style={styles.closeButton}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Image
                  source={ICONS.close}
                  style={styles.closeIcon}
                  resizeMode="contain"
                />
              </Pressable>
            </View>

            <ScrollView
              style={styles.chipsScroll}
              contentContainerStyle={styles.chipsGrid}
              showsVerticalScrollIndicator={false}
            >
              {showAllOption ? (
                <InterestCard
                  label="All"
                  size="sm"
                  selected={isAllSelected}
                  onPress={handleSelectAll}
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

            <View style={styles.modalFooter}>
              {!isAllSelected && onClearAll ? (
                <Button
                  label="All"
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={handleSelectAll}
                  style={styles.footerSecondaryButton}
                />
              ) : null}
              <Button
                label="Done"
                variant="primary"
                size="sm"
                fullWidth={false}
                onPress={() => setIsOpen(false)}
                style={styles.footerPrimaryButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: spacing.sm,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    minHeight: 48,
    paddingHorizontal: spacing.md + 2,
    gap: spacing.sm,
  },
  triggerActive: {
    borderColor: colors.primaryLight,
  },
  triggerPressed: {
    opacity: 0.9,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  filterIcon: {
    width: 18,
    height: 18,
  },
  triggerLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  triggerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  allHint: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  countBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  chevronIcon: {
    width: 16,
    height: 16,
    tintColor: colors.textSecondary,
  },
  selectedChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 25, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    backgroundColor: colors.surface,
    borderRadius: radii.card + 6,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  modalTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flex: 1,
  },
  modalIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalFilterIcon: {
    width: 18,
    height: 18,
    tintColor: colors.primary,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    width: 12,
    height: 12,
    tintColor: colors.textSecondary,
  },
  chipsScroll: {
    maxHeight: 320,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerSecondaryButton: {
    minWidth: 84,
  },
  footerPrimaryButton: {
    minWidth: 100,
  },
});
