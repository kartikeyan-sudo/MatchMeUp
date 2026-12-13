const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const emailService = require('../src/services/email.service');
const { createAuthController } = require('../src/controllers/auth.controller');
const { AppError } = require('../src/utils/errors');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
  return res;
};

const runHandler = async (handler, req) => {
  const res = createMockRes();
  let forwardedErr = null;
  await handler(req, res, (err) => {
    forwardedErr = err || null;
  });
  return { res, err: forwardedErr };
};

test('buildVerificationLink generates direct /auth/callback link with token_hash and type', () => {
  const config = {
    frontendUrl: 'https://matchmeup.vercel.app',
    corsOrigins: ['https://matchmeup.vercel.app', 'http://localhost:5173']
  };

  const link = emailService.buildVerificationLink({
    hashedToken: 'tok_abc+123/xyz=',
    type: 'signup',
    redirectTo: 'http://localhost:5173/auth/callback',
    config
  });

  const parsed = new URL(link);
  assert.equal(parsed.origin, 'http://localhost:5173');
  assert.equal(parsed.pathname, '/auth/callback');
  assert.equal(parsed.searchParams.get('token_hash'), 'tok_abc+123/xyz=');
  assert.equal(parsed.searchParams.get('type'), 'signup');
});

test('resolveFrontendOrigin blocks untrusted redirect origins to prevent phishing links', () => {
  const config = {
    frontendUrl: 'https://matchmeup.vercel.app',
    corsOrigins: ['https://matchmeup.vercel.app']
  };

  assert.equal(
    emailService.resolveFrontendOrigin('https://evil.example.com/phish', config),
    'https://matchmeup.vercel.app'
  );
  assert.equal(
    emailService.resolveFrontendOrigin('javascript:alert(1)', config),
    'https://matchmeup.vercel.app'
  );
});

test('sendVerificationEmail validates SMTP config and dispatches HTML + text via transporter', async () => {
  assert.throws(
    () => emailService.assertSmtpConfigured({ smtpHost: '', smtpPort: 587 }),
    (err) => err instanceof AppError && err.code === 'SMTP_NOT_CONFIGURED' && err.statusCode === 503
  );

  const sentPayloads = [];
  const fakeTransporter = {
    async sendMail(mail) {
      sentPayloads.push(mail);
      return { messageId: 'msg-123' };
    }
  };

  const verificationUrl = 'https://matchmeup.vercel.app/auth/callback?token_hash=hash123&type=signup';
  const result = await emailService.sendVerificationEmail(
    { to: 'student@gmail.com', verificationUrl },
    {
      config: { smtpFrom: 'MatchMe - Up <no-reply@matchmeup.app>' },
      transporter: fakeTransporter
    }
  );

  assert.equal(result.messageId, 'msg-123');
  assert.equal(sentPayloads.length, 1);
  assert.equal(sentPayloads[0].to, 'student@gmail.com');
  assert.equal(sentPayloads[0].from, 'MatchMe - Up <no-reply@matchmeup.app>');
  assert.ok(sentPayloads[0].text.includes(verificationUrl));
  assert.ok(sentPayloads[0].html.includes('token_hash=hash123&amp;type=signup'));
});

test('authController.signup creates user via generateLink and sends SMTP verification email', async () => {
  const sentEmails = [];
  const deletedUsers = [];
  let generateParams = null;

  const mockAdmin = {
    auth: {
      admin: {
        async generateLink(params) {
          generateParams = params;
          return {
            data: {
              user: { id: 'user-1', email: params.email, email_confirmed_at: null },
              properties: {
                hashed_token: 'hashed_signup_tok',
                verification_type: 'signup'
              }
            },
            error: null
          };
        },
        async listUsers() {
          return { data: { users: [] }, error: null };
        },
        async deleteUser(id) {
          deletedUsers.push(id);
          return { error: null };
        }
      }
    }
  };

  const controller = createAuthController({
    getSupabaseAdminClient: () => mockAdmin,
    emailService: {
      assertSmtpConfigured: () => {},
      resolveFrontendOrigin: () => 'http://localhost:5173',
      buildVerificationLink: emailService.buildVerificationLink,
      async sendVerificationEmail(payload) {
        sentEmails.push(payload);
      }
    }
  });

  const { res, err } = await runHandler(controller.signup, {
    body: {
      email: '  Alex@Gmail.com ',
      password: 'password123',
      redirectTo: 'http://localhost:5173/auth/callback'
    },
    headers: {}
  });

  assert.equal(err, null);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.user.email, 'alex@gmail.com');
  assert.equal(res.body.data.user.emailVerified, false);
  assert.equal(generateParams.type, 'signup');
  assert.equal(generateParams.email, 'alex@gmail.com');
  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to, 'alex@gmail.com');
  assert.ok(sentEmails[0].verificationUrl.includes('/auth/callback?token_hash=hashed_signup_tok&type=signup'));
  assert.equal(deletedUsers.length, 0);
});

