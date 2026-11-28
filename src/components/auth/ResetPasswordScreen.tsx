import { useEffect, useState, useRef, useMemo } from 'react'
import type { FC, FormEvent } from 'react'
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  Home,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import {
  supabase,
  createRecoverySupabaseClient,
  RECOVERY_STORAGE_KEY,
} from '../../services/supabaseClient'

interface ResetPasswordScreenProps {
  onNavigateHome: () => void
  onOpenSignIn: () => void
}

export const ResetPasswordScreen: FC<ResetPasswordScreenProps> = ({
  onNavigateHome,
  onOpenSignIn,
}) => {
  // Dedicated Isolated Recovery Client (sessionStorage only, unique storage key)
  const recoveryClient = useMemo(() => createRecoverySupabaseClient(), [])

  // Active client tracker ('recovery' for TokenHash/isolated, 'primary' for backward-compatible PKCE)
  const [activeClientType, setActiveClientType] = useState<'recovery' | 'primary'>('recovery')

  // Session & Verification State
  const [checkingSession, setCheckingSession] = useState<boolean>(true)
  const [isRecoveryValid, setIsRecoveryValid] = useState<boolean>(false)
  const [verificationError, setVerificationError] = useState<string | null>(null)

  // Form State
  const [newPassword, setNewPassword] = useState<string>('')
  const [confirmPassword, setConfirmPassword] = useState<string>('')
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isSuccess, setIsSuccess] = useState<boolean>(false)

  // Prevent duplicate execution under React StrictMode mounting
  const hasExecutedRef = useRef(false)

  useEffect(() => {
    if (hasExecutedRef.current) return
    hasExecutedRef.current = true

    const initializeRecoverySession = async () => {
      // 1. Inspect URL parameters from both query and hash fragment
      const searchParams = new URLSearchParams(window.location.search)
      const hash = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash
      const hashParams = new URLSearchParams(hash)

      const errorParam = searchParams.get('error') || hashParams.get('error')
      const errorCode = searchParams.get('error_code') || hashParams.get('error_code')
      const errorDescription =
        searchParams.get('error_description') || hashParams.get('error_description')

      const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash')
      const rawType = searchParams.get('type') || hashParams.get('type')
      const code = searchParams.get('code') || hashParams.get('code')

      // 2. Remove sensitive token parameters from the visible browser address bar immediately
      try {
        window.history.replaceState({}, '', '/auth/reset-password')
      } catch {
        // Ignore History API error
      }

      // 3. Handle explicit error parameters returned from provider or Supabase
      if (errorParam) {
        let msg = 'This password reset link is invalid or has expired. Please request a new link.'
        if (errorParam === 'access_denied' || errorCode === 'otp_expired') {
          msg = 'This password reset link has expired. Please request a new link.'
        } else if (errorDescription) {
          msg = decodeURIComponent(errorDescription.replace(/\+/g, ' '))
        }
        setVerificationError(msg)
        setCheckingSession(false)
        return
      }

      // 4. Primary Flow: TokenHash-based Recovery (Supports any browser without PKCE verifier dependencies)
      if (tokenHash) {
        if (rawType !== 'recovery') {
          setVerificationError('Invalid verification type. Expected password recovery link.')
          setCheckingSession(false)
          return
        }

        if (!recoveryClient) {
          setVerificationError('Authentication service is not configured.')
          setCheckingSession(false)
          return
        }

        try {
          const { data, error: otpError } = await recoveryClient.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          })

          if (otpError) {
            setVerificationError(
              otpError.message ||
                'This password reset link is invalid or has expired. Please request a new link.'
            )
            setCheckingSession(false)
            return
          }

          if (data.session) {
            setActiveClientType('recovery')
            setIsRecoveryValid(true)
            setCheckingSession(false)
            return
          }
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : 'Unable to verify recovery link.'
          setVerificationError(msg)
          setCheckingSession(false)
          return
        }
      }

      // 5. Page Refresh Check: Verify if an isolated recovery session already exists in sessionStorage
      if (recoveryClient) {
        try {
          const { data: recoverySessionData } = await recoveryClient.auth.getSession()
          if (recoverySessionData?.session) {
            setActiveClientType('recovery')
            setIsRecoveryValid(true)
            setCheckingSession(false)
            return
          }
        } catch {
          // Ignore session read error
        }
      }

      // 6. Backward Compatibility: Existing PKCE Code flow in same browser
      if (code && supabase) {
        setActiveClientType('primary')
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'PASSWORD_RECOVERY' && session) {
            setIsRecoveryValid(true)
            setCheckingSession(false)
          }
        })

        // Safety timeout for PKCE code exchange
        const timer = setTimeout(() => {
          setCheckingSession((current) => {
            if (current) {
              setVerificationError(
                'This password reset link is invalid, expired, or opened in a different browser. Please request a new link.'
              )
              return false
            }
            return current
          })
          subscription.unsubscribe()
        }, 4000)

        return () => {
          clearTimeout(timer)
          subscription.unsubscribe()
        }
      }

      // 7. No valid parameters or session found: Fail closed
      setVerificationError(
        'No active password reset request was found. Please request a new password reset link.'
      )
      setCheckingSession(false)
    }

    void initializeRecoverySession()
  }, [recoveryClient])

  // Handle Form Submission
  const handleSubmitNewPassword = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)

    // 1. Password validation
    if (!newPassword) {
      setFormError('Please enter a new password.')
      return
    }

    if (newPassword.length < 6) {
      setFormError('Password must be at least 6 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    // Basic password strength check
    if (newPassword.toLowerCase() === 'password' || newPassword === '123456') {
      setFormError('Please choose a stronger password.')
      return
    }

    const clientToUse = activeClientType === 'recovery' ? recoveryClient : supabase
    if (!clientToUse) {
      setFormError('Authentication service is not configured.')
      return
    }

    setIsSubmitting(true)

    try {
      // 2. Confirm recovery session is still active
      const {
        data: { session },
      } = await clientToUse.auth.getSession()

      if (!session) {
        setFormError(
          'Your password reset session has expired. Please request a new reset link.'
        )
        setIsSubmitting(false)
        return
      }

      // 3. Update user password through the isolated recovery client
      const { data, error } = await clientToUse.auth.updateUser({
        password: newPassword,
      })

      if (error) {
        let msg = error.message || 'Failed to update password. Please try again.'
        if (
          error.message.toLowerCase().includes('weak') ||
          error.message.toLowerCase().includes('pwned')
        ) {
          msg = 'Password is too weak. Please choose a stronger password.'
        }
        setFormError(msg)
        setIsSubmitting(false)
        return
      }

      if (data.user) {
        setNewPassword('')
        setConfirmPassword('')
        setIsSuccess(true)
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'An error occurred while updating your password.'
      setFormError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle Return to Sign In after successful update
  const handleReturnToSignIn = async () => {
    // 1. Cleanly sign out temporary recovery session without touching existing browser accounts
    try {
      if (activeClientType === 'recovery' && recoveryClient) {
        await recoveryClient.auth.signOut({ scope: 'local' })
      } else if (supabase) {
        await supabase.auth.signOut({ scope: 'local' })
      }
    } catch {
      // Ignore local sign out error
    }

    // 2. Clear only recovery-specific storage
    try {
      if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
        window.sessionStorage.removeItem(RECOVERY_STORAGE_KEY)
      }
      window.history.replaceState({}, '', '/')
    } catch {
      // Ignore History API error
    }

    onOpenSignIn()
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-neutral-200 shadow-xl overflow-hidden p-5 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Brand Header */}
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
            O
          </div>
          <span className="font-extrabold tracking-wide text-lg text-neutral-900">OLTREX</span>
        </div>

        {/* 1. Checking / Validating State */}
        {checkingSession && (
          <div className="text-center py-6 space-y-4">
            <Loader2 className="w-8 h-8 text-neutral-900 animate-spin mx-auto" />
            <h2 className="text-lg font-bold text-neutral-900 tracking-tight">
              Verifying Reset Request
            </h2>
            <p className="text-xs text-neutral-500 leading-relaxed max-w-xs mx-auto">
              Please wait while we validate your password recovery link...
            </p>
          </div>
        )}

        {/* 2. Success State */}
        {!checkingSession && isSuccess && (
          <div className="text-center py-6 space-y-5 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200 shadow-xs">
              <CheckCircle2 className="w-9 h-9 stroke-[2.2] animate-in zoom-in-75 duration-300" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-neutral-900 tracking-tight">
                Password Updated Successfully!
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed max-w-sm mx-auto">
                Your password has been changed. You can now sign in using your new password.
              </p>
            </div>

            <div className="pt-4 border-t border-neutral-100 flex justify-center">
              <button
                type="button"
                onClick={handleReturnToSignIn}
                className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-black text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
              >
                <span>Return to Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* 3. Password Reset Form State */}
        {!checkingSession && !isSuccess && isRecoveryValid && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="text-center space-y-1.5 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 text-neutral-800 flex items-center justify-center mx-auto mb-3 border border-neutral-200 shadow-2xs">
                <ShieldCheck className="w-6 h-6 stroke-[2]" />
              </div>
              <h2 className="text-xl font-bold text-neutral-900 tracking-tight">
                Reset Your Password
              </h2>
              <p className="text-xs text-neutral-500 leading-relaxed max-w-xs mx-auto">
                Enter a new secure password for your OLTREX account.
              </p>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitNewPassword} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  New Password (min. 6 characters)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-600 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-600 transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <p className="text-[11px] text-amber-600 font-medium">
                  Passwords do not match yet.
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-black text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50 mt-2"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Update Password'
                )}
              </button>
            </form>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={onNavigateHome}
                className="text-neutral-500 hover:text-neutral-900 text-xs font-medium transition-colors cursor-pointer"
              >
                Return to Public Home
              </button>
            </div>
          </div>
        )}

        {/* 4. Verification / Session Error State */}
        {!checkingSession && !isSuccess && !isRecoveryValid && (
          <div className="text-center py-6 space-y-4 animate-in fade-in duration-200">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <AlertCircle className="w-8 h-8 stroke-[2]" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900 tracking-tight">
              Password Reset Failed
            </h2>
            <p className="text-xs text-red-700 bg-red-50 p-3 rounded-xl border border-red-200 leading-relaxed max-w-sm mx-auto">
              {verificationError ||
                'This password reset link is invalid or has expired. Please request a new link.'}
            </p>
            <div className="pt-4 border-t border-neutral-100 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onOpenSignIn()}
                className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Return to Sign In / Request Reset</span>
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="w-full py-2 px-4 text-neutral-500 hover:text-neutral-900 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Go to Public Home</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
