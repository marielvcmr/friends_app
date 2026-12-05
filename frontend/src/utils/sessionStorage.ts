import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_STORAGE_KEY = 'friends_auth_token';

let cachedToken: string | null = null;

export function getCachedAuthToken(): string | null {
  return cachedToken;
}

export async function loadAuthToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      const token =
        typeof window !== 'undefined'
          ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
          : null;
      cachedToken = token;
      return token;
    }

    const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
    cachedToken = token;
    return token;
  } catch {
    cachedToken = null;
    return null;
  }
}

export async function saveAuthToken(token: string): Promise<void> {
  cachedToken = token;
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      }
      return;
    }
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
  } catch {
    // Keep token in memory if secure persistence fails in a restricted runtime.
  }
}

export async function clearAuthToken(): Promise<void> {
  cachedToken = null;
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup errors on logout.
  }
}
