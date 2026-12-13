import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { COPY } from '../utils/constants';

export const SignupPage = () => {
  const { signUp, session, emailVerified, setPendingVerificationEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isOver18, setIsOver18] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    return <Navigate to={emailVerified ? '/onboarding' : '/verify-email'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isOver18) {
      showToast('You must confirm that you are 18 years or older.', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters long.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const data = await signUp(cleanEmail, password);
      if (
        data?.user &&
        (data.user.emailVerified || data.user.email_confirmed_at || data.user.confirmed_at)
      ) {
        showToast('Account created! Let’s build your profile.', 'success');
        navigate('/onboarding');
      } else {
        showToast('Verification link sent to your email!', 'success');
        navigate('/verify-email', { state: { email: cleanEmail } });
      }
    } catch (err) {
      if (err.code === 'EMAIL_PENDING_VERIFICATION') {
        const cleanEmail = email.trim().toLowerCase();
        setPendingVerificationEmail(cleanEmail);
        showToast(err.message || 'Account pending verification.', 'info');
        navigate('/verify-email', { state: { email: cleanEmail } });
        return;
      }
      showToast(err.message || 'Sign up failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101014] text-white flex justify-center px-4 py-8 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[300px] bg-[#A855F7]/20 blur-[130px] rounded-full" />

      <div className="relative z-10 w-full max-w-[400px] flex flex-col justify-between">
        <div>
          <div className="mb-7 flex justify-center">
            <BrandLogo />
          </div>

          <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-6 shadow-card">
            <h1 className="text-2xl font-extrabold tracking-tight">Join MatchMe - Up</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Use your personal email address—no university email required.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                    placeholder="alex@gmail.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF4D79]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF4D79]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF4D79]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#101014] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOver18}
                  onChange={(e) => setIsOver18(e.target.checked)}
                  className="mt-0.5 accent-[#FF4D79] w-4 h-4"
                />
                <span className="text-xs text-zinc-300 leading-relaxed">
                  I confirm that I am <strong className="text-white">18 years or older</strong> and understand that MatchMe - Up is an unofficial student app.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Create Account <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 flex items-center gap-2 text-xs text-[#A1A1AA] justify-center">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Email verification required before profile activation</span>
            </div>

            <p className="mt-5 text-center text-sm text-[#A1A1AA]">
              Already have an account?{' '}
              <Link to="/login" className="text-[#FF4D79] font-semibold hover:underline">
                Sign in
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
