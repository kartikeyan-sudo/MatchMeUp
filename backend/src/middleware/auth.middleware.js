const { getSupabaseAuthClient } = require('../config/supabase');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication token is required.', 401, 'MISSING_TOKEN'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication token is empty.', 401, 'MISSING_TOKEN'));
    }

    const supabase = getSupabaseAuthClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
    }

    const user = data.user;
    const isVerified = Boolean(user.email_confirmed_at || user.confirmed_at);

    if (!isVerified) {
      return next(
        new AppError(
          'Please verify your email address before activating your account.',
          403,
          'EMAIL_NOT_VERIFIED'
        )
      );
    }

    req.user = {
      id: user.id,
      email: (user.email || '').toLowerCase(),
      emailVerified: true,
      isAdmin: env.adminEmails.includes((user.email || '').toLowerCase())
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return next(new AppError('Admin moderation privileges required.', 403, 'ADMIN_REQUIRED'));
  }
  return next();
};

module.exports = {
  requireAuth,
  requireAdmin
};
