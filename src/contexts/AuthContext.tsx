import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'employee';
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, expectedRole?: 'admin' | 'employee') => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const checkInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await loadUserData(session.user.id);
        }
      } finally {
        setLoading(false);
      }
    };

    checkInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        loadUserData(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadUserData = async (userId: string) => {
    try {
      // Get profile
      const { data: profile, error: profileError } = await (supabase
        .from('profiles' as any)
        .select('full_name')
        .eq('user_id', userId)
        .maybeSingle() as any);

      if (profileError) throw profileError;

      // Get role
      const { data: roleData, error: roleError } = await (supabase
        .from('user_roles' as any)
        .select('role')
        .eq('user_id', userId)
        .maybeSingle() as any);

      if (roleError) throw roleError;

      if (profile && roleData) {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        
        setUser({
          id: userId,
          name: profile.full_name,
          email: authUser?.email || '',
          role: roleData.role as 'admin' | 'employee',
        });
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      setUser(null); // Ensure user is null on error
    }
  };

  const login = async (email: string, password: string, expectedRole?: 'admin' | 'employee'): Promise<boolean> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        // Get user role
        const { data: roleData, error: roleError } = await (supabase
          .from('user_roles' as any)
          .select('role')
          .eq('user_id', data.user.id)
          .maybeSingle() as any);

        if (roleError) throw roleError;

        // If expectedRole is provided, verify it matches
        if (expectedRole && roleData?.role !== expectedRole) {
          await supabase.auth.signOut();
          return false;
        }

        await loadUserData(data.user.id);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user && !loading, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
