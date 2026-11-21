import { useEffect, useState, useMemo } from 'react'
import type { FC, ReactNode } from 'react'
import type { User, Session, AuthError } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '../services/supabaseClient'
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

    // 2. Auth State Change Listener (Login, Logout, Token Refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!isMounted) return
      setSession(currentSession)
      setUser(currentSession?.user ?? null)
      setIsLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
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
        setAuthError(error.message)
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

  const signOut = async (): Promise<void> => {
    setAuthError(null)
    setIsLoading(true)

    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut()
      }
      setUser(null)
      setSession(null)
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
      signOut,
      clearAuthError,
    }),
    [user, session, isLoading, isSigningIn, authError]
  )

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
}
