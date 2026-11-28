import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, UserPermissions } from '../types';
import { fetchUsers } from '../services/api';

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

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // CRITICAL REQUIREMENT: User & permissions stored strictly in React state, not localStorage
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const login = async (username: string, password = ''): Promise<{ success: boolean; message: string }> => {
    setIsLoading(true);
    try {
      const users = await fetchUsers();
      if (!users || users.length === 0) {
        setIsLoading(false);
        return {
          success: false,
          message: 'Unable to load user accounts from Google Sheet. Please check backend connection.',
        };
      }

      const trimmedUser = username.trim().toLowerCase();
      const enteredPass = String(password || '').trim();

      const matched = users.find((u) => {
        const uName = String(u.username || '').trim().toLowerCase();
        const uPass = String(u.password || '').trim();
        return uName === trimmedUser && (!uPass || uPass === enteredPass);
      });

      if (matched) {
        setUser(matched);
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

  const loginAsUser = (userObj: User) => {
    setUser(userObj);
  };

  const logout = () => {
    setUser(null);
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
