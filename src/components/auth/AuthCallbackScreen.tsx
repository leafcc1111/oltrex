import { useEffect, useState, useRef } from 'react'
import type { FC } from 'react'
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  LogOut,
  Mail,
  Home,
  ShieldCheck,
} from 'lucide-react'
import type { Session, EmailOtpType } from '@supabase/supabase-js'
import { supabase, createTemporarySupabaseClient } from '../../services/supabaseClient'
import {
  getPendingSignupMarker,
  clearPendingSignupMarker,
  matchesPendingSignup,
} from '../../services/signupMarker'
import { isPKCEVerifierMissingError } from '../../services/pkceError'
import { useAuth } from '../../context/useAuth'

interface AuthCallbackScreenProps {
  onNavigateHome: () => void
  onNavigateToOnboarding?: () => void
  onOpenSignIn: (initialError?: string | null) => void
}

type CallbackStatus =
  | 'verifying'
  | 'same-browser-success'
  | 'conflicting-session'
  | 'recovery-notice'
  | 'error'

export const AuthCallbackScreen: FC<AuthCallbackScreenProps> = ({
  onNavigateHome,
  onNavigateToOnboarding,
  onOpenSignIn,
}) => {
  const { setAuthSession, user: currentAuthUser, signOut } = useAuth()

  const [status, setStatus] = useState<CallbackStatus>('verifying')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null)
  const [pendingSession, setPendingSession] = useState<Session | null>(null)
  const [activeSessionEmail, setActiveSessionEmail] = useState<string | null>(null)
  const [tabCloseBlocked, setTabCloseBlocked] = useState<boolean>(false)

  // Prevent duplicate execution under React StrictMode mounting
  const hasExecutedRef = useRef(false)

  useEffect(() => {
    if (hasExecutedRef.current) return
    hasExecutedRef.current = true

    const processAuthCallback = async () => {
      // 1. Extract parameters from both search query and hash fragment
      const searchParams = new URLSearchParams(window.location.search)
      const hash = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash
      const hashParams = new URLSearchParams(hash)

      const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash')
      const rawType = searchParams.get('type') || hashParams.get('type') || 'signup'
      const code = searchParams.get('code') || hashParams.get('code')

      const errorParam = searchParams.get('error') || hashParams.get('error')
      const errorCode = searchParams.get('error_code') || hashParams.get('error_code')
      const errorDescription =
        searchParams.get('error_description') || hashParams.get('error_description')

      // 2. Clean sensitive tokens and codes from the browser address bar immediately
      try {
        window.history.replaceState({}, '', '/auth/callback')
      } catch {
        // Ignore History API errors
      }

      // 3. Handle explicit error parameters returned from provider or Supabase
      if (errorParam) {
        let msg = 'Authentication could not be completed.'
        if (errorParam === 'access_denied' || errorCode === 'otp_expired') {
          msg = 'This confirmation link has expired or has already been used.'
        } else if (errorDescription) {
          msg = decodeURIComponent(errorDescription.replace(/\+/g, ' '))
        }
        setErrorMessage(msg)
        setStatus('error')
        return
      }

      // 4. Distinguish Password Recovery from Signup Confirmation
      if (rawType === 'recovery') {
        setStatus('recovery-notice')
        return
      }

      // Normalize verification type for Supabase TokenHash verification
      const verifyType: EmailOtpType =
        rawType === 'email' || rawType === 'signup' ? 'email' : (rawType as EmailOtpType)

      // 5. Inspect originating browser marker to determine if same-browser
      const pendingMarker = getPendingSignupMarker()
      const isOriginatingBrowser = Boolean(pendingMarker)

      // If no tokens or codes are present in the URL, check if originating browser refreshed
      if (!tokenHash && !code) {
        if (isOriginatingBrowser && currentAuthUser && matchesPendingSignup(currentAuthUser.email)) {
          setStatus('same-browser-success')
          return
        }
        setErrorMessage('Missing verification parameters. Please use the link sent to your email.')
        setStatus('error')
        return
      }

      // 6. Token Hash Verification
      if (tokenHash) {
        if (isOriginatingBrowser && supabase) {
          // SAME BROWSER: Verify directly on the primary client
          try {
            const { data, error } = await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: verifyType,
            })

            if (error) {
              setErrorMessage(error.message || 'This confirmation link has expired or has already been used.')
              setStatus('error')
              return
            }

            if (data.session && data.user) {
              const verifiedUserEmail = data.user.email || pendingMarker?.email || null
              setVerifiedEmail(verifiedUserEmail)

              // Check whether client is already authenticated as a DIFFERENT account
              if (currentAuthUser && currentAuthUser.id !== data.user.id) {
                setPendingSession(data.session)
                setActiveSessionEmail(currentAuthUser.email || 'another user')
                setStatus('conflicting-session')
                return
              }

              // No conflicting session: transfer session and clear pending marker
              clearPendingSignupMarker()
              await setAuthSession(data.session)
              try {
                localStorage.setItem('oltrex_auth_sync', Date.now().toString())
              } catch {
                // Ignore storage error
              }
              setStatus('same-browser-success')
              return
            }

            // Fallback: If OTP verified without returning a full session
            clearPendingSignupMarker()
            setStatus('same-browser-success')
            return
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Unexpected verification error.'
            setErrorMessage(msg)
            setStatus('error')
            return
          }
        } else {
          // DIFFERENT BROWSER:
          // Verify using isolated ephemeral client so we never mutate Browser B's session or storage.
          try {
            const tempClient = createTemporarySupabaseClient()
            if (!tempClient) {
              setErrorMessage('Authentication service is unavailable.')
              setStatus('error')
              return
            }

            const { error: otpError } = await tempClient.auth.verifyOtp({
              token_hash: tokenHash,
              type: verifyType,
            })

            if (otpError) {
              setErrorMessage(otpError.message || 'This confirmation link has expired or has already been used.')
              setStatus('error')
              return
            }

            // Revoke ephemeral session locally immediately
            try {
              await tempClient.auth.signOut({ scope: 'local' })
            } catch {
              // Ignore local cleanup error
            }

            // Successfully verified on backend: display minimal confirmation success card
            setStatus('same-browser-success')
            return
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Unexpected verification error.'
            setErrorMessage(msg)
            setStatus('error')
            return
          }
        }
      }

      // 7. PKCE Code Exchange Fallback
      if (code && supabase) {
        if (isOriginatingBrowser) {
          // SAME BROWSER: Complete PKCE code exchange with primary client
          try {
            const { data, error } = await supabase.auth.exchangeCodeForSession(code)
            if (error) {
              if (isPKCEVerifierMissingError(error)) {
                // If verifier was cleared or unreadable, still treat valid redirect as confirmed
                setStatus('same-browser-success')
                return
              }
              setErrorMessage(error.message || 'Authorization code is invalid or has expired.')
              setStatus('error')
              return
            }

            if (data.session) {
              clearPendingSignupMarker()
              await setAuthSession(data.session)
              try {
                localStorage.setItem('oltrex_auth_sync', Date.now().toString())
              } catch {
                // Ignore storage error
              }
              setStatus('same-browser-success')
              return
            }
          } catch (err: unknown) {
            if (isPKCEVerifierMissingError(err)) {
              setStatus('same-browser-success')
              return
            }
            const msg =
              err instanceof Error
                ? err.message
                : 'Unable to exchange authorization code for an active session.'
            setErrorMessage(msg)
            setStatus('error')
            return
          }
        } else {
          // CROSS-DEVICE / SECONDARY BROWSER:
          // In Browser B, code_verifier is not present in local storage.
          // Supabase server already confirmed the email before redirecting to /auth/callback?code=...
          // Attempt exchange to distinguish missing verifier from invalid/expired codes.
          try {
            const { error } = await supabase.auth.exchangeCodeForSession(code)
            if (error) {
              if (isPKCEVerifierMissingError(error)) {
                // Valid redirect, verifier belongs to Browser A.
                // Supabase confirmed the account. Display minimal success card without touching Browser B.
                setStatus('same-browser-success')
                return
              }
              // Genuinely invalid code or expired link
              setErrorMessage(error.message || 'Authorization code is invalid or has expired.')
              setStatus('error')
              return
            }

            // In case code exchange succeeded without error
            setStatus('same-browser-success')
            return
          } catch (err: unknown) {
            if (isPKCEVerifierMissingError(err)) {
              setStatus('same-browser-success')
              return
            }
            const msg =
              err instanceof Error
                ? err.message
                : 'Unable to exchange authorization code for an active session.'
            setErrorMessage(msg)
            setStatus('error')
            return
          }
        }
      }

      // Missing all tokens and codes
      setErrorMessage('Missing verification parameters. Please use the link sent to your email.')
      setStatus('error')
    }

    void processAuthCallback()
  }, [currentAuthUser, setAuthSession])

  const handleSwitchToConfirmedSession = async () => {
    if (!pendingSession) return
    clearPendingSignupMarker()
    await signOut()
    await setAuthSession(pendingSession)
    if (onNavigateToOnboarding) {
      onNavigateToOnboarding()
    }
  }

  // Automatic tab closure management (5 seconds display duration)
  useEffect(() => {
    if (status !== 'same-browser-success') return

    const timer = setTimeout(() => {
      try {
        if (typeof window !== 'undefined' && window.opener && !window.opener.closed) {
          window.opener.focus()
        }
      } catch {
        // Ignore cross-origin opener focus errors
      }

      try {
        if (typeof window !== 'undefined') {
          window.close()
        }
      } catch {
        // Ignore window.close error
      }

      // If browser blocked programmatic closure, reveal persistent fallback message
      setTimeout(() => {
        setTabCloseBlocked(true)
      }, 300)
    }, 5000)

    return () => clearTimeout(timer)
  }, [status])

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

        {/* 1. Verifying State */}
        {status === 'verifying' && (
          <div className="text-center py-6 space-y-4">
            <Loader2 className="w-8 h-8 text-neutral-900 animate-spin mx-auto" />
            <h2 className="text-lg font-bold text-neutral-900 tracking-tight">Verifying Your Email</h2>
            <p className="text-xs text-neutral-500 leading-relaxed max-w-xs mx-auto">
              Please wait while we confirm your email address and activate your account...
            </p>
          </div>
        )}

        {/* 2. Confirmation Success State (Same-Browser and Different-Browser) */}
        {status === 'same-browser-success' && (
          <div className="text-center py-6 space-y-5 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200 shadow-xs">
              <CheckCircle2 className="w-9 h-9 stroke-[2.2] animate-in zoom-in-75 duration-300" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-neutral-900 tracking-tight">
                Email confirmed successfully!
              </h2>
              <p className="text-sm font-semibold text-neutral-800">
                Your OLTREX account is ready.
              </p>
            </div>

            {!tabCloseBlocked ? (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-neutral-500 font-medium">
                  Returning to OLTREX...
                </p>
                <div className="flex justify-center">
                  <Loader2 className="w-4 h-4 text-neutral-400 animate-spin" />
                </div>
              </div>
            ) : (
              <div className="pt-3 border-t border-neutral-100 space-y-3 animate-in fade-in duration-200">
                <p className="text-xs text-neutral-600 bg-neutral-50 p-3 rounded-xl border border-neutral-200 leading-relaxed font-medium">
                  Your account is confirmed. You can safely close this tab and return to OLTREX.
                </p>
              </div>
            )}
          </div>
        )}

        {/* 3. Conflicting Session State */}
        {status === 'conflicting-session' && (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
              <AlertCircle className="w-8 h-8 stroke-[2]" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900 tracking-tight">Already Signed In</h2>
            <p className="text-xs text-neutral-600 leading-relaxed max-w-sm mx-auto">
              This browser is currently signed in as <strong className="text-neutral-900">{activeSessionEmail}</strong>.
              The link you confirmed belongs to <strong className="text-neutral-900">{verifiedEmail}</strong>.
            </p>
            <div className="pt-4 border-t border-neutral-100 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleSwitchToConfirmedSession}
                className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch to Confirmed Account</span>
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="w-full py-2 px-4 text-neutral-500 hover:text-neutral-900 text-xs font-medium transition-colors cursor-pointer"
              >
                Keep Current Account
              </button>
            </div>
          </div>
        )}

        {/* 4. Password Recovery Notice State */}
        {status === 'recovery-notice' && (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-200">
              <ShieldCheck className="w-8 h-8 stroke-[2]" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900 tracking-tight">Password Reset Link</h2>
            <p className="text-xs text-neutral-600 leading-relaxed max-w-sm mx-auto">
              This link is intended for resetting your account password, not email confirmation.
            </p>
            <div className="pt-4 border-t border-neutral-100 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onOpenSignIn()}
                className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span>Go to Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* 5. Error State */}
        {status === 'error' && (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <AlertCircle className="w-8 h-8 stroke-[2]" />
            </div>
            <h2 className="text-lg font-bold text-neutral-900 tracking-tight">Verification Failed</h2>
            <p className="text-xs text-red-700 bg-red-50 p-3 rounded-xl border border-red-200 leading-relaxed max-w-sm mx-auto">
              {errorMessage || 'This verification link is invalid or has expired.'}
            </p>
            <div className="pt-4 border-t border-neutral-100 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onOpenSignIn()}
                className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Return to Sign In / Resend Link</span>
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
