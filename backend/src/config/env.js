require('dotenv').config();

const parseAdminEmails = (raw) => {
  if (!raw) return [];
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
};

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  appsScriptUrl: process.env.APPS_SCRIPT_URL || '',
  appsScriptSecret: process.env.APPS_SCRIPT_SECRET || '',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS),
  cleanupCronSchedule: process.env.CLEANUP_CRON_SCHEDULE || '5 0 * * *'
};

module.exports = env;
