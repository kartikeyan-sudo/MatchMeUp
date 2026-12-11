const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

let supabaseAuthClient = null;
let supabaseAdminClient = null;

const getSupabaseAuthClient = () => {
  if (!supabaseAuthClient) {
    if (!env.supabaseUrl || !env.supabaseAnonKey) {
      throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be configured.');
    }
    supabaseAuthClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }
  return supabaseAuthClient;
};

const getSupabaseAdminClient = () => {
  if (!supabaseAdminClient) {
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.');
    }
    supabaseAdminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }
  return supabaseAdminClient;
};

module.exports = {
  getSupabaseAuthClient,
  getSupabaseAdminClient
};
