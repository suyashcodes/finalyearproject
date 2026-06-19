'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import API from '@/lib/api';
import { supabase } from '@/lib/supabase';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  profile?: {
    department: string;
    year: number;
    skills: string[];
    resumeUrl?: string;
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email?: string, pass?: string) => Promise<void>;
  register: (data?: any) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const publicRoutes = ['/', '/login', '/register'];

  const refreshProfile = async () => {
    try {
      const res = await API.get('/auth/profile');
      setUser(res.data);
    } catch (err) {
      localStorage.removeItem('token');
      setUser(null);
    }
  };

  // Listen to Supabase auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setLoading(true);
      if (session) {
        // Save the Supabase JWT token so Axios can use it
        localStorage.setItem('token', session.access_token);
        
        // Fetch JIT user profile from our backend
        try {
          // Debugging log to see JWT details
          try {
            const debugRes = await API.get('/auth/debug');
            console.log('DEBUG TOKEN DETAILS:', debugRes.data);
          } catch (debugErr) {
            console.error('Failed to get debug token details:', debugErr);
          }

          const res = await API.get('/auth/profile');
          setUser(res.data);
        } catch (err) {
          console.error('Failed to sync profile with backend:', err);
          setUser(null);
          localStorage.removeItem('token');
        }
      } else {
        localStorage.removeItem('token');
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Protect pages
  useEffect(() => {
    if (!loading) {
      const token = localStorage.getItem('token');
      const isPublic = publicRoutes.includes(pathname || '');

      if (!token && !isPublic) {
        router.push('/login');
      } else if (token && (pathname === '/login' || pathname === '/register')) {
        router.push('/dashboard');
      }
    }
  }, [user, pathname, loading]);

  const login = async (email?: string, pass?: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/dashboard',
        },
      });
      if (error) throw error;
    } catch (error) {
      localStorage.removeItem('token');
      setUser(null);
      setLoading(false);
      throw error;
    }
  };

  const register = async (data?: any) => {
    // Both login and signup are unified under Google Sign-In
    await login();
  };

  const logout = async () => {
    setLoading(true);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Error during Supabase signout:', err);
    } finally {
      localStorage.removeItem('token');
      setUser(null);
      setLoading(false);
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
