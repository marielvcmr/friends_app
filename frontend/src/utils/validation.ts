import { MAX_BIO_LENGTH, MAX_INTERESTS, MIN_INTERESTS } from './interests';

const USERNAME_REGEX = /^[a-z0-9._]{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[A-Za-zÀ-ÿ]{2,15}$/;
const PASSWORD_SPECIAL_REGEX = /[.#$*]/;

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

export function validateUsername(value: string): string | undefined {
  const normalized = normalizeUsername(value);
  if (!normalized) return 'Username is required.';
  if (!USERNAME_REGEX.test(normalized)) {
    return '3–20 characters: lowercase letters, numbers, dots and underscores.';
  }
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const normalized = normalizeEmail(value);
  if (!normalized) return 'Email is required.';
  if (!EMAIL_REGEX.test(normalized)) {
    return 'Enter a valid email address.';
  }
  return undefined;
}

export function validatePassword(value: string): string | undefined {
  if (!value) return 'Password is required.';
  if (value.length < 8 || value.length > 20) {
    return 'Password must be 8–20 characters long.';
  }
  if (
    !/[A-Z]/.test(value) ||
    !/[a-z]/.test(value) ||
    !/[0-9]/.test(value) ||
    !PASSWORD_SPECIAL_REGEX.test(value)
  ) {
    return 'Include uppercase, lowercase, a number, and one of . # $ *';
  }
  return undefined;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string | undefined {
  if (!confirmPassword) return 'Please confirm your password.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return undefined;
}

export function validateName(value: string, fieldName: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${fieldName} is required.`;
  if (!NAME_REGEX.test(trimmed)) {
    return `${fieldName} must be 2–15 letters only.`;
  }
  return undefined;
}

export function formatBirthDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function birthDateToISO(mmddyyyy: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(mmddyyyy.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${match[3]}-${match[1]}-${match[2]}`;
}

export function isoToBirthDateDisplay(isoDate?: string | null): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return '';
  return `${match[2]}/${match[3]}/${match[1]}`;
}

export function validateBirthDate(mmddyyyy: string): string | undefined {
  if (!mmddyyyy.trim()) return 'Birth date is required.';
  const iso = birthDateToISO(mmddyyyy);
  if (!iso) return 'Enter a valid date in MM/DD/YYYY format.';

  const [year, month, day] = iso.split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }

  if (age < 18) return 'You must be at least 18 years old.';
  return undefined;
}

export function validateBio(value: string): string | undefined {
  if (value.length > MAX_BIO_LENGTH) {
    return `Bio must be at most ${MAX_BIO_LENGTH} characters.`;
  }
  return undefined;
}

export function validateInterests(selected: string[]): string | undefined {
  if (selected.length < MIN_INTERESTS) {
    return `Select at least ${MIN_INTERESTS} interests.`;
  }
  if (selected.length > MAX_INTERESTS) {
    return `Select at most ${MAX_INTERESTS} interests.`;
  }
  return undefined;
}
