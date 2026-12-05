import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  nativeLanguage: string;
  targetLanguage: string;
  learningLevel: 'beginner' | 'intermediate' | 'advanced';
  onboardingCompleted: boolean;
  dailyGoalMinutes: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<UserProfile>;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmail: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'nativeLanguage'
        | 'targetLanguage'
        | 'learningLevel'
        | 'dailyGoalMinutes'
        | 'onboardingCompleted'
      >
    >
  ) => Promise<UserProfile>;
  apiFetch: <T = unknown>(
    path: string,
    options?: RequestInit
  ) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Store session token strictly in memory (never in localStorage)
  const localTokenRef = useRef<string | null>(null);
  const firebaseUserRef = useRef<FirebaseUser | null>(null);

  const getBearerToken = useCallback(async (): Promise<string | null> => {
    if (localTokenRef.current) {
      return localTokenRef.current;
    }
    if (firebaseUserRef.current) {
      return await firebaseUserRef.current.getIdToken();
    }
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
    return null;
  }, []);

  const apiFetch = useCallback(
    async <T = unknown,>(path: string, options: RequestInit = {}): Promise<T> => {
      const token = await getBearerToken();
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      const response = await fetch(path, {
        ...options,
        headers,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          (data as { error?: string }).error ||
            `Request failed with status ${response.status}`
        );
      }
      return data as T;
    },
    [getBearerToken]
  );

  const syncFirebaseUser = useCallback(async (fbUser: FirebaseUser) => {
    firebaseUserRef.current = fbUser;
    localTokenRef.current = null;
    const token = await fbUser.getIdToken();
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to verify Google sign-in.');
    }
    setUser(data.user as UserProfile);
    return data.user as UserProfile;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      firebaseUserRef.current = fbUser;
      if (fbUser) {
        try {
          await syncFirebaseUser(fbUser);
        } catch (err) {
          console.error('Auth state sync error:', err);
          setUser(null);
        } finally {
          setLoading(false);
        }
      } else {
        if (!localTokenRef.current) {
          setUser(null);
        }
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [syncFirebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      return await syncFirebaseUser(credential.user);
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Google sign-in was cancelled or failed.';
      setAuthError(msg);
      throw new Error(msg);
    }
  }, [syncFirebaseUser]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Invalid credentials.');
        }
        if (auth.currentUser) {
          await signOut(auth).catch(() => {});
        }
        firebaseUserRef.current = null;
        localTokenRef.current = data.token;
        setUser(data.user as UserProfile);
        return data.user as UserProfile;
      } catch (error: unknown) {
        const msg =
          error instanceof Error ? error.message : 'Unable to sign in.';
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ displayName, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Registration failed.');
        }
        if (auth.currentUser) {
          await signOut(auth).catch(() => {});
        }
        firebaseUserRef.current = null;
        localTokenRef.current = data.token;
        setUser(data.user as UserProfile);
        return data.user as UserProfile;
      } catch (error: unknown) {
        const msg =
          error instanceof Error ? error.message : 'Unable to create account.';
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    localTokenRef.current = null;
    firebaseUserRef.current = null;
    setUser(null);
    await signOut(auth).catch(() => {});
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await apiFetch<{ user: UserProfile }>('/api/auth/me');
    setUser(data.user);
  }, [apiFetch]);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'nativeLanguage'
          | 'targetLanguage'
          | 'learningLevel'
          | 'dailyGoalMinutes'
          | 'onboardingCompleted'
        >
      >
    ) => {
      const data = await apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      setUser(data.user);
      return data.user;
    },
    [apiFetch]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        refreshUser,
        updateProfile,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
