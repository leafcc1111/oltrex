/**
 * OLTREX — Demo Mode Configuration
 *
 * Controls whether project, quotation, and profile data operate in local demo persistence mode
 * (using browser localStorage under 'oltrex_demo_store_v1') rather than making direct
 * application database calls to Supabase PostgreSQL.
 *
 * Real Supabase Auth (registration, login, logout, password reset) is preserved in both modes.
 */

export function isDemoModeEnabled(): boolean {
  return import.meta.env.VITE_DEMO_MODE === 'true'
}

export const isDemoMode: boolean = isDemoModeEnabled()
