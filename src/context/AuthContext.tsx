import { useEffect, useState, useMemo } from 'react'
import type { FC, ReactNode } from 'react'
import type { User, Session, AuthError } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '../services/supabaseClient'
import { setPendingSignupMarker } from '../services/signupMarker'
import { isEmailRateLimitError, EMAIL_RATE_LIMIT_MESSAGE } from '../services/authRateLimit'
import { isDemoMode } from '../services/demoMode'
import { AuthContext, type AuthContextType } from './authContextDef'

export interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  // Initialize directly: if Supabase is not configured, we are not loading
  const [isLoading, setIsLoading] = useState<boolean>(() => isSupabaseConfigured)
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    if (!isSupabaseConfigured || !supabase) {
      return
    }

    // 1. Initial Session Restoration
    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession }, error }) => {
        if (!isMounted) return
        if (error) {
          console.warn('[OLTREX Auth] Error restoring session:', error.message)
          setAuthError(error.message)
        }
        setSession(initialSession)
        setUser(initialSession?.user ?? null)
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        if (!isMounted) return
        const message = err instanceof Error ? err.message : 'Failed to retrieve session'
        console.warn('[OLTREX Auth] Unexpected session error:', message)
        setIsLoading(false)
      })

    // 2. Auth State Change Listener (Login, Logout, Token Refresh, SDK BroadcastChannel)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!isMounted) return
      setSession(currentSession)
      setUser(currentSession?.user ?? null)
      setIsLoading(false)
    })

    // 3. Supplementary Cross-Tab Storage Event Listener
    // Fires across all open tabs of the same origin whenever auth storage is updated
    const handleStorageChange = (e: StorageEvent) => {
      if (!isMounted || !supabase) return
      if (
        e.key &&
        (e.key.includes('-auth-token') || e.key === 'oltrex_auth_sync')
      ) {
        supabase.auth.getSession().then(({ data: { session: syncedSession } }) => {
          if (!isMounted) return
          setSession(syncedSession)
          setUser(syncedSession?.user ?? null)
          setIsLoading(false)
        })
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange)
    }

    return () => {
      isMounted = false
      subscription.unsubscribe()
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageChange)
      }
    }
  }, [])

  const signInWithGoogle = async (): Promise<{ error?: Error | null }> => {
    setAuthError(null)

    if (!isSupabaseConfigured || !supabase) {
      const err = new Error(
        'Authentication is not configured. Missing Supabase configuration in .env.local.'
      )
      setAuthError(err.message)
      return { error: err }
    }

    try {
      setIsSigningIn(true)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      if (error) {
        const friendlyMessage = isEmailRateLimitError(error)
          ? EMAIL_RATE_LIMIT_MESSAGE
          : error.message
        setAuthError(friendlyMessage)
        return { error }
      }

      return { error: null }
    } catch (err: unknown) {
      const errorObj = err as AuthError | Error
      const message = errorObj?.message || 'Failed to initiate Google sign-in.'
      setAuthError(message)
      return { error: errorObj }
    } finally {
      setIsSigningIn(false)
    }
  }

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<{ error?: Error | null }> => {
    setAuthError(null)

    if (!isSupabaseConfigured || !supabase) {
      const err = new Error(
        'Authentication is not configured. Missing Supabase configuration.'
      )
      setAuthError(err.message)
      return { error: err }
    }

    try {
      setIsSigningIn(true)
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        const friendlyMessage = isEmailRateLimitError(error)
          ? EMAIL_RATE_LIMIT_MESSAGE
          : error.message
        setAuthError(friendlyMessage)
        return { error }
      }

      setSession(data.session)
      setUser(data.user)
      return { error: null }
    } catch (err: unknown) {
      const errorObj = err as AuthError | Error
      const message = errorObj?.message || 'Failed to sign in with email.'
      setAuthError(message)
      return { error: errorObj }
    } finally {
      setIsSigningIn(false)
    }
  }

  const signUpWithEmail = async (
    email: string,
    password: string,
    fullName?: string
  ): Promise<{ error?: Error | null; requiresConfirmation?: boolean; isDuplicate?: boolean }> => {
    setAuthError(null)

    if (!isSupabaseConfigured || !supabase) {
      const err = new Error(
        'Authentication is not configured. Missing Supabase configuration.'
      )
      setAuthError(err.message)
      return { error: err }
    }

    try {
      setIsSigningIn(true)
      const normalizedEmail = email.trim()
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: fullName?.trim() || undefined,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        const friendlyMessage = isEmailRateLimitError(error)
          ? EMAIL_RATE_LIMIT_MESSAGE
          : error.message
        setAuthError(friendlyMessage)
        return { error }
      }

      // Detect duplicate sign-up obfuscation in Supabase:
      // When email confirmations are enabled and an account already exists,
      // Supabase returns a dummy user object with an empty identities array.
      const isDuplicate = Boolean(
        data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0
      )

      // If Supabase requires email confirmation, session will be null
      const requiresConfirmation = !data.session && Boolean(data.user)

      if (requiresConfirmation && !isDuplicate) {
        // Store originating browser marker to distinguish same-browser confirmation
        setPendingSignupMarker(normalizedEmail)
      }

      if (data.session) {
        setSession(data.session)
        setUser(data.user)
      }

      return { error: null, requiresConfirmation, isDuplicate }
    } catch (err: unknown) {
      const errorObj = err as AuthError | Error
      const message = isEmailRateLimitError(errorObj)
        ? EMAIL_RATE_LIMIT_MESSAGE
        : errorObj?.message || 'Failed to sign up with email.'
      setAuthError(message)
      return { error: errorObj }
    } finally {
      setIsSigningIn(false)
    }
  }

  const setAuthSession = async (newSession: Session): Promise<void> => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.setSession({
          access_token: newSession.access_token,
          refresh_token: newSession.refresh_token,
        })
      } catch (err) {
        console.warn('[OLTREX Auth] Error setting session on Supabase client:', err)
      }
    }
    setSession(newSession)
    setUser(newSession.user)
    setAuthError(null)
  }

  const resetPassword = async (email: string): Promise<{ error?: Error | null }> => {
    setAuthError(null)

    if (!isSupabaseConfigured || !supabase) {
      const err = new Error(
        'Authentication is not configured. Missing Supabase configuration.'
      )
      setAuthError(err.message)
      return { error: err }
    }

    try {
      setIsSigningIn(true)
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      })

      if (error) {
        const friendlyMessage = isEmailRateLimitError(error)
          ? EMAIL_RATE_LIMIT_MESSAGE
          : error.message
        setAuthError(friendlyMessage)
        return { error }
      }

      return { error: null }
    } catch (err: unknown) {
      const errorObj = err as AuthError | Error
      const message = errorObj?.message || 'Failed to request password reset.'
      setAuthError(message)
      return { error: errorObj }
    } finally {
      setIsSigningIn(false)
    }
  }

  const signOut = async (): Promise<void> => {
    setAuthError(null)
    setIsLoading(true)

    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut()
      }
      setUser(null)
      setSession(null)

      // Clear user-specific storage to ensure strict account data isolation
      if (typeof localStorage !== 'undefined') {
        if (!isDemoMode) {
          const keysToRemove = [
            'oltrex_projects_store_v2',
            'oltrex_profiles_v1',
            'oltrex_active_role',
            'oltrex_active_profile_id',
            'oltrex_quotations_v1',
            'oltrex_finance_transactions_v1',
            'oltrex_finance_allocations_v1',
            'oltrex_finance_supplier_orders_v1',
            'oltrex_finance_labour_payments_v1',
          ]
          keysToRemove.forEach((key) => localStorage.removeItem(key))
        } else {
          // In demo mode, preserve oltrex_demo_store_v1 and cross-account shared projects/quotations
          // Reset active pointers only so the next logging-in account derives its own profile
          localStorage.removeItem('oltrex_active_role')
          localStorage.removeItem('oltrex_active_profile_id')
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to sign out.'
      console.warn('[OLTREX Auth] Error during sign-out:', message)
      setAuthError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const clearAuthError = () => {
    setAuthError(null)
  }

  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      session,
      isLoading,
      isSigningIn,
      authError,
      isConfigured: isSupabaseConfigured,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      setAuthSession,
      setAuthError,
      signOut,
      clearAuthError,
    }),
    [user, session, isLoading, isSigningIn, authError]
  )

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
}
