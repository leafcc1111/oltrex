import type { FC } from 'react'
import { X, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface SignInModalProps {
  isOpen: boolean
  onClose: () => void
}

export const SignInModal: FC<SignInModalProps> = ({ isOpen, onClose }) => {
  const { signInWithGoogle, isSigningIn, authError, clearAuthError, isConfigured } = useAuth()

  useModalScrollLock(isOpen)

  if (!isOpen) return null

  const handleGoogleSignIn = async () => {
    clearAuthError()
    await signInWithGoogle()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full shadow-2xl overflow-hidden my-8 animate-in zoom-in-95 duration-150"
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 pt-6 pb-2">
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
            className="p-1.5 text-neutral-400 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-4">
          <h2 className="text-xl font-bold text-neutral-900 tracking-tight mb-1.5">
            Sign In to OLTREX
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed mb-5">
            Sign in with your verified Google account to persist real project data and unlock tender submissions.
          </p>

          {/* Error Banner */}
          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold block">Authentication Error</span>
                <span>{authError}</span>
              </div>
            </div>
          )}

          {/* Configuration Warning if applicable */}
          {!isConfigured && (
            <div className="mb-4 p-3 bg-neutral-50 border border-neutral-200 rounded-xl flex items-start gap-2.5 text-xs text-neutral-700">
              <AlertCircle className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold block text-neutral-900">Notice</span>
                <span>
                  Supabase environment keys are not configured. You can continue exploring in interactive sandbox mode.
                </span>
              </div>
            </div>
          )}

          {/* Continue with Google Action Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSigningIn}
            className="w-full py-2.5 px-4 rounded-xl border border-neutral-300 hover:border-neutral-900 bg-white hover:bg-neutral-50 text-neutral-900 font-medium text-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed group focus:outline-none focus:ring-1 focus:ring-neutral-900"
          >
            {isSigningIn ? (
              <>
                <Loader2 className="w-4 h-4 text-neutral-900 animate-spin" />
                <span>Redirecting to Google...</span>
              </>
            ) : (
              <>
                {/* Official Google G Logo */}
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
                <span className="font-semibold text-neutral-800">Continue with Google</span>
              </>
            )}
          </button>

          {/* Privacy & Architecture Notice */}
          <div className="mt-5 pt-4 border-t border-neutral-100 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-neutral-500">
              <ShieldCheck className="w-3.5 h-3.5 text-neutral-700 shrink-0 mt-0.5" />
              <span>
                <strong>Verified Google Identity:</strong> We access only verified email and name. No passwords are collected.
              </span>
            </div>

            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 leading-relaxed">
              <span className="font-semibold text-neutral-900">One Account: </span>
              <span>
                One Google identity connects to both Homeowner and Contractor workspaces.
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between text-xs">
          <span className="text-neutral-500">
            Exploring?
          </span>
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
