import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Verdadeiro quando as variáveis do Supabase foram configuradas. */
export const supabaseConfigured = Boolean(url && anonKey && !url.includes('SEU-PROJETO'));

/**
 * Cliente do Supabase (somente chave anon/pública no front-end).
 * A proteção dos dados é feita pelo Row Level Security no banco.
 */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
