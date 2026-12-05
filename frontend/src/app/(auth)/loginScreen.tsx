import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/api';
import { Button, LoginInput, UserIcon } from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { globalStyles } from '@/styles/globalStyles';
import { colors, radii, spacing } from '@/styles/theme';
import { APP_LOGO, ICONS } from '@/utils/icons';

interface LoginErrors {
  identifier?: string;
  password?: string;
}

export default function LoginScreen() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = identifier.trim().length > 0 && password.length > 0;

  const handleLogin = async () => {
    const nextErrors: LoginErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = 'Enter your username or email.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    setErrors(nextErrors);
    setServerError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login(identifier, password);
      router.replace('/(tabs)/exploreScreen');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'VALIDATION_ERROR' && error.details?.length) {
          const fieldErrors: LoginErrors = {};
          for (const detail of error.details) {
            if (detail.path === 'login') {
              fieldErrors.identifier = detail.message;
            } else if (detail.path === 'password') {
              fieldErrors.password = detail.message;
            }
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
        setServerError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <KeyboardAvoidingView
        style={globalStyles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Floating avatars cluster */}
          <View style={styles.avatarCluster}>
            <UserIcon
              initials="LP"
              color="magenta"
              size={46}
              style={[styles.floatingAvatar, styles.avatarLP]}
            />
            <UserIcon
              initials="PP"
              color="blue"
              size={52}
              style={[styles.floatingAvatar, styles.avatarPP]}
            />
            <UserIcon
              initials="MC"
              color="purple"
              size={58}
              style={[styles.floatingAvatar, styles.avatarMC]}
            />
            <UserIcon
              initials="KM"
              color="slate"
              size={48}
              style={[styles.floatingAvatar, styles.avatarKM]}
            />
            <UserIcon
              initials="SG"
              color="orange"
              size={44}
              style={[styles.floatingAvatar, styles.avatarSG]}
            />
          </View>

          {/* Brand logo + wordmark */}
          <View style={styles.brandRow}>
            <Image
              source={APP_LOGO}
              style={styles.logo}
              resizeMode="cover"
              accessibilityLabel="Friends logo"
            />
            <Text style={styles.brandName}>Friends</Text>
          </View>

          {/* Headline */}
          <View style={styles.headlineBlock}>
            <Text style={styles.headline}>Meet people who get you.</Text>
            <Text style={styles.subtitle}>
              Find friends with your interests, match, and start chatting in
              seconds.
            </Text>
          </View>

          {/* Login form */}
          <View style={styles.form}>
            <LoginInput
              leftIcon={ICONS.user}
              placeholder="Username or email"
              value={identifier}
              onChangeText={(text) => {
                setIdentifier(text);
                if (serverError) setServerError(null);
                if (errors.identifier) {
                  setErrors((prev) => ({ ...prev, identifier: undefined }));
                }
              }}
              error={errors.identifier}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="next"
              textContentType="username"
            />

            <LoginInput
              leftIcon={ICONS.lock}
              placeholder="Password"
              isPassword
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (serverError) setServerError(null);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              error={errors.password}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              textContentType="password"
            />

            {serverError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{serverError}</Text>
              </View>
            ) : null}

            <Button
              label="Log in"
              variant="primary"
              disabled={!canSubmit}
              loading={submitting}
              onPress={handleLogin}
              style={styles.loginButton}
            />
          </View>

          {/* Sign up prompt */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New here?</Text>
            <Button
              label="Create an account"
              variant="ghost"
              fullWidth={false}
              size="sm"
              onPress={() => router.push('/(auth)/registerScreen')}
              style={styles.createAccountButton}
              textStyle={styles.createAccountText}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  avatarCluster: {
    height: 112,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  floatingAvatar: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarLP: {
    left: '8%',
    top: 38,
  },
  avatarPP: {
    left: '23%',
    top: 6,
  },
  avatarMC: {
    top: 26,
  },
  avatarKM: {
    right: '21%',
    top: 8,
  },
  avatarSG: {
    right: '7%',
    top: 44,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: radii.input,
  },
  brandName: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  headlineBlock: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  headline: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    gap: spacing.md,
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
    lineHeight: 18,
  },
  loginButton: {
    marginTop: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  footerText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  createAccountButton: {
    paddingHorizontal: spacing.xs,
    minHeight: 40,
  },
  createAccountText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
