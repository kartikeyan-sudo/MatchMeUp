require('dotenv').config();

const parseAdminEmails = (raw) => {
  if (!raw) return [];
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
};

const parseCorsOrigins = (raw) => {
  if (!raw) return [];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigins = parseCorsOrigins(corsOrigin);
const defaultFrontendUrl =
  corsOrigins.find((origin) => origin !== '*') || 'http://localhost:5173';
const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
const smtpSecure =
  process.env.SMTP_SECURE !== undefined
    ? process.env.SMTP_SECURE === 'true'
    : smtpPort === 465;

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin,
  corsOrigins,
  frontendUrl: (process.env.FRONTEND_URL || defaultFrontendUrl).replace(/\/+$/, ''),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  appsScriptUrl: process.env.APPS_SCRIPT_URL || '',
  appsScriptSecret: process.env.APPS_SCRIPT_SECRET || '',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number.isNaN(smtpPort) ? 587 : smtpPort,
  smtpSecure,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || process.env.SMTP_USER || 'MatchMe - Up <no-reply@matchmeup.app>',
  adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS),
  cleanupCronSchedule: process.env.CLEANUP_CRON_SCHEDULE || '5 0 * * *'
};

module.exports = env;
