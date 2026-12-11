import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { SignupPage } from '../pages/SignupPage';
import { VerifyEmailPage } from '../pages/VerifyEmailPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { AuthCallbackPage } from '../pages/AuthCallbackPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { DiscoverPage } from '../pages/DiscoverPage';
import { MatchesPage } from '../pages/MatchesPage';
import { ChatPage } from '../pages/ChatPage';
import { ProfilePage } from '../pages/ProfilePage';
import { AdminModerationPage } from '../pages/AdminModerationPage';

const RootRedirect = () => {
  const location = useLocation();
  const combined = `${location.search}${location.hash}`;
  const hasAuthParams = /(?:^|[?&#])(token_hash|code|access_token|error)=/.test(combined);
  if (hasAuthParams) {
    return <Navigate to={`/auth/callback${location.search}${location.hash}`} replace />;
  }
  return <Navigate to="/discover" replace />;
};

export const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />

            {/* Onboarding */}
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute allowIncomplete>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />

            {/* Main App */}
            <Route
              path="/discover"
              element={
                <ProtectedRoute>
                  <DiscoverPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/matches"
              element={
                <ProtectedRoute>
                  <MatchesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat/:matchId"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Admin Moderation */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminModerationPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<Navigate to="/discover" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
