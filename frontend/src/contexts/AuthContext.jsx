import React, { createContext, useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { api } from '../services/api';

const PENDING_VERIFICATION_EMAIL_KEY = 'matchme_pending_verification_email';

const readPendingEmail = () => {
  try {
    return window.sessionStorage.getItem(PENDING_VERIFICATION_EMAIL_KEY) || '';
  } catch (_err) {
    return '';
  }
};

const writePendingEmail = (email) => {
  try {
    if (email) {
      window.sessionStorage.setItem(PENDING_VERIFICATION_EMAIL_KEY, email);
    } else {
      window.sessionStorage.removeItem(PENDING_VERIFICATION_EMAIL_KEY);
    }
  } catch (_err) {
    // ignore storage errors in restricted contexts
  }
};

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [pendingVerificationEmail, setPendingVerificationEmailState] = useState(readPendingEmail);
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

  const setPendingVerificationEmail = useCallback((email) => {
    const clean = String(email || '').trim().toLowerCase();
    writePendingEmail(clean);
    setPendingVerificationEmailState(clean);
  }, []);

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
        if (newSession.user.email_confirmed_at || newSession.user.confirmed_at) {
          setPendingVerificationEmail('');
        }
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
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const redirectTo = `${window.location.origin}/auth/callback`;
    const data = await api.authSignup({
      email: normalizedEmail,
      password,
      redirectTo
    });
    if (!data?.user?.emailVerified) {
      setPendingVerificationEmail(normalizedEmail);
    } else {
      setPendingVerificationEmail('');
    }
    return data;
  };

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data?.user) {
      if (data.user.email_confirmed_at || data.user.confirmed_at) {
        setPendingVerificationEmail('');
      }
      await refreshMe(data.user);
    }
    return data;
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setPendingVerificationEmail('');
    setSession(null);
    setAuthUser(null);
    setProfile(null);
    setNeedsOnboarding(false);
    setIsAdmin(false);
  };

  const resendVerification = async (email) => {
    const targetEmail = String(
      email || authUser?.email || pendingVerificationEmail || ''
    )
      .trim()
      .toLowerCase();
    if (!targetEmail) {
      throw new Error('Please enter your email address so we can resend the verification link.');
    }
    const redirectTo = `${window.location.origin}/auth/callback`;
    const data = await api.resendVerification({
      email: targetEmail,
      redirectTo
    });
    setPendingVerificationEmail(targetEmail);
    return data;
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
    const [{ data: sessionData }, { data, error }] = await Promise.all([
      supabase.auth.getSession(),
      supabase.auth.getUser()
    ]);
    if (error) throw error;
    if (sessionData?.session) {
      setSession(sessionData.session);
    }
    setAuthUser(data.user || null);
    if (data.user) {
      if (data.user.email_confirmed_at || data.user.confirmed_at) {
        setPendingVerificationEmail('');
      }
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
        pendingVerificationEmail,
        setPendingVerificationEmail,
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
