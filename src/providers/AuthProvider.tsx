"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { getGhostID } from '@/utils/ghostStorage';

interface User {
  id: string;
  username: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  sendOtp: (email: string) => Promise<any>;
  verifyOtp: (email: string, code: string) => Promise<any>;
  logout: () => Promise<void>;
  updateProfile: (username: string) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Load user from local storage (or validate token) on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('access_token');
      const userData = localStorage.getItem('user_data');
      
      if (token && userData) {
        try {
          setUser(JSON.parse(userData));
        } catch (e) {
          console.error("Failed to parse user data", e);
          localStorage.removeItem('access_token');
          localStorage.removeItem('user_data');
        }
      }
      
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const sendOtp = async (email: string) => {
    const response = await api.sendOtp(email);
    
    // If backend provides a ghost_id (either existing or provisioned for new user), 
    // save it locally so verifyOtp can use it.
    if (response.ghost_id) {
       const { saveGhostID } = await import('@/utils/ghostStorage');
       await saveGhostID(response.ghost_id);
    }
    
    return response;
  };

  const verifyOtp = async (email: string, code: string) => {
    const ghostId = await getGhostID();
    if (!ghostId) throw new Error("Ghost ID not initialized");
    
    const response = await api.verifyOtp(email, code, ghostId);
    
    if (response.tokens) {
      localStorage.setItem('access_token', response.tokens.access);
      localStorage.setItem('refresh_token', response.tokens.refresh);
    }
    
    if (response.user) {
      localStorage.setItem('user_data', JSON.stringify(response.user));
      setUser(response.user);
      
      // MIRROR: If the backend successfully matched/migrated an existing Ghost Profile,
      // update our local storage to match that authoritative ID.
      // BUT: If there is a merge conflict, we WAIT until the user decides.
      if (response.user.ghost_id && !response.has_conflict) {
        const { saveGhostID } = await import('@/utils/ghostStorage');
        await saveGhostID(response.user.ghost_id);
      }
    }
    
    return response;
  };

  const logout = async () => {
    const refresh = localStorage.getItem('refresh_token');
    
    // Attempt backend logout but don't block UI on it
    if (refresh) {
      try {
        await api.logout(refresh);
      } catch (e) {
        console.error("Logout API failed, forcing local cleanup", e);
      }
    }
    
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_data');
    
    // Clear Ghost ID so user gets a fresh anonymous identity
    const { clearGhostID } = await import('@/utils/ghostStorage');
    await clearGhostID();
    
    setUser(null);
    router.push('/');
  };

  const updateProfile = async (username: string) => {
    const updatedUser = await api.updateProfile({ username });
    // User data is returned, update state and local storage
    // Ensure we preserve other fields if partial response, though api returns full user typically
    const newUser = { ...user!, ...updatedUser };
    setUser(newUser);
    localStorage.setItem('user_data', JSON.stringify(newUser));
    return newUser;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, sendOtp, verifyOtp, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
