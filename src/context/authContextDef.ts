import { createContext } from 'react'
import type { User, Session } from '@supabase/supabase-js'

export interface AuthContextType {
  user: User | null
  session: Session | null
  isLoading: boolean
  isSigningIn: boolean
  authError: string | null
  isConfigured: boolean
  signInWithGoogle: () => Promise<{ error?: Error | null }>
  signInWithEmail: (email: string, password: string) => Promise<{ error?: Error | null }>
  signUpWithEmail: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ error?: Error | null; requiresConfirmation?: boolean; isDuplicate?: boolean }>
  resetPassword: (email: string) => Promise<{ error?: Error | null }>
  setAuthSession: (session: Session) => Promise<void>
  setAuthError: (message: string | null) => void
  signOut: () => Promise<void>
  clearAuthError: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
