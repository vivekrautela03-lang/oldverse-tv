'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { studioApi, SafeUser } from '../lib/api';

interface StudioAuthContextType {
  user: SafeUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const StudioAuthContext = createContext<StudioAuthContextType>({
  user: null,
  loading: true,
  isAuthenticated: false,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {}
});

const ALLOWED_STUDIO_ROLES = new Set(['ADMIN', 'OWNER']);
const SOLE_ADMIN_EMAIL = 'vivekrautela03@gmail.com';

const isAuthorizedStudioAdmin = (u: SafeUser | null | undefined): boolean =>
  Boolean(u && ALLOWED_STUDIO_ROLES.has(u.role) && u.email.trim().toLowerCase() === SOLE_ADMIN_EMAIL);

export const StudioAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await studioApi.getMe();
      if (res?.user && isAuthorizedStudioAdmin(res.user)) {
        setUser(res.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await studioApi.login({ email, password });
    if (res.user) {
      setUser(res.user);
    }
  };

  const logout = async () => {
    try {
      await studioApi.logout();
    } finally {
      setUser(null);
    }
  };

  return (
    <StudioAuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser
      }}
    >
      {children}
    </StudioAuthContext.Provider>
  );
};

export const useStudioAuth = () => useContext(StudioAuthContext);
