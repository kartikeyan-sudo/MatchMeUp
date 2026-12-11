import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, LogOut, Mail, MailCheck, RefreshCw } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const VerifyEmailPage = () => {
  const {
    authUser,
    emailVerified,
    needsOnboarding,
    pendingVerificationEmail,
    resendVerification,
    refreshAuthUser,
    signOut
  } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail = authUser?.email || location.state?.email || pendingVerificationEmail || '';
  const [manualEmail, setManualEmail] = useState(initialEmail);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);

  if (emailVerified) {
    return <Navigate to={needsOnboarding ? '/onboarding' : '/discover'} replace />;
  }

  const targetEmail = (authUser?.email || location.state?.email || pendingVerificationEmail || manualEmail).trim();

  const handleCheck = async () => {
    setChecking(true);
    try {
      const updatedUser = await refreshAuthUser();
      if (updatedUser?.email_confirmed_at || updatedUser?.confirmed_at) {
        showToast('Email verified! Complete your profile to start swiping.', 'success');
        navigate('/onboarding');
      } else {
        showToast('Not verified yet. Please click the link sent to your inbox.', 'info');
      }
    } catch (err) {
      showToast(err.message || 'Could not refresh verification status.', 'error');
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (!targetEmail) {
      showToast('Please enter your email address first.', 'error');
      return;
    }
    setResending(true);
    try {
      await resendVerification(targetEmail);
      showToast('Verification email resent! Please check your inbox.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend verification email.', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101014] text-white flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-[400px] rounded-3xl bg-[#1C1C24] border border-white/10 p-6 text-center shadow-card">
        <div className="mb-6 flex justify-center">
          <BrandLogo compact />
        </div>

        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF4D79]/15 border border-[#FF4D79]/30 flex items-center justify-center mb-4">
          <MailCheck className="w-7 h-7 text-[#FF4D79]" />
        </div>

        <h1 className="text-2xl font-extrabold">Verify your email</h1>
        <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">
          We sent a confirmation link to{' '}
          <span className="text-white font-semibold">{targetEmail || 'your email address'}</span>.
          Verify your email to activate your MatchMe - Up profile.
        </p>

        {!authUser && !location.state?.email && !pendingVerificationEmail && (
          <div className="mt-4 relative text-left">
            <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={manualEmail}
              onChange={(e) => setManualEmail(e.target.value)}
              placeholder="Enter your signup email"
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF4D79]"
            />
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          {authUser ? (
            <button
              type="button"
              disabled={checking}
              onClick={handleCheck}
              className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
            >
              {checking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              I’ve Verified — Continue
            </button>
          ) : (
            <Link
              to="/login"
              className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
            >
              Go to Sign In
            </Link>
          )}

          <button
            type="button"
            disabled={resending || !targetEmail}
            onClick={handleResend}
            className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {resending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Resend Verification Email
          </button>

          {authUser && (
            <button
              type="button"
              onClick={signOut}
              className="mt-1 inline-flex items-center justify-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out and use another email
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
