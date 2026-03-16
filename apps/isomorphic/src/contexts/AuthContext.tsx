'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '@/services/api';
import { login, refresh, logout as apiLogout } from '@/services/authService';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import ChangeTempPassword from '@/app/shared/modal-views/change-temp-password';

interface User {
  user_id: number;
  username: string;
  names: string;
  last_names: string;
  role_name: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  // Returns the raw login response data (may include mustChangePassword)
  login: (username: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  
  const loadUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      setIsAuthenticated(true);
    } catch (error: any) {
      setUser(null);
      setIsAuthenticated(false);
      if (error?.response?.status === 401) {
        try {
          await logoutFunc();
        } catch (logoutErr) {
          console.error('Error while handling unauthorized session', logoutErr);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const { openModal } = useModal();

  useEffect(() => {
    const path = window.location.pathname;
    
    if (!path.startsWith('/auth') && path !== '/signin') {
      loadUser();
    } else {
      setLoading(false); 
    }
  }, []);

  const loginFunc = async (username: string, password: string) => {
    const data = await login(username, password);

    // If the backend requires the user to change a temporary password,
    // open a blocking modal that forces the change before proceeding.
    if (data?.mustChangePassword) {
      // open modal with the ChangeTempPassword view and pass tempToken
      // Use the same overlay/backdrop as the CreateUser modal for visual parity
      openModal?.({ view: <ChangeTempPassword tempToken={data.tempToken} />, size: 'sm', overlayClass: 'bg-black/50 backdrop-blur-sm' });
      return data;
    }

    await loadUser();
    window.location.replace('/');
    return data;
  };

  const logoutFunc = async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error('Error during API logout:', error);
    
    }
    setUser(null);
    setIsAuthenticated(false);
    sessionStorage.clear();
    localStorage.clear();
    window.location.replace('/signin');
  };

  const handleRefresh = async () => {
    try {
      await refresh();
      await loadUser();
    } catch {
      setUser(null);
      setIsAuthenticated(false);
      window.location.replace('/signin');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        login: loginFunc,
        logout: logoutFunc,
        refresh: handleRefresh
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};