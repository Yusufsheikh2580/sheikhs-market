import { createClient } from '@supabase/supabase-js';

export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      serviceKey &&
      !url.includes('your-project') &&
      !serviceKey.includes('your_service_role') &&
      serviceKey.length > 20
  );
}

export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || url.includes('your-project')) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL is not configured. Admin Supabase client cannot be initialized.'
    );
  }

  if (!serviceKey || serviceKey.includes('your_service_role')) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is missing. Refusing to fall back to the anon key for privileged operations.'
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
