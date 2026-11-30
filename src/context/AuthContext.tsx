import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, UserPermissions } from '../types';
import { fetchUsers, getBaseUrl } from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password?: string) => Promise<{ success: boolean; message: string }>;
  loginAsUser: (userObj: User) => void;
  logout: () => void;
  hasPermission: (permissionKey: keyof UserPermissions) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const SESSION_KEY = 'travel_fms_session';
const SESSION_DURATION = 8 * 60 * 60 * 1000;

function restoreSession(): User | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (session?.expiresAt > Date.now() && session.backend === getBaseUrl()
      && typeof session.user?.username === 'string' && typeof session.user?.role === 'string') {
      const { username, role, firmName, permissions } = session.user;
      return { username, role, firmName, permissions };
    }
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be unavailable in some browser contexts.
  }
  return null;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(restoreSession);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const loginAsUser = ({ username, role, firmName, permissions }: User) => {
    const profile = { username, role, firmName, permissions };
    setUser(profile);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        user: profile, backend: getBaseUrl(), expiresAt: Date.now() + SESSION_DURATION,
      }));
    } catch {
      // Keep the current sign-in working when storage is blocked.
    }
  };

  const login = async (username: string, password = ''): Promise<{ success: boolean; message: string }> => {
    setIsLoading(true);
    try {
      const trimmedUser = username.trim().toLowerCase();
      const users = await fetchUsers(trimmedUser);
      if (!users || users.length === 0) {
        setIsLoading(false);
        return {
          success: false,
          message: 'Invalid username or password',
        };
      }

      const enteredPass = String(password || '').trim();

      const matched = users.find((u) => {
        const uName = String(u.username || '').trim().toLowerCase();
        const uPass = String(u.password || '').trim();
        return uName === trimmedUser && (!uPass || uPass === enteredPass);
      });

      if (matched) {
        loginAsUser(matched);
        setIsLoading(false);
        return { success: true, message: `Welcome back, ${matched.username}!` };
      }

      setIsLoading(false);
      return { success: false, message: 'Invalid username or password' };
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, message: err?.message || 'Login failed' };
    }
  };

  const logout = () => {
    setUser(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Storage can be unavailable in some browser contexts.
    }
  };

  const hasPermission = (permissionKey: keyof UserPermissions): boolean => {
    if (!user) return false;
    // Super administrator has universal access
    if (user.role && user.role.toLowerCase().includes('admin')) return true;
    return Boolean(user.permissions && user.permissions[permissionKey]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginAsUser,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
