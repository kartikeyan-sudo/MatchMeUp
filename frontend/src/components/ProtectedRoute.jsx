import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const ProtectedRoute = ({ children, allowIncomplete = false, adminOnly = false }) => {
  const { session, emailVerified, needsOnboarding, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#101014] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-2xl gradient-primary animate-pulse shadow-glow" />
        <p className="text-sm text-[#A1A1AA] tracking-wide">Loading MatchMe - Up...</p>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!allowIncomplete && needsOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/discover" replace />;
  }

  return children;
};
