/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

// Safe Node.js environment fallback for verification scripts running outside Vite
const getProcessEnv = (key: string): string => {
  const nodeProcess = (
    globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
  ).process
  return nodeProcess?.env?.[key] ?? ''
}

// Explicit static Vite environment variable references
// Vite statically replaces import.meta.env.VITE_* during build and dev bundling
const viteSupabaseUrl =
  typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_SUPABASE_URL : undefined
const vitePublishableKey =
  typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY : undefined
const viteAnonKey =
  typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_SUPABASE_ANON_KEY : undefined

const supabaseUrl = viteSupabaseUrl || getProcessEnv('VITE_SUPABASE_URL') || ''
const supabasePublishableKey =
  vitePublishableKey ||
  viteAnonKey ||
  getProcessEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
  getProcessEnv('VITE_SUPABASE_ANON_KEY') ||
  ''

/**
 * Flag indicating whether real Supabase authentication credentials are provided.
 * When false, the application gracefully operates in demo mode.
 */
export const isSupabaseConfigured: boolean = Boolean(supabaseUrl && supabasePublishableKey)

if (!isSupabaseConfigured && typeof window !== 'undefined') {
  console.warn(
    '[OLTREX] Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) are missing or incomplete. Authenticated cloud features will require configuration.'
  )
}

/**
 * Factory function to create a Supabase client with explicit credentials.
 * Explicitly returns null when credentials are missing to prevent silent fallback errors.
 */
export const createSupabaseClient = (
  url: string = supabaseUrl,
  key: string = supabasePublishableKey
): SupabaseClient | null => {
  if (!url || !key) {
    return null
  }
  return createClient(url, key, {
    auth: {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
}

/**
 * Creates an ephemeral, isolated Supabase client without session persistence.
 * Used for cross-device email OTP verification without overwriting or interfering
 * with the primary client's session.
 */
export const createTemporarySupabaseClient = (
  url: string = supabaseUrl,
  key: string = supabasePublishableKey
): SupabaseClient | null => {
  if (!url || !key) {
    return null
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

/**
 * Recovery-specific session storage key.
 * Isolated to sessionStorage and never conflicts with the primary client's localStorage key.
 */
export const RECOVERY_STORAGE_KEY = 'oltrex-recovery-auth-token'

/**
 * Creates an isolated Supabase client dedicated to password recovery.
 * Uses window.sessionStorage and a unique storage key to ensure that existing
 * sessions in the browser are never overwritten or mutated.
 * detectSessionInUrl is set to false to avoid competing callback processing.
 */
export const createRecoverySupabaseClient = (
  url: string = supabaseUrl,
  key: string = supabasePublishableKey
): SupabaseClient | null => {
  if (!url || !key) {
    return null
  }
  const storage =
    typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined'
      ? window.sessionStorage
      : undefined

  return createClient(url, key, {
    auth: {
      storage,
      storageKey: RECOVERY_STORAGE_KEY,
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

/**
 * Singleton Supabase Client for OLTREX.
 * Null when Supabase credentials are not configured.
 * Configured with PKCE flow and browser storage persistence for secure Google OAuth.
 */
export const supabase: SupabaseClient | null = createSupabaseClient()
