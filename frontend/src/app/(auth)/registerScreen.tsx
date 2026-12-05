import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ApiError,
  setMyAvatarApi,
  uploadMediaApi,
  type PickedImageAsset,
  type RegisterPayload,
} from '@/api';
import {
  Button,
  InterestsSectionGrid,
  SignUpInput1,
  SignUpInput2,
  UserIcon,
} from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { globalStyles } from '@/styles/globalStyles';
import {
  AVATAR_COLOR_KEYS,
  colors,
  radii,
  spacing,
  type AvatarColorKey,
} from '@/styles/theme';
import { ICONS } from '@/utils/icons';
import { MAX_BIO_LENGTH, MAX_INTERESTS } from '@/utils/interests';
import { pickImageAsset } from '@/utils/imagePicker';
import {
  birthDateToISO,
  formatBirthDateInput,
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

type RegisterStep = 1 | 2 | 3;

interface RegisterFormState {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  bio: string;
  interests: string[];
  avatarColor: AvatarColorKey;
  photoUri: string | null;
}

type FormErrors = Partial<Record<keyof RegisterFormState, string>>;

const STEP_COPY: Record<RegisterStep, { title: string; subtitle: string }> = {
  1: {
    title: 'Create your account',
    subtitle: 'Pick a username and secure your login details.',
  },
  2: {
    title: 'Tell us about you',
    subtitle: 'Add a few details so people with your vibe can find you.',
  },
  3: {
    title: 'Add a profile photo',
    subtitle: 'Upload a picture or stick with your initials avatar for now.',
  },
};

const STEP_1_BACKEND_FIELDS = new Set(['username', 'email', 'password']);
const STEP_2_BACKEND_FIELDS = new Set([
  'name',
  'lastName',
  'birthDate',
  'bio',
  'interests',
]);

export default function RegisterScreen() {
  const { register, setCurrentUser } = useAuth();
  const [step, setStep] = useState<RegisterStep>(1);
  const [submitting, setSubmitting] = useState(false);
  const [pickedPhoto, setPickedPhoto] = useState<PickedImageAsset | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [form, setForm] = useState<RegisterFormState>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    birthDate: '',
    bio: '',
    interests: [],
    avatarColor: 'purple',
    photoUri: null,
  });

  const updateField = <K extends keyof RegisterFormState>(
    field: K,
    value: RegisterFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (serverError) setServerError(null);
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleBack = () => {
    setServerError(null);
    if (step === 1) {
      router.back();
    } else if (step === 2) {
      setStep(1);
    } else {
      setStep(2);
    }
  };

  const validateStep1 = (): boolean => {
    const nextErrors: FormErrors = {
      username: validateUsername(form.username),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(
        form.password,
        form.confirmPassword
      ),
    };

    const hasError = Object.values(nextErrors).some(Boolean);
    setErrors(nextErrors);
    return !hasError;
  };

  const validateStep2 = (): boolean => {
    const nextErrors: FormErrors = {
      firstName: validateName(form.firstName, 'First name'),
      lastName: validateName(form.lastName, 'Last name'),
      birthDate: validateBirthDate(form.birthDate),
      bio: validateBio(form.bio),
      interests: validateInterests(form.interests),
    };

    const hasError = Object.values(nextErrors).some(Boolean);
    setErrors(nextErrors);
    return !hasError;
  };

  const handleContinueStep1 = () => {
    setServerError(null);
    if (!validateStep1()) return;
    setForm((prev) => ({
      ...prev,
      username: normalizeUsername(prev.username),
      email: normalizeEmail(prev.email),
    }));
    setStep(2);
  };

  const handleContinueStep2 = () => {
    setServerError(null);
    if (!validateStep2()) return;
    setForm((prev) => ({
      ...prev,
      firstName: normalizeName(prev.firstName),
      lastName: normalizeName(prev.lastName),
    }));
    setStep(3);
  };

  const handleToggleInterest = (interestId: string) => {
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

    if (serverError) setServerError(null);
    if (errors.interests) {
      setErrors((prev) => ({ ...prev, interests: undefined }));
    }
  };

  const handleCycleAvatarColor = () => {
    setPickedPhoto(null);
    setForm((prev) => {
      const currentIdx = AVATAR_COLOR_KEYS.indexOf(prev.avatarColor);
      const nextColor =
        AVATAR_COLOR_KEYS[(currentIdx + 1) % AVATAR_COLOR_KEYS.length];
      return { ...prev, avatarColor: nextColor, photoUri: null };
    });
  };

  const handlePickPhoto = async (source: 'library' | 'camera') => {
    const { asset, error } = await pickImageAsset(source);
    if (error) {
      Alert.alert(source === 'camera' ? 'Camera' : 'Photo Library', error);
      return;
    }
    if (!asset) return;
    setPickedPhoto(asset);
    setForm((prev) => ({ ...prev, photoUri: asset.uri }));
  };

  const handleCompleteRegistration = async () => {
    setServerError(null);

    const isoBirthDate = birthDateToISO(form.birthDate);
    if (!isoBirthDate) {
      setErrors((prev) => ({
        ...prev,
        birthDate: 'Enter a valid date in MM/DD/YYYY format.',
      }));
      setStep(2);
      return;
    }

    const trimmedBio = form.bio.trim();
    const payload: RegisterPayload = {
      username: normalizeUsername(form.username),
      email: normalizeEmail(form.email),
      password: form.password,
      name: normalizeName(form.firstName),
      lastName: normalizeName(form.lastName),
      birthDate: isoBirthDate,
      ...(trimmedBio ? { bio: trimmedBio } : {}),
      interests: form.interests,
      avatarColor: form.avatarColor,
    };

    setSubmitting(true);
    try {
      const authResponse = await register(payload);

      if (pickedPhoto) {
        try {
          const { media } = await uploadMediaApi({
            asset: pickedPhoto,
            purpose: 'avatar',
            token: authResponse.token,
          });
          const { user: updatedUser } = await setMyAvatarApi(
            media._id,
            authResponse.token
          );
          setCurrentUser(updatedUser);
        } catch {
          Alert.alert(
            'Account created',
            'Your account is ready, but we could not upload your profile photo right now. You can add it anytime from Edit profile.'
          );
        }
      }

      router.replace('/(tabs)/exploreScreen');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'CONFLICT') {
          setServerError(error.message);
          setStep(1);
          return;
        }

        if (error.code === 'VALIDATION_ERROR' && error.details?.length) {
          const nextErrors: FormErrors = {};
          let targetStep: RegisterStep = step;

          for (const detail of error.details) {
            const rootField = detail.path.split('.')[0];
            if (rootField === 'name') {
              nextErrors.firstName = detail.message;
            } else if (rootField in form) {
              nextErrors[rootField as keyof RegisterFormState] = detail.message;
            }

            if (STEP_1_BACKEND_FIELDS.has(rootField)) {
              targetStep = 1;
            } else if (
              STEP_2_BACKEND_FIELDS.has(rootField) &&
              targetStep !== 1
            ) {
              targetStep = 2;
            }
          }

          if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            setStep(targetStep);
            setServerError('Please review the highlighted fields.');
            return;
          }
        }

        setServerError(error.message);
      } else {
        setServerError('Could not create your account. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copy = STEP_COPY[step];

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <KeyboardAvoidingView
        style={globalStyles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Top bar: back button + step counter + 3-segment progress bar */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Button
              label=""
              variant="ghost"
              fullWidth={false}
              size="sm"
              leftIcon={ICONS.arrowLeft}
              iconSize={20}
              iconTintColor={colors.textPrimary}
              accessibilityLabel="Go back"
              onPress={handleBack}
              style={styles.backButton}
            />
            <Text style={styles.stepLabel}>Step {step} of 3</Text>
          </View>

          <View style={styles.progressTrack}>
            {([1, 2, 3] as RegisterStep[]).map((segment) => (
              <View
                key={segment}
                style={[
                  styles.progressSegment,
                  segment <= step && styles.progressSegmentActive,
                ]}
              />
            ))}
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headingBlock}>
            <Text style={globalStyles.screenTitle}>{copy.title}</Text>
            <Text style={[globalStyles.subtitle, styles.subtitle]}>
              {copy.subtitle}
            </Text>
          </View>

          {serverError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{serverError}</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.formSection}>
              <SignUpInput1
                label="Username"
                prefix="@"
                placeholder="alexrivera"
                value={form.username}
                onChangeText={(text) => updateField('username', text)}
                helperText="3–20 characters. Lowercase letters, numbers, dots and underscores."
                error={errors.username}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                returnKeyType="next"
              />

              <SignUpInput1
                label="Email"
                placeholder="you@example.com"
                value={form.email}
                onChangeText={(text) => updateField('email', text)}
                error={errors.email}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
              />

              <SignUpInput1
                label="Password"
                placeholder="8–20 characters"
                isPassword
                value={form.password}
                onChangeText={(text) => updateField('password', text)}
                helperText="Include uppercase and lowercase letters, a number, and one of . # $ *"
                error={errors.password}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                returnKeyType="next"
              />

              <SignUpInput1
                label="Confirm password"
                placeholder="Repeat your password"
                isPassword
                value={form.confirmPassword}
                onChangeText={(text) => updateField('confirmPassword', text)}
                error={errors.confirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                returnKeyType="done"
                onSubmitEditing={handleContinueStep1}
              />

              <Button
                label="Continue"
                variant="primary"
                onPress={handleContinueStep1}
                style={styles.ctaButton}
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.formSection}>
              <SignUpInput2
                label="First name"
                placeholder="Alex"
                value={form.firstName}
                onChangeText={(text) => updateField('firstName', text)}
                helperText="2–15 characters. Letters only."
                error={errors.firstName}
                autoCapitalize="words"
                maxLength={15}
                returnKeyType="next"
              />

              <SignUpInput2
                label="Last name"
                placeholder="Rivera"
                value={form.lastName}
                onChangeText={(text) => updateField('lastName', text)}
                helperText="2–15 characters. Letters only."
                error={errors.lastName}
                autoCapitalize="words"
                maxLength={15}
                returnKeyType="next"
              />

              <SignUpInput2
                label="Birth date"
                placeholder="MM/DD/YYYY"
                value={form.birthDate}
                onChangeText={(text) =>
                  updateField('birthDate', formatBirthDateInput(text))
                }
                helperText="You must be 18 or older."
                error={errors.birthDate}
                keyboardType="number-pad"
                maxLength={10}
                returnKeyType="next"
              />

              <SignUpInput2
                label="Bio"
                placeholder="A few words about you"
                value={form.bio}
                onChangeText={(text) => updateField('bio', text)}
                error={errors.bio}
                multiline
                maxLength={MAX_BIO_LENGTH}
                showCounter
              />

              <InterestsSectionGrid
                selectedInterests={form.interests}
                onToggleInterest={handleToggleInterest}
                error={errors.interests}
              />

              <Button
                label="Continue"
                variant="primary"
                onPress={handleContinueStep2}
                style={styles.ctaButton}
              />
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.step3Section}>
              <View style={styles.avatarPreviewCard}>
                <UserIcon
                  firstName={form.firstName}
                  lastName={form.lastName}
                  color={form.avatarColor}
                  imageUri={form.photoUri}
                  size={132}
                  style={styles.previewAvatar}
                />

                <Text style={styles.previewName}>
                  {form.firstName || 'New'} {form.lastName || 'Friend'}
                </Text>
                {form.username ? (
                  <Text style={styles.previewHandle}>@{form.username}</Text>
                ) : null}

                <Button
                  label="Try another color"
                  variant="ghost"
                  fullWidth={false}
                  size="sm"
                  leftIcon={ICONS.refresh}
                  iconSize={16}
                  onPress={handleCycleAvatarColor}
                  style={styles.colorButton}
                />
              </View>

              <View style={styles.photoActionsRow}>
                <Button
                  label="Library"
                  variant="outline"
                  fullWidth={false}
                  leftIcon={ICONS.library}
                  iconSize={20}
                  onPress={() => handlePickPhoto('library')}
                  style={styles.photoActionButton}
                />
                <Button
                  label="Camera"
                  variant="outline"
                  fullWidth={false}
                  leftIcon={ICONS.camera}
                  iconSize={20}
                  onPress={() => handlePickPhoto('camera')}
                  style={styles.photoActionButton}
                />
              </View>

              <Button
                label={
                  form.photoUri ? 'Create account' : 'Skip and create account'
                }
                variant="primary"
                loading={submitting}
                onPress={handleCompleteRegistration}
                style={styles.ctaButton}
              />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 44,
    minHeight: 44,
    paddingHorizontal: 0,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: radii.full,
    backgroundColor: colors.border,
  },
  progressSegmentActive: {
    backgroundColor: colors.primary,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  headingBlock: {
    marginBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.xs + 2,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  formSection: {
    gap: spacing.lg,
  },
  step3Section: {
    flex: 1,
    gap: spacing.xl,
  },
  avatarPreviewCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  previewAvatar: {
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  previewName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  previewHandle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  colorButton: {
    marginTop: spacing.md,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  photoActionButton: {
    flex: 1,
  },
  ctaButton: {
    marginTop: spacing.sm,
  },
});
