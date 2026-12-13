import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { COPY } from '../utils/constants';

export const LoginPage = () => {
  const {
    signIn,
    session,
    emailVerified,
    needsOnboarding,
    isSupabaseConfigured,
    setPendingVerificationEmail
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    if (!emailVerified) return <Navigate to="/verify-email" replace />;
    if (needsOnboarding) return <Navigate to="/onboarding" replace />;
    return <Navigate to="/discover" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const data = await signIn(cleanEmail, password);
      const isVerified = Boolean(data?.user?.email_confirmed_at || data?.user?.confirmed_at);
      if (!isVerified) {
        setPendingVerificationEmail(cleanEmail);
        navigate('/verify-email', { state: { email: cleanEmail } });
        return;
      }
      showToast('Welcome back!', 'success');
      navigate('/discover');
    } catch (err) {
      const msg = (err.message || '').toLowerCase();
      if (msg.includes('email not confirmed')) {
        const cleanEmail = email.trim().toLowerCase();
        setPendingVerificationEmail(cleanEmail);
        showToast('Please verify your email first. You can resend the link below.', 'info');
        navigate('/verify-email', { state: { email: cleanEmail } });
        return;
      }
      showToast(err.message || 'Invalid login credentials.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101014] text-white flex justify-center px-4 py-8 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[300px] bg-[#FF4D79]/20 blur-[130px] rounded-full" />

      <div className="relative z-10 w-full max-w-[400px] flex flex-col justify-between">
        <div>
          <div className="mb-8 flex justify-center">
            <BrandLogo />
          </div>

          <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-6 shadow-card">
            <h1 className="text-2xl font-extrabold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Sign in with your email to continue discovering students.
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                Supabase environment variables are not configured in <code>frontend/.env</code>.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Personal Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF4D79]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#A1A1AA]">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#FF4D79] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF4D79]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Sign In <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-[#A1A1AA]">
              New to MatchMe - Up?{' '}
              <Link to="/signup" className="text-[#FF4D79] font-semibold hover:underline">
                Create account
              </Link>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-[#A1A1AA] leading-relaxed px-2">
          {COPY.UNOFFICIAL_DISCLAIMER}
        </p>
      </div>
    </div>
  );
};
