'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi, SafeUser, ApiError, UpdateProfilePayload } from '../lib/api';

interface AuthContextType {
  user: SafeUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  refreshUser: () => Promise<SafeUser | null>;
  login: (credentials: { email: string; password: string }) => Promise<SafeUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: string | UpdateProfilePayload) => Promise<SafeUser>;
  setUser: (user: SafeUser | null) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,
  refreshUser: async () => null,
  login: async () => { throw new Error('AuthContext not initialized'); },
  logout: async () => {},
  updateProfile: async () => { throw new Error('AuthContext not initialized'); },
  setUser: () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Strictly verifies authentication against server endpoint GET /api/v1/auth/me
   * Never relies on localStorage or a client-side boolean flag.
   */
  const refreshUser = useCallback(async (): Promise<SafeUser | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await authApi.me();
      setUser(res.user);
      return res.user;
    } catch (err: unknown) {
      setUser(null);
      const apiErr = err as ApiError;
      if (apiErr.error !== 'UNAUTHORIZED' && apiErr.error !== 'SESSION_EXPIRED') {
        setError(apiErr.message || 'Failed to authenticate session.');
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (credentials: { email: string; password: string }): Promise<SafeUser> => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.login(credentials);
      setUser(res.user);
      return res.user;
    } catch (err: unknown) {
      setUser(null);
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Login failed.');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      try {
        if (typeof window !== 'undefined' && localStorage.getItem('oldverse_remember_me') !== 'true') {
          localStorage.removeItem('oldverse_saved_email');
          localStorage.removeItem('oldverse_remember_me');
        }
      } catch {
        // Safe fallback
      }
      window.location.href = '/';
    }
  }, []);

  const updateProfile = useCallback(async (payload: string | UpdateProfilePayload): Promise<SafeUser> => {
    setError(null);
    try {
      const normalizedPayload: UpdateProfilePayload =
        typeof payload === 'string' ? { fullName: payload } : payload;
      const res = await authApi.updateProfile(normalizedPayload);
      setUser(res.user);
      return res.user;
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to update profile.');
      throw err;
    }
  }, []);

  // Check GET /api/v1/auth/me on initial application startup
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        error,
        refreshUser,
        login,
        logout,
        updateProfile,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
