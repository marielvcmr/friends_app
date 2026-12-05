import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ApiError,
  updateMyProfileApi,
  type UpdateMyProfilePayload,
} from '@/api';
import {
  Button,
  HeaderDescription,
  InterestsSectionGrid,
  SignUpInput1,
  SignUpInput2,
  UserIcon,
} from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { globalStyles } from '@/styles/globalStyles';
import {
  AVATAR_COLOR_KEYS,
  avatarColors,
  colors,
  radii,
  spacing,
  type AvatarColorKey,
} from '@/styles/theme';
import { env } from '@/utils/env';
import { MAX_BIO_LENGTH, MAX_INTERESTS } from '@/utils/interests';
import {
  birthDateToISO,
  formatBirthDateInput,
  isoToBirthDateDisplay,
  normalizeEmail,
  normalizeName,
  normalizeUsername,
  validateBio,
  validateBirthDate,
  validateConfirmPassword,
  validateEmail,
  validateInterests,
  validateName,
  validatePassword,
  validateUsername,
} from '@/utils/validation';

interface EditFormState {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  birthDate: string;
  bio: string;
  interests: string[];
  avatarColor: AvatarColorKey;
  newPassword: string;
  confirmPassword: string;
  currentPassword: string;
}

type EditFormErrors = Partial<Record<keyof EditFormState, string>>;

function arraysEqualAsSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export default function EditProfileScreen() {
  const { user, token, setCurrentUser } = useAuth();
  const isLiveBackend = Boolean(env.isBackendConfigured && token && user);

  const initialState = useMemo<EditFormState>(
    () => ({
      firstName: user?.name ?? 'Alex',
      lastName: user?.lastName ?? 'Rivera',
      username: user?.username ?? 'alexrivera',
      email: user?.email ?? 'alex.rivera@example.com',
      birthDate: isoToBirthDateDisplay(user?.birthDate) || '05/14/2001',
      bio: user?.bio ?? '',
      interests: user?.interests ?? ['music', 'travel'],
      avatarColor: user?.avatarColor ?? 'purple',
      newPassword: '',
      confirmPassword: '',
      currentPassword: '',
    }),
    [user]
  );

  const [form, setForm] = useState<EditFormState>(initialState);
  const [errors, setErrors] = useState<EditFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const updateField = <K extends keyof EditFormState>(
    key: K,
    value: EditFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setServerError(null);
  };

  const toggleInterest = (interestId: string) => {
    setForm((prev) => {
      const exists = prev.interests.includes(interestId);
      if (exists) {
        return {
          ...prev,
          interests: prev.interests.filter((id) => id !== interestId),
        };
      }
      if (prev.interests.length >= MAX_INTERESTS) {
        return prev;
      }
      return {
        ...prev,
        interests: [...prev.interests, interestId],
      };
    });
    setErrors((prev) => {
      if (!prev.interests) return prev;
      const next = { ...prev };
      delete next.interests;
      return next;
    });
    setServerError(null);
  };

  const emailChanged =
    normalizeEmail(form.email) !== normalizeEmail(initialState.email);
  const wantsPasswordChange = form.newPassword.length > 0;
  const requiresCurrentPassword = emailChanged || wantsPasswordChange;

  const hasChanges = useMemo(() => {
    return (
      normalizeName(form.firstName) !== normalizeName(initialState.firstName) ||
      normalizeName(form.lastName) !== normalizeName(initialState.lastName) ||
      normalizeUsername(form.username) !==
        normalizeUsername(initialState.username) ||
      emailChanged ||
      form.birthDate.trim() !== initialState.birthDate.trim() ||
      form.bio.trim() !== initialState.bio.trim() ||
      !arraysEqualAsSet(form.interests, initialState.interests) ||
      form.avatarColor !== initialState.avatarColor ||
      wantsPasswordChange
    );
  }, [form, initialState, emailChanged, wantsPasswordChange]);

  const validate = (): boolean => {
    const nextErrors: EditFormErrors = {};

    const firstNameErr = validateName(form.firstName, 'First name');
    if (firstNameErr) nextErrors.firstName = firstNameErr;

    const lastNameErr = validateName(form.lastName, 'Last name');
    if (lastNameErr) nextErrors.lastName = lastNameErr;

    const usernameErr = validateUsername(form.username);
    if (usernameErr) nextErrors.username = usernameErr;

    const emailErr = validateEmail(form.email);
    if (emailErr) nextErrors.email = emailErr;

    const birthDateErr = validateBirthDate(form.birthDate);
    if (birthDateErr) nextErrors.birthDate = birthDateErr;

    const bioErr = validateBio(form.bio);
    if (bioErr) nextErrors.bio = bioErr;

    const interestsErr = validateInterests(form.interests);
    if (interestsErr) nextErrors.interests = interestsErr;

    if (wantsPasswordChange) {
      const passwordErr = validatePassword(form.newPassword);
      if (passwordErr) nextErrors.newPassword = passwordErr;

      const confirmErr = validateConfirmPassword(
        form.newPassword,
        form.confirmPassword
      );
      if (confirmErr) nextErrors.confirmPassword = confirmErr;
    }

    if (requiresCurrentPassword && !form.currentPassword) {
      nextErrors.currentPassword =
        'Current password is required to change your email or password.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    if (!hasChanges) {
      router.back();
      return;
    }
    if (!validate()) return;

    const payload: UpdateMyProfilePayload = {};
    const normalizedFirst = normalizeName(form.firstName);
    const normalizedLast = normalizeName(form.lastName);
    const normalizedUser = normalizeUsername(form.username);
    const normalizedEmail = normalizeEmail(form.email);
    const isoBirthDate = birthDateToISO(form.birthDate);
    const trimmedBio = form.bio.trim();

    if (normalizedFirst !== normalizeName(initialState.firstName)) {
      payload.name = normalizedFirst;
    }
    if (normalizedLast !== normalizeName(initialState.lastName)) {
      payload.lastName = normalizedLast;
    }
    if (normalizedUser !== normalizeUsername(initialState.username)) {
      payload.username = normalizedUser;
    }
    if (emailChanged) {
      payload.email = normalizedEmail;
    }
    if (
      isoBirthDate &&
      form.birthDate.trim() !== initialState.birthDate.trim()
    ) {
      payload.birthDate = isoBirthDate;
    }
    if (trimmedBio !== initialState.bio.trim()) {
      payload.bio = trimmedBio;
    }
    if (!arraysEqualAsSet(form.interests, initialState.interests)) {
      payload.interests = form.interests;
    }
    if (form.avatarColor !== initialState.avatarColor) {
      payload.avatarColor = form.avatarColor;
    }
    if (wantsPasswordChange) {
      payload.password = form.newPassword;
    }
    if (requiresCurrentPassword) {
      payload.currentPassword = form.currentPassword;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      if (isLiveBackend) {
        const { user: updatedUser } = await updateMyProfileApi(payload);
        setCurrentUser(updatedUser);
      } else if (user) {
        setCurrentUser({
          ...user,
          name: normalizedFirst,
          lastName: normalizedLast,
          username: normalizedUser,
          email: normalizedEmail,
          birthDate: isoBirthDate ?? user.birthDate,
          bio: trimmedBio,
          interests: form.interests,
          avatarColor: form.avatarColor,
        });
      }
      router.back();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'VALIDATION_ERROR' && error.details?.length) {
          const fieldErrors: EditFormErrors = {};
          for (const detail of error.details) {
            if (detail.path === 'name') fieldErrors.firstName = detail.message;
            else if (detail.path === 'lastName')
              fieldErrors.lastName = detail.message;
            else if (detail.path === 'username')
              fieldErrors.username = detail.message;
            else if (detail.path === 'email')
              fieldErrors.email = detail.message;
            else if (detail.path === 'birthDate')
              fieldErrors.birthDate = detail.message;
            else if (detail.path === 'bio') fieldErrors.bio = detail.message;
            else if (detail.path === 'interests')
              fieldErrors.interests = detail.message;
            else if (detail.path === 'password')
              fieldErrors.newPassword = detail.message;
            else if (detail.path === 'currentPassword')
              fieldErrors.currentPassword = detail.message;
          }

          if (Object.keys(fieldErrors).length > 0) {
            setErrors(fieldErrors);
          } else {
            setServerError(error.message);
          }
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError('Could not save your changes. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={globalStyles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <HeaderDescription
            title="Edit profile"
            description="Update your info, avatar color, and interests"
            onBack={() => router.back()}
            backAccessibilityLabel="Back to profile"
            style={styles.header}
          />

          {serverError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{serverError}</Text>
            </View>
          ) : null}

          <View style={styles.sectionsStack}>
            {/* Avatar Color Picker Card */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Avatar color</Text>
              <View style={styles.avatarPreviewRow}>
                <UserIcon
                  firstName={form.firstName}
                  lastName={form.lastName}
                  color={form.avatarColor}
                  size={72}
                />
                <View style={styles.swatchesGrid}>
                  {AVATAR_COLOR_KEYS.map((colorKey) => {
                    const selected = form.avatarColor === colorKey;
                    return (
                      <Pressable
                        key={colorKey}
                        onPress={() => updateField('avatarColor', colorKey)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`Avatar color ${colorKey}`}
                        style={[
                          styles.swatchRing,
                          selected && styles.swatchRingSelected,
                        ]}
                      >
                        <View
                          style={[
                            styles.swatchDot,
                            { backgroundColor: avatarColors[colorKey] },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Personal Details Card */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Personal details</Text>

              <SignUpInput1
                label="First name"
                value={form.firstName}
                onChangeText={(value) => updateField('firstName', value)}
                placeholder="First name"
                autoCapitalize="words"
                error={errors.firstName}
              />

              <SignUpInput1
                label="Last name"
                value={form.lastName}
                onChangeText={(value) => updateField('lastName', value)}
                placeholder="Last name"
                autoCapitalize="words"
                error={errors.lastName}
              />

              <SignUpInput1
                label="Username"
                prefix="@"
                value={form.username}
                onChangeText={(value) =>
                  updateField('username', value.toLowerCase())
                }
                placeholder="username"
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.username}
              />

              <SignUpInput1
                label="Birth date"
                value={form.birthDate}
                onChangeText={(value) =>
                  updateField('birthDate', formatBirthDateInput(value))
                }
                placeholder="MM/DD/YYYY"
                keyboardType="number-pad"
                maxLength={10}
                helperText="Format: MM/DD/YYYY (must be 18+)"
                error={errors.birthDate}
              />

              <SignUpInput2
                label="Bio"
                value={form.bio}
                onChangeText={(value) => updateField('bio', value)}
                placeholder="Tell people a bit about yourself..."
                multiline
                maxLength={MAX_BIO_LENGTH}
                showCounter
                error={errors.bio}
              />
            </View>

            {/* Interests Card */}
            <View style={styles.sectionCard}>
              <InterestsSectionGrid
                selectedInterests={form.interests}
                onToggleInterest={toggleInterest}
                error={errors.interests}
              />
            </View>

            {/* Account & Security Card */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Account & security</Text>

              <SignUpInput1
                label="Email"
                value={form.email}
                onChangeText={(value) => updateField('email', value)}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.email}
              />

              <SignUpInput1
                label="New password (optional)"
                value={form.newPassword}
                onChangeText={(value) => updateField('newPassword', value)}
                placeholder="Leave blank to keep current password"
                isPassword
                autoCapitalize="none"
                helperText="8–20 chars, uppercase, lowercase, number, and . # $ *"
                error={errors.newPassword}
              />

              {wantsPasswordChange ? (
                <SignUpInput1
                  label="Confirm new password"
                  value={form.confirmPassword}
                  onChangeText={(value) =>
                    updateField('confirmPassword', value)
                  }
                  placeholder="Re-enter your new password"
                  isPassword
                  autoCapitalize="none"
                  error={errors.confirmPassword}
                />
              ) : null}

              {requiresCurrentPassword ? (
                <SignUpInput1
                  label="Current password"
                  value={form.currentPassword}
                  onChangeText={(value) =>
                    updateField('currentPassword', value)
                  }
                  placeholder="Required to update email or password"
                  isPassword
                  autoCapitalize="none"
                  error={errors.currentPassword}
                />
              ) : null}
            </View>

            {/* Save / Cancel Footer */}
            <View style={styles.footerActions}>
              <Button
                label="Cancel"
                variant="secondary"
                size="md"
                disabled={submitting}
                onPress={() => router.back()}
                style={styles.footerBtn}
              />
              <Button
                label="Save changes"
                variant="primary"
                size="md"
                disabled={!hasChanges}
                loading={submitting}
                onPress={handleSave}
                style={styles.footerBtn}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionsStack: {
    gap: spacing.lg,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  avatarPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  swatchesGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatchRing: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    padding: 3,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchRingSelected: {
    borderColor: colors.primary,
  },
  swatchDot: {
    width: '100%',
    height: '100%',
    borderRadius: radii.full,
  },
  footerActions: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    paddingTop: spacing.xs,
  },
  footerBtn: {
    flex: 1,
  },
});
