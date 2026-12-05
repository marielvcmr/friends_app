import { StyleSheet } from 'react-native';
import { colors, radii, spacing, typography } from './theme';

export const globalStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  centeredContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  title: {
    ...typography.title,
  },
  screenTitle: {
    ...typography.screenTitle,
  },
  subtitle: {
    ...typography.subtitle,
  },
  label: {
    ...typography.label,
  },
  helperText: {
    ...typography.helper,
    marginTop: spacing.xs + 2,
  },
  errorText: {
    ...typography.error,
    marginTop: spacing.xs + 2,
  },
});