test('authController.signup cleans up newly created user when SMTP send fails', async () => {
  const deletedUsers = [];
  const mockAdmin = {
    auth: {
      admin: {
        async generateLink({ email }) {
          return {
            data: {
              user: { id: 'temp-user-99', email, email_confirmed_at: null },
              properties: { hashed_token: 'tok', verification_type: 'signup' }
            },
            error: null
          };
        },
        async deleteUser(id) {
          deletedUsers.push(id);
          return { error: null };
        }
      }
    }
  };

  const controller = createAuthController({
    getSupabaseAdminClient: () => mockAdmin,
    emailService: {
      assertSmtpConfigured: () => {},
      resolveFrontendOrigin: () => 'http://localhost:5173',
      buildVerificationLink: emailService.buildVerificationLink,
      async sendVerificationEmail() {
        throw new AppError('SMTP connection refused', 502, 'SMTP_SEND_FAILED');
      }
    }
  });

  const { err } = await runHandler(controller.signup, {
    body: { email: 'alex@gmail.com', password: 'password123' },
    headers: {}
  });

  assert.ok(err instanceof AppError);
  assert.equal(err.code, 'SMTP_SEND_FAILED');
  assert.deepEqual(deletedUsers, ['temp-user-99']);
});

test('authController.resendVerification sends magiclink only for unverified users and enforces cooldown', async () => {
  const sentEmails = [];
  let generateCalls = 0;
  let currentTime = 100000;

  const users = [
    { id: 'u-unverified', email: 'pending@gmail.com', email_confirmed_at: null },
    { id: 'u-verified', email: 'verified@gmail.com', email_confirmed_at: '2026-01-01T00:00:00Z' }
  ];

  const mockAdmin = {
    auth: {
      admin: {
        async listUsers() {
          return { data: { users }, error: null };
        },
        async generateLink({ type, email }) {
          generateCalls += 1;
          return {
            data: {
              user: users.find((u) => u.email === email),
              properties: { hashed_token: `tok_${generateCalls}`, verification_type: type }
            },
            error: null
          };
        }
      }
    }
  };

  const controller = createAuthController({
    getSupabaseAdminClient: () => mockAdmin,
    now: () => currentTime,
    cooldownMs: 60000,
    emailService: {
      assertSmtpConfigured: () => {},
      resolveFrontendOrigin: () => 'http://localhost:5173',
      buildVerificationLink: emailService.buildVerificationLink,
      async sendVerificationEmail(payload) {
        sentEmails.push(payload);
      }
    }
  });

  // 1. Already verified user -> returns 200 generic message, NEVER generates magiclink
  const verifiedAttempt = await runHandler(controller.resendVerification, {
    body: { email: 'verified@gmail.com' },
    headers: {}
  });
  assert.equal(verifiedAttempt.err, null);
  assert.equal(verifiedAttempt.res.statusCode, 200);
  assert.equal(generateCalls, 0);
  assert.equal(sentEmails.length, 0);

  // 2. Non-existent user -> returns 200 generic message, NEVER generates magiclink
  const missingAttempt = await runHandler(controller.resendVerification, {
    body: { email: 'nobody@gmail.com' },
    headers: {}
  });
  assert.equal(missingAttempt.err, null);
  assert.equal(missingAttempt.res.statusCode, 200);
  assert.equal(generateCalls, 0);

  // 3. Unverified user -> generates link and sends SMTP email
  const unverifiedAttempt = await runHandler(controller.resendVerification, {
    body: { email: 'pending@gmail.com' },
    headers: {}
  });
  assert.equal(unverifiedAttempt.err, null);
  assert.equal(unverifiedAttempt.res.statusCode, 200);
  assert.equal(generateCalls, 1);
  assert.equal(sentEmails.length, 1);
  assert.ok(sentEmails[0].verificationUrl.includes('token_hash=tok_1&type=magiclink'));

  // 4. Immediate retry -> blocked by 60s cooldown
  currentTime += 10000;
  const cooldownAttempt = await runHandler(controller.resendVerification, {
    body: { email: 'pending@gmail.com' },
    headers: {}
  });
  assert.ok(cooldownAttempt.err instanceof AppError);
  assert.equal(cooldownAttempt.err.statusCode, 429);
  assert.equal(cooldownAttempt.err.code, 'VERIFICATION_RESEND_COOLDOWN');

  // 5. After cooldown expires -> succeeds again
  currentTime += 60000;
  const retryAttempt = await runHandler(controller.resendVerification, {
    body: { email: 'pending@gmail.com' },
    headers: {}
  });
  assert.equal(retryAttempt.err, null);
  assert.equal(retryAttempt.res.statusCode, 200);
  assert.equal(generateCalls, 2);
});

test('Express routes /api/auth/signup and /api/auth/resend-verification validate requests over HTTP', async () => {
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api/auth`;

    const invalidSignup = await fetch(`${baseUrl}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '123' })
    });
    assert.equal(invalidSignup.status, 400);
    const invalidBody = await invalidSignup.json();
    assert.equal(invalidBody.success, false);
    assert.equal(invalidBody.code, 'VALIDATION_ERROR');

    const unconfiguredResend = await fetch(`${baseUrl}/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@gmail.com' })
    });
    assert.equal(unconfiguredResend.status, 503);
    const resendBody = await unconfiguredResend.json();
    assert.equal(resendBody.success, false);
    assert.equal(resendBody.code, 'SMTP_NOT_CONFIGURED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

