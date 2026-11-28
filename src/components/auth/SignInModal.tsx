import { useState, useEffect } from 'react'
import type { FC } from 'react'
import { X, ShieldCheck, AlertCircle, Loader2, Mail, Lock, User, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { isEmailRateLimitError, EMAIL_RATE_LIMIT_MESSAGE } from '../../services/authRateLimit'

interface SignInModalProps {
  isOpen: boolean
  onClose: () => void
  initialMode?: 'signin' | 'signup'
  initialError?: string | null
  onSuccess?: () => void
}

type AuthMode = 'signin' | 'signup' | 'forgot' | 'confirmation-sent' | 'reset-sent'

export const SignInModal: FC<SignInModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
  initialError = null,
  onSuccess,
}) => {
  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    isSigningIn,
    authError,
    clearAuthError,
    isConfigured,
  } = useAuth()

  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [clientError, setClientError] = useState<string | null>(initialError)

  // Synchronize initialError if it changes
  useEffect(() => {
    if (initialError) {
      setClientError(initialError)
    }
  }, [initialError])

  // Automatically dismiss modal if authenticated in another tab or context
  useEffect(() => {
    if (user && isOpen) {
      onClose()
      if (onSuccess) onSuccess()
    }
  }, [user, isOpen, onClose, onSuccess])

  useModalScrollLock(isOpen)

  if (!isOpen) return null

  const handleGoogleSignIn = async () => {
    clearAuthError()
    setClientError(null)
    const res = await signInWithGoogle()
    if (!res.error && onSuccess) {
      onSuccess()
    }
  }

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    clearAuthError()
    setClientError(null)

    if (!email.trim() || !password) {
      setClientError('Please enter both email and password.')
      return
    }

    const res = await signInWithEmail(email, password)
    if (!res.error) {
      onClose()
      if (onSuccess) onSuccess()
    }
  }

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    clearAuthError()
    setClientError(null)

    if (!email.trim() || !password) {
      setClientError('Please enter both email and password.')
      return
    }
    if (password.length < 6) {
      setClientError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setClientError('Passwords do not match.')
      return
    }

    const res = await signUpWithEmail(email, password, fullName)
    if (!res.error) {
      if (res.isDuplicate) {
        setClientError(
          'An account with this email already exists. Please sign in or reset your password.'
        )
      } else if (res.requiresConfirmation) {
        setMode('confirmation-sent')
      } else {
        onClose()
        if (onSuccess) onSuccess()
      }
    } else {
      if (isEmailRateLimitError(res.error)) {
        setClientError(EMAIL_RATE_LIMIT_MESSAGE)
      }
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    clearAuthError()
    setClientError(null)

    if (!email.trim()) {
      setClientError('Please enter your account email address.')
      return
    }

    const res = await resetPassword(email)
    if (!res.error) {
      setMode('reset-sent')
    } else {
      if (isEmailRateLimitError(res.error)) {
        setClientError(EMAIL_RATE_LIMIT_MESSAGE)
      }
    }
  }

  const displayedError = clientError || authError

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 text-neutral-900"
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-6 pb-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              O
            </div>
            <div>
              <span className="font-extrabold tracking-wide text-base text-neutral-900">OLTREX</span>
              <span className="text-[10px] uppercase tracking-wider ml-1.5 px-1.5 py-0.5 rounded font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200">
                Auth
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1.5 text-neutral-400 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-4 sm:px-6 py-4 overflow-y-auto overscroll-contain flex-1">
          {mode === 'confirmation-sent' ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-6 h-6 stroke-[2]" />
              </div>
              <h2 className="text-xl font-bold tracking-tight">Check Your Inbox</h2>
              <p className="text-xs text-neutral-500 leading-relaxed max-w-sm mx-auto">
                We sent a confirmation link to <strong className="text-neutral-800">{email}</strong>.
                Please click the link in the email to activate your account before signing in.
              </p>
              <div className="pt-4 border-t border-neutral-100 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setPassword('')
                    setConfirmPassword('')
                  }}
                  className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            </div>
          ) : mode === 'reset-sent' ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-neutral-100 text-neutral-800 flex items-center justify-center mx-auto border border-neutral-200">
                <Mail className="w-6 h-6 stroke-[2]" />
              </div>
              <h2 className="text-xl font-bold tracking-tight">Password Reset Sent</h2>
              <div className="space-y-2 max-w-sm mx-auto">
                <p className="text-xs text-neutral-500 leading-relaxed">
                  If an account exists for <strong className="text-neutral-800">{email}</strong>, you will receive password reset instructions.
                </p>
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  Didn't receive the email? Please check your Spam or Junk folder too.
                </p>
              </div>
              <div className="pt-4 border-t border-neutral-100 flex justify-center">
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          ) : mode === 'forgot' ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setClientError(null)
                  clearAuthError()
                }}
                className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 mb-3 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
              <h2 className="text-xl font-bold tracking-tight mb-1">Reset Password</h2>
              <p className="text-xs text-neutral-500 mb-5 leading-relaxed">
                Enter your email address and we will send you a secure link to reset your account password.
              </p>

              {displayedError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="flex-1">{displayedError}</span>
                </div>
              )}

              <form onSubmit={handleForgotPassword} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-black text-white font-medium text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSigningIn ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Reset Link'}
                </button>
              </form>
            </div>
          ) : (
            <div>
              {/* Sign In vs Sign Up Tabs */}
              <div className="flex border-b border-neutral-200 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setClientError(null)
                    clearAuthError()
                  }}
                  className={`pb-2.5 text-xs font-bold transition-colors cursor-pointer mr-6 ${
                    mode === 'signin'
                      ? 'text-neutral-900 border-b-2 border-neutral-900'
                      : 'text-neutral-400 hover:text-neutral-700'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup')
                    setClientError(null)
                    clearAuthError()
                  }}
                  className={`pb-2.5 text-xs font-bold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'text-neutral-900 border-b-2 border-neutral-900'
                      : 'text-neutral-400 hover:text-neutral-700'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Error Banner */}
              {displayedError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-semibold block">Authentication Notice</span>
                    <span>{displayedError}</span>
                  </div>
                </div>
              )}

              {/* Config Warning */}
              {!isConfigured && (
                <div className="mb-4 p-3 bg-neutral-50 border border-neutral-200 rounded-xl flex items-start gap-2.5 text-xs text-neutral-700">
                  <AlertCircle className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-semibold block text-neutral-900">Sandbox Preview Mode</span>
                    <span>
                      Supabase keys not detected. You can explore the platform in interactive preview mode.
                    </span>
                  </div>
                </div>
              )}

              {/* Continue with Google Action Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="w-full py-2.5 px-4 rounded-xl border border-neutral-300 hover:border-neutral-900 bg-white hover:bg-neutral-50 text-neutral-900 font-medium text-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed group focus:outline-none focus:ring-1 focus:ring-neutral-900 mb-4"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 className="w-4 h-4 text-neutral-900 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span className="font-semibold text-neutral-800">
                      {mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
                    </span>
                  </>
                )}
              </button>

              <div className="relative flex items-center justify-center my-4">
                <div className="border-t border-neutral-200 w-full" />
                <span className="bg-white px-3 text-[11px] font-medium text-neutral-400 uppercase tracking-wider absolute">
                  Or with email
                </span>
              </div>

              {/* Email Form */}
              {mode === 'signin' ? (
                <form onSubmit={handleEmailSignIn} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold text-neutral-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot')
                          setClientError(null)
                        }}
                        className="text-[11px] text-neutral-500 hover:text-neutral-900 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-black text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50 mt-2"
                  >
                    {isSigningIn ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In with Email'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailSignUp} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your Name"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                      Password (min. 6 characters)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-black text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50 mt-2"
                  >
                    {isSigningIn ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Account'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Privacy Notice */}
          <div className="mt-5 pt-3.5 border-t border-neutral-100 flex items-start gap-2 text-[11px] text-neutral-500">
            <ShieldCheck className="w-3.5 h-3.5 text-neutral-700 shrink-0 mt-0.5" />
            <span>
              Secure credentials managed by Supabase Authentication. One account supports both Homeowner and Contractor profiles.
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 bg-neutral-50 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-neutral-500">Exploring?</span>
          <button
            type="button"
            onClick={onClose}
            className="font-medium text-neutral-900 hover:underline transition-colors cursor-pointer"
          >
            Continue in Guest Demo &rarr;
          </button>
        </div>
      </div>
    </div>
  )
}
