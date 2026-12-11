import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const ResetPasswordPage = () => {
  const { updatePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      showToast('Password updated successfully!', 'success');
      navigate('/discover');
    } catch (err) {
      showToast(err.message || 'Could not update password.', 'error');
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
        <h1 className="text-2xl font-extrabold">Set a new password</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Choose a strong password for your MatchMe - Up account.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="relative">
            <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password"
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
};
