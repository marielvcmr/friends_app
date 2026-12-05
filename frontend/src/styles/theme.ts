export const colors = {
  background: '#F6F5F1',
  surface: '#FFFFFF',
  textPrimary: '#171719',
  textSecondary: '#77767C',
  textMuted: '#9B99A1',
  primary: '#5738F5',
  primaryPressed: '#472AD6',
  primaryLight: '#DDD6FA',
  primarySoft: '#EEEBFF',
  border: '#E6E4DF',
  borderFocus: '#5738F5',
  success: '#0E8B75',
  danger: '#E34843',
  dangerSoft: '#FDECEA',
  white: '#FFFFFF',
  black: '#171719',
} as const;

export const avatarColors = {
  purple: '#5738F5',
  red: '#E34843',
  teal: '#0E8B75',
  blue: '#2B69CF',
  orange: '#C84B0A',
  slate: '#34495E',
  magenta: '#AD2C91',
} as const;

export type AvatarColorKey = keyof typeof avatarColors;

export const AVATAR_COLOR_KEYS: AvatarColorKey[] = [
  'purple',
  'red',
  'teal',
  'blue',
  'orange',
  'slate',
  'magenta',
];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  input: 14,
  button: 16,
  card: 18,
  full: 999,
} as const;

export const typography = {
  title: {
    fontSize: 28,
    fontWeight: '800' as const,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  label: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.textPrimary,
  },
  body: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  helper: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  error: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.danger,
    fontWeight: '500' as const,
  },
} as const;
