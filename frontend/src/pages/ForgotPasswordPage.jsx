import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const ForgotPasswordPage = () => {
  const { resetPassword } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
      showToast('Password reset link sent!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not send reset email.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101014] text-white flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-[400px] rounded-3xl bg-[#1C1C24] border border-white/10 p-6 shadow-card">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>

        <h1 className="text-2xl font-extrabold">Reset password</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Enter your email and we’ll send a password reset link.
        </p>

        {sent ? (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200">
            Check your inbox for a password reset link from Supabase Auth.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Send Reset Link
            </button>
          </form>
        )}

        <Link
          to="/login"
          className="mt-5 inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
};
