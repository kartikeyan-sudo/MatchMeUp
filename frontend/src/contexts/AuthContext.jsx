import React, { createContext, useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { api } from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [dailyLikes, setDailyLikes] = useState({
    likes_used: 0,
    likes_remaining: 5,
    daily_limit: 5,
    limit_reached: false
  });
  const [isAdmin, setIsAdmin] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);

  const emailVerified = Boolean(authUser?.email_confirmed_at || authUser?.confirmed_at);

  const refreshMe = useCallback(async (currentUser) => {
    const targetUser = currentUser || authUser;
    if (!targetUser || !(targetUser.email_confirmed_at || targetUser.confirmed_at)) {
      setProfile(null);
      setNeedsOnboarding(false);
      setIsAdmin(false);
      return null;
    }

    try {
      const meData = await api.getMe();
      setProfile(meData.user || null);
      setNeedsOnboarding(Boolean(meData.needsOnboarding));
      setIsAdmin(Boolean(meData.auth?.isAdmin));
      if (meData.dailyLikes) {
        setDailyLikes(meData.dailyLikes);
      }
      return meData;
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsOnboarding(false);
      }
      return null;
    }
  }, [authUser]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let mounted = true;

    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        const currentSession = data?.session || null;
        setSession(currentSession);
        setAuthUser(currentSession?.user || null);
        if (currentSession?.user) {
          await refreshMe(currentSession.user);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    init();

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession || null);
      setAuthUser(newSession?.user || null);
      if (newSession?.user) {
        await refreshMe(newSession.user);
      } else {
        setProfile(null);
        setNeedsOnboarding(false);
        setIsAdmin(false);
        setDailyLikes({ likes_used: 0, likes_remaining: 5, daily_limit: 5, limit_reached: false });
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.subscription?.unsubscribe();
    };
  }, []);

  const signUp = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo }
    });
    if (error) throw error;
    return data;
  };

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data?.user) {
      await refreshMe(data.user);
    }
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setAuthUser(null);
    setProfile(null);
    setNeedsOnboarding(false);
    setIsAdmin(false);
  };

  const resendVerification = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email || authUser?.email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
    });
    if (error) throw error;
  };

  const resetPassword = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const refreshAuthUser = async () => {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    setAuthUser(data.user || null);
    if (data.user) {
      await refreshMe(data.user);
    }
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        authUser,
        emailVerified,
        profile,
        setProfile,
        dailyLikes,
        setDailyLikes,
        isAdmin,
        needsOnboarding,
        setNeedsOnboarding,
        loading,
        isSupabaseConfigured,
        signUp,
        signIn,
        signOut,
        resendVerification,
        resetPassword,
        updatePassword,
        refreshMe,
        refreshAuthUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
