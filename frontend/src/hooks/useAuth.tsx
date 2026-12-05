import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getMeApi,
  loginApi,
  registerApi,
  type AuthResponse,
  type PrivateUser,
  type RegisterPayload,
} from '@/api';
import {
  clearAuthToken,
  loadAuthToken,
  saveAuthToken,
} from '@/utils/sessionStorage';

interface AuthContextValue {
  user: PrivateUser | null;
  token: string | null;
  isHydrating: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<AuthResponse>;
  register: (payload: RegisterPayload) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<PrivateUser | null>;
  setCurrentUser: (nextUser: PrivateUser) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PrivateUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const storedToken = await loadAuthToken();
        if (!storedToken) {
          if (active) {
            setToken(null);
            setUser(null);
          }
          return;
        }

        const { user: currentUser } = await getMeApi(storedToken);
        if (active) {
          setToken(storedToken);
          setUser(currentUser);
        }
      } catch {
        await clearAuthToken();
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }

    hydrate();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthResponse> => {
      const response = await loginApi({
        login: identifier.trim().toLowerCase(),
        password,
      });
      await saveAuthToken(response.token);
      setToken(response.token);
      setUser(response.user);
      return response;
    },
    []
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthResponse> => {
      const response = await registerApi(payload);
      await saveAuthToken(response.token);
      setToken(response.token);
      setUser(response.user);
      return response;
    },
    []
  );

  const logout = useCallback(async () => {
    await clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async (): Promise<PrivateUser | null> => {
    if (!token) return null;
    try {
      const { user: currentUser } = await getMeApi(token);
      setUser(currentUser);
      return currentUser;
    } catch {
      await clearAuthToken();
      setToken(null);
      setUser(null);
      return null;
    }
  }, [token]);

  const setCurrentUser = useCallback((nextUser: PrivateUser) => {
    setUser(nextUser);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isHydrating,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      refreshMe,
      setCurrentUser,
    }),
    [user, token, isHydrating, login, register, logout, refreshMe, setCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
