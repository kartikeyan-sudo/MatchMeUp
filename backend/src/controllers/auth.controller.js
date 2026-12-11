const { getSupabaseAdminClient } = require('../config/supabase');
const emailService = require('../services/email.service');
const { AppError } = require('../utils/errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_MS = 60 * 1000;

const normalizeEmail = (rawEmail) => String(rawEmail || '').trim().toLowerCase();

const isUserEmailVerified = (user) => Boolean(user?.email_confirmed_at || user?.confirmed_at);

const findAuthUserByEmail = async (supabaseAdmin, email) => {
  const target = normalizeEmail(email);
  let page = 1;
  const perPage = 1000;

  while (page <= 50) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new AppError(`Failed to look up user account: ${error.message}`, 502, 'AUTH_LOOKUP_FAILED');
    }

    const users = data?.users || [];
    const match = users.find((u) => normalizeEmail(u.email) === target);
    if (match) {
      return match;
    }
    if (users.length < perPage) {
      break;
    }
    page += 1;
  }

  return null;
};

const isDuplicateEmailError = (error) => {
  const code = String(error?.code || '').toLowerCase();
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === 'email_exists' ||
    code === 'user_already_exists' ||
    msg.includes('already been registered') ||
    msg.includes('already registered') ||
    msg.includes('already exists')
  );
};

const createAuthController = (deps = {}) => {
  const getAdminClient = deps.getSupabaseAdminClient || getSupabaseAdminClient;
  const mailer = deps.emailService || emailService;
  const resendTimestamps = deps.resendTimestamps || new Map();
  const nowFn = deps.now || (() => Date.now());
  const cooldownMs = deps.cooldownMs !== undefined ? deps.cooldownMs : RESEND_COOLDOWN_MS;

  const signup = async (req, res, next) => {
    try {
      const email = normalizeEmail(req.body?.email);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const redirectTo = req.body?.redirectTo || req.headers.origin || '';

      if (!email || !EMAIL_REGEX.test(email)) {
        throw new AppError('Please provide a valid email address.', 400, 'VALIDATION_ERROR');
      }
      if (password.length < 6) {
        throw new AppError('Password must be at least 6 characters long.', 400, 'VALIDATION_ERROR');
      }
      if (password.length > 128) {
        throw new AppError('Password cannot exceed 128 characters.', 400, 'VALIDATION_ERROR');
      }

      mailer.assertSmtpConfigured();

      const supabaseAdmin = getAdminClient();
      const safeOrigin = mailer.resolveFrontendOrigin(redirectTo);

      const { data, error } = await supabaseAdmin.auth.admin.generateLink({
        type: 'signup',
        email,
        password,
        options: {
          redirectTo: `${safeOrigin}/auth/callback`
        }
      });

      if (error) {
        if (isDuplicateEmailError(error)) {
          const existingUser = await findAuthUserByEmail(supabaseAdmin, email);
          if (existingUser && !isUserEmailVerified(existingUser)) {
            throw new AppError(
              'An account with this email already exists and is pending verification. Please resend the verification email.',
              409,
              'EMAIL_PENDING_VERIFICATION'
            );
          }
          throw new AppError(
            'An account with this email already exists. Please sign in instead.',
            409,
            'USER_ALREADY_EXISTS'
          );
        }

        throw new AppError(
          error.message || 'Unable to create account.',
          error.status && error.status >= 400 && error.status < 500 ? error.status : 400,
          'SIGNUP_FAILED'
        );
      }

      const createdUser = data?.user;
      const hashedToken = data?.properties?.hashed_token;
      const verificationType = data?.properties?.verification_type || 'signup';

      if (!createdUser) {
        throw new AppError('Failed to create user account.', 500, 'SIGNUP_FAILED');
      }

      if (isUserEmailVerified(createdUser)) {
        return res.status(201).json({
          success: true,
          data: {
            user: {
              id: createdUser.id,
              email: createdUser.email,
              emailVerified: true
            },
            message: 'Account created!'
          }
        });
      }

      const verificationUrl = mailer.buildVerificationLink({
        hashedToken,
        type: verificationType,
        redirectTo: safeOrigin
      });

      try {
        await mailer.sendVerificationEmail({
          to: email,
          verificationUrl
        });
      } catch (smtpErr) {
        if (createdUser.id) {
          await supabaseAdmin.auth.admin.deleteUser(createdUser.id).catch(() => {});
        }
        throw smtpErr;
      }

      resendTimestamps.set(email, nowFn());

      return res.status(201).json({
        success: true,
        data: {
          user: {
            id: createdUser.id,
            email: createdUser.email,
            emailVerified: false
          },
          message: 'Verification email sent! Please check your inbox.'
        }
      });
    } catch (err) {
      return next(err);
    }
  };

  const resendVerification = async (req, res, next) => {
    try {
      const email = normalizeEmail(req.body?.email);
      const redirectTo = req.body?.redirectTo || req.headers.origin || '';

      if (!email || !EMAIL_REGEX.test(email)) {
        throw new AppError('Please provide a valid email address.', 400, 'VALIDATION_ERROR');
      }

      mailer.assertSmtpConfigured();

      const supabaseAdmin = getAdminClient();
      const existingUser = await findAuthUserByEmail(supabaseAdmin, email);

      // Return generic success for non-existent or already-verified users to prevent enumeration
      // and never generate magic links for already-verified accounts.
      if (!existingUser || isUserEmailVerified(existingUser)) {
        return res.json({
          success: true,
          data: {
            message: 'If an unverified account exists for this email, a verification link has been sent.'
          }
        });
      }

      const lastSentAt = resendTimestamps.get(email);
      const elapsed = lastSentAt !== undefined ? nowFn() - lastSentAt : Infinity;
      if (elapsed < cooldownMs) {
        const waitSeconds = Math.ceil((cooldownMs - elapsed) / 1000);
        throw new AppError(
          `Please wait ${waitSeconds} seconds before requesting another verification email.`,
          429,
          'VERIFICATION_RESEND_COOLDOWN'
        );
      }

      const safeOrigin = mailer.resolveFrontendOrigin(redirectTo);
      const { data, error } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email,
        options: {
          redirectTo: `${safeOrigin}/auth/callback`
        }
      });

      if (error) {
        throw new AppError(
          error.message || 'Could not generate verification link.',
          error.status && error.status >= 400 && error.status < 500 ? error.status : 502,
          'VERIFICATION_LINK_ERROR'
        );
      }

      const verificationUrl = mailer.buildVerificationLink({
        hashedToken: data?.properties?.hashed_token,
        type: data?.properties?.verification_type || 'magiclink',
        redirectTo: safeOrigin
      });

      await mailer.sendVerificationEmail({
        to: email,
        verificationUrl
      });

      resendTimestamps.set(email, nowFn());

      return res.json({
        success: true,
        data: {
          message: 'If an unverified account exists for this email, a verification link has been sent.'
        }
      });
    } catch (err) {
      return next(err);
    }
  };

  return {
    signup,
    resendVerification
  };
};

const defaultController = createAuthController();

module.exports = {
  createAuthController,
  findAuthUserByEmail,
  signup: defaultController.signup,
  resendVerification: defaultController.resendVerification
};
