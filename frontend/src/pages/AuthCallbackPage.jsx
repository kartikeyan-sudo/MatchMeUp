import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const AuthCallbackPage = () => {
  const { loading, session, emailVerified, needsOnboarding } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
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
  }, [loading, session, emailVerified, needsOnboarding, navigate]);

  return (
    <div className="min-h-screen bg-[#101014] flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 rounded-2xl gradient-primary animate-pulse shadow-glow" />
      <p className="text-sm text-[#A1A1AA]">Verifying your session...</p>
    </div>
  );
};
