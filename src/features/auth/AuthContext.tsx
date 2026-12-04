/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import {
  fetchProfileWithSubscription,
  signOutCurrentUser,
} from '@/services/auth.service';
import type { Profile, Subscription } from '@/types/domain.types';

interface AuthContextValue {
  isConfigured: boolean;
  isLoading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  activeSubscription: Subscription | null;
  isAdmin: boolean;
  isPremium: boolean;
  isEmailVerified: boolean;
  authError: string | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeSubscription, setActiveSubscription] = useState<Subscription | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadUserContext = useCallback(async (userId: string) => {
    try {
      setAuthError(null);
      const { profile: nextProfile, activeSubscription: nextSub } =
        await fetchProfileWithSubscription(userId);
      setProfile(nextProfile);
      setActiveSubscription(nextSub);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Failed to load profile.');
    }
  }, []);

  const userId = session?.user?.id ?? null;

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    await loadUserContext(userId);
  }, [userId, loadUserContext]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          setAuthError(error.message);
          setIsLoading(false);
          return;
        }
        setSession(data.session);
        if (data.session?.user?.id) {
          await loadUserContext(data.session.user.id);
        }
        if (isMounted) setIsLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setAuthError(err instanceof Error ? err.message : 'Unable to restore session.');
        setIsLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      if (nextSession?.user?.id) {
        void loadUserContext(nextSession.user.id);
      } else {
        setProfile(null);
        setActiveSubscription(null);
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext]);

  const signOut = useCallback(async () => {
    await signOutCurrentUser();
    setSession(null);
    setProfile(null);
    setActiveSubscription(null);
  }, []);

  const user = session?.user ?? null;
  const isAdmin = profile?.role === 'admin';
  const isPremium = Boolean(activeSubscription && activeSubscription.status === 'active');
  const isEmailVerified = Boolean(user?.email_confirmed_at);

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        isLoading,
        session,
        user,
        profile,
        activeSubscription,
        isAdmin,
        isPremium,
        isEmailVerified,
        authError,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
