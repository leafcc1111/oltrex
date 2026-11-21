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
  signOut: () => Promise<void>
  clearAuthError: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
