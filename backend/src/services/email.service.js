const nodemailer = require('nodemailer');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

let cachedTransporter = null;
let cachedTransportKey = '';

const isSmtpConfigured = (config = env) => Boolean(config.smtpHost && config.smtpPort);

const assertSmtpConfigured = (config = env) => {
  if (!isSmtpConfigured(config)) {
    throw new AppError(
      'SMTP email service is not configured. Please set SMTP_HOST and SMTP_PORT.',
      503,
      'SMTP_NOT_CONFIGURED'
    );
  }
};

const getTransporter = (config = env, transportFactory = nodemailer.createTransport) => {
  assertSmtpConfigured(config);

  const key = JSON.stringify({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: Boolean(config.smtpSecure),
    user: config.smtpUser || ''
  });

  if (cachedTransporter && cachedTransportKey === key && config === env) {
    return cachedTransporter;
  }

  const options = {
    host: config.smtpHost,
    port: config.smtpPort,
    secure: Boolean(config.smtpSecure)
  };

  if (config.smtpUser && config.smtpPass) {
    options.auth = {
      user: config.smtpUser,
      pass: config.smtpPass
    };
  }

  const transporter = transportFactory(options);
  if (config === env) {
    cachedTransporter = transporter;
    cachedTransportKey = key;
  }
  return transporter;
};

/**
 * Resolves a safe frontend origin for verification redirect links.
 * Prevents open-redirect / phishing URLs by validating against configured origins.
 */
const resolveFrontendOrigin = (requestedRedirectTo = '', config = env) => {
  const fallback = config.frontendUrl || 'http://localhost:5173';
  let fallbackOrigin = fallback;
  try {
    fallbackOrigin = new URL(fallback).origin;
  } catch (_err) {
    fallbackOrigin = 'http://localhost:5173';
  }

  if (!requestedRedirectTo) {
    return fallbackOrigin;
  }

  let parsed;
  try {
    parsed = new URL(String(requestedRedirectTo));
  } catch (_err) {
    return fallbackOrigin;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return fallbackOrigin;
  }

  const allowedSet = new Set([fallbackOrigin]);
  for (const origin of config.corsOrigins || []) {
    if (origin === '*') {
      return parsed.origin;
    }
    try {
      allowedSet.add(new URL(origin).origin);
    } catch (_err) {
      // ignore malformed origin entries
    }
  }

  return allowedSet.has(parsed.origin) ? parsed.origin : fallbackOrigin;
};

/**
 * Builds the direct frontend verification link using Supabase hashed_token + type
 * so clicking the link verifies reliably on /auth/callback without Supabase
 * Redirect URL allowlist or hash-stripping failures.
 */
const buildVerificationLink = ({ hashedToken, type = 'signup', redirectTo = '', config = env }) => {
  if (!hashedToken) {
    throw new AppError('Verification token could not be generated.', 500, 'VERIFICATION_LINK_ERROR');
  }

  const origin = resolveFrontendOrigin(redirectTo, config);
  const url = new URL('/auth/callback', origin);
  url.searchParams.set('token_hash', hashedToken);
  url.searchParams.set('type', type || 'signup');
  return url.toString();
};

const buildVerificationEmailContent = ({ verificationUrl }) => {
  const subject = 'Verify your MatchMe - Up email address';
  const text = [
    'Welcome to MatchMe - Up!',
    '',
    'Please verify your email address to activate your account by opening the link below:',
    verificationUrl,
    '',
    'If you did not create a MatchMe - Up account, you can safely ignore this email.'
  ].join('\n');

  const safeUrl = verificationUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#101014;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#ffffff;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#101014;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#1C1C24;border:1px solid rgba(255,255,255,0.1);border-radius:24px;padding:32px;">
            <tr>
              <td align="center" style="padding-bottom:20px;">
                <span style="font-size:22px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">
                  MatchMe <span style="color:#FF4D79;">- Up</span>
                </span>
              </td>
            </tr>
            <tr>
              <td style="font-size:20px;font-weight:700;text-align:center;padding-bottom:12px;color:#ffffff;">
                Verify your email address
              </td>
            </tr>
            <tr>
              <td style="font-size:14px;line-height:1.6;text-align:center;color:#A1A1AA;padding-bottom:24px;">
                Thanks for signing up! Confirm your email address to activate your MatchMe - Up profile and start discovering students.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-bottom:24px;">
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;border-radius:16px;background:linear-gradient(135deg,#FF4D79 0%,#A855F7 100%);color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">
                  Verify Email Address
                </a>
              </td>
            </tr>
            <tr>
              <td style="font-size:12px;line-height:1.6;color:#A1A1AA;word-break:break-all;padding-bottom:16px;">
                Or copy and paste this link into your browser:<br />
                <a href="${safeUrl}" style="color:#FF4D79;text-decoration:underline;">${safeUrl}</a>
              </td>
            </tr>
            <tr>
              <td style="font-size:11px;line-height:1.5;color:#71717A;border-top:1px solid rgba(255,255,255,0.08);padding-top:16px;text-align:center;">
                If you didn’t create an account on MatchMe - Up, you can safely ignore this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
};

const sendVerificationEmail = async (
  { to, verificationUrl },
  { config = env, transporter = null } = {}
) => {
  const mailer = transporter || getTransporter(config);
  const { subject, text, html } = buildVerificationEmailContent({ verificationUrl });

  try {
    return await mailer.sendMail({
      from: config.smtpFrom,
      to,
      subject,
      text,
      html
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      `Failed to send verification email via SMTP: ${err.message}`,
      502,
      'SMTP_SEND_FAILED'
    );
  }
};

const resetTransporterCache = () => {
  cachedTransporter = null;
  cachedTransportKey = '';
};

module.exports = {
  isSmtpConfigured,
  assertSmtpConfigured,
  getTransporter,
  resolveFrontendOrigin,
  buildVerificationLink,
  buildVerificationEmailContent,
  sendVerificationEmail,
  resetTransporterCache
};
