/**
 * OLTREX — Pending Signup Marker Service
 * Manages lightweight, non-sensitive client markers to distinguish
 * same-browser email confirmations from cross-device confirmations.
 *
 * SECURITY INVARIANTS:
 * - Stores ONLY normalized email, createdAt, and expiresAt timestamps.
 * - NEVER stores passwords, session tokens, or credentials.
 * - Enforces an expiry policy (default 24 hours).
 * - Not used as authorization proof; valid Supabase OTP verification is strictly required.
 */

export interface PendingSignupMarker {
  email: string
  createdAt: number
  expiresAt: number
}

const STORAGE_KEY = 'oltrex_pending_signup_v1'
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function setPendingSignupMarker(email: string, ttlMs: number = DEFAULT_TTL_MS): void {
  if (typeof localStorage === 'undefined' || !email) return
  const marker: PendingSignupMarker = {
    email: normalizeEmail(email),
    createdAt: Date.now(),
    expiresAt: Date.now() + ttlMs,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(marker))
  } catch (err) {
    console.warn('[OLTREX] Failed to save pending signup marker:', err)
  }
}

export function getPendingSignupMarker(): PendingSignupMarker | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const marker = JSON.parse(raw) as PendingSignupMarker
    if (!marker || typeof marker.email !== 'string' || typeof marker.expiresAt !== 'number') {
      clearPendingSignupMarker()
      return null
    }
    // Check expiry
    if (Date.now() > marker.expiresAt) {
      clearPendingSignupMarker()
      return null
    }
    return marker
  } catch {
    clearPendingSignupMarker()
    return null
  }
}

export function matchesPendingSignup(email: string | undefined | null): boolean {
  if (!email) return false
  const marker = getPendingSignupMarker()
  if (!marker) return false
  return marker.email === normalizeEmail(email)
}

export function clearPendingSignupMarker(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
