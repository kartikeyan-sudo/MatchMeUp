import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { supabase } from '../services/supabaseClient';

// Deduplicates one-time token exchanges across React StrictMode double-mounts.
const inflightCallbacks = new Map();

const runOncePerKey = (key, fn) => {
  if (!inflightCallbacks.has(key)) {
    const promise = Promise.resolve()
      .then(fn)
      .catch((err) => {
        inflightCallbacks.delete(key);
        throw err;
      });
    inflightCallbacks.set(key, promise);
  }
  return inflightCallbacks.get(key);
};

export const AuthCallbackPage = () => {
  const { loading, session, emailVerified, needsOnboarding, refreshAuthUser } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [exchanging, setExchanging] = useState(true);
  const [callbackError, setCallbackError] = useState('');
  const [callbackType, setCallbackType] = useState('');

  useEffect(() => {
    let active = true;

    const handleCallback = async () => {
      const searchParams = new URLSearchParams(location.search);
      const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));

      const urlError =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error');

      if (urlError) {
        if (active) {
          setCallbackError(urlError.replace(/\+/g, ' '));
          setExchanging(false);
        }
        return;
      }

      const tokenHash = searchParams.get('token_hash');
      const type = searchParams.get('type') || 'signup';
      const code = searchParams.get('code');

      if (tokenHash || code) {
        if (!supabase) {
          if (active) {
            setCallbackError('Supabase client is not configured.');
            setExchanging(false);
          }
          return;
        }

        try {
          if (tokenHash) {
            await runOncePerKey(`otp:${type}:${tokenHash}`, async () => {
              const { error } = await supabase.auth.verifyOtp({
                token_hash: tokenHash,
                type
              });
              if (error) throw error;
            });
          } else if (code) {
            await runOncePerKey(`code:${code}`, async () => {
              const { error } = await supabase.auth.exchangeCodeForSession(code);
              if (error) throw error;
            });
          }

          await refreshAuthUser();

          if (!active) return;

          setCallbackType(type);
          if (type === 'recovery') {
            navigate('/reset-password', { replace: true });
            return;
          }
          showToast('Email verified! Welcome to MatchMe - Up.', 'success');
          setExchanging(false);
        } catch (err) {
          if (!active) return;
          setCallbackError(
            err?.message || 'This verification link is invalid or has expired. Please request a new one.'
          );
          setExchanging(false);
        }
        return;
      }

      if (hashParams.get('access_token') && supabase) {
        try {
          await refreshAuthUser();
        } catch (_err) {
          // handled by session check below
        }
      }

      if (active) {
        setExchanging(false);
      }
    };

    handleCallback();

    return () => {
      active = false;
    };
  }, [location.search, location.hash, navigate, refreshAuthUser, showToast]);

  useEffect(() => {
    if (loading || exchanging || callbackError) return;
    if (callbackType === 'recovery') return;

    if (!session) {
      navigate('/login', { replace: true });
      return;
    }
    if (!emailVerified) {
      navigate('/verify-email', { replace: true });
      return;
    }
    if (needsOnboarding) {
      navigate('/onboarding', { replace: true });
      return;
    }
    navigate('/discover', { replace: true });
  }, [loading, exchanging, callbackError, callbackType, session, emailVerified, needsOnboarding, navigate]);

  if (callbackError) {
    return (
      <div className="min-h-screen bg-[#101014] text-white flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[400px] rounded-3xl bg-[#1C1C24] border border-white/10 p-6 text-center shadow-card">
          <div className="mb-6 flex justify-center">
            <BrandLogo compact />
          </div>

          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-4">
            <AlertTriangle className="w-7 h-7 text-amber-400" />
          </div>

          <h1 className="text-2xl font-extrabold">Verification link failed</h1>
          <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">{callbackError}</p>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to="/verify-email"
              className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
            >
              <RefreshCw className="w-4 h-4" />
              Request New Verification Link
            </Link>
            <Link
              to="/login"
              className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#101014] flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 rounded-2xl gradient-primary animate-pulse shadow-glow" />
      <p className="text-sm text-[#A1A1AA]">Verifying your email &amp; session...</p>
    </div>
  );
};
