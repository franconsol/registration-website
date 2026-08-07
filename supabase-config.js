import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Replace these two values with the URL and anon/publishable key from:
// Supabase Dashboard → Project Settings → API.
// The anon/publishable key is designed for browser use when Row Level Security is enabled.
const SUPABASE_URL = 'https://hqvlgutzvxyweuevbvrx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_V0h5GQqgWnlZdrdyRRhQ4Q_HVUZHpbn';

export const isConfigured =
  SUPABASE_URL.startsWith('https://') &&
  !SUPABASE_URL.includes('PASTE_') &&
  SUPABASE_ANON_KEY.length > 30 &&
  !SUPABASE_ANON_KEY.includes('PASTE_');

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
