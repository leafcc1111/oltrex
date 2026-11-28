import type { FC } from 'react'
import { X, CheckCircle2, Shield, LogOut, ArrowRight, Layers } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface AccountConnectedModalProps {
  isOpen: boolean
  onClose: () => void
}

export const AccountConnectedModal: FC<AccountConnectedModalProps> = ({ isOpen, onClose }) => {
  const { user, signOut } = useAuth()

  useModalScrollLock(isOpen)

  if (!isOpen || !user) return null

  const userEmail = user.email || 'Verified User'
  const userMetadata = user.user_metadata || {}
  const displayName =
    userMetadata.full_name || userMetadata.name || userEmail.split('@')[0]
  const avatarUrl = userMetadata.avatar_url || userMetadata.picture

  const handleSignOut = async () => {
    await signOut()
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-neutral-200 bg-neutral-50 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Google Account Connected
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 text-neutral-400 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
          {/* User Profile Card */}
          <div className="flex items-start gap-3.5 p-3.5 bg-neutral-50 rounded-xl border border-neutral-200">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shadow-xs"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold text-base shadow-xs">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-xs font-bold text-neutral-900 truncate">
                  {displayName}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-100 text-neutral-700 border border-neutral-200">
                  Verified
                </span>
              </div>
              <p className="text-xs text-neutral-500 truncate font-mono">{userEmail}</p>
              <p className="text-[10px] text-neutral-400 mt-1 font-mono">
                ID: {user.id.slice(0, 8)}...{user.id.slice(-4)}
              </p>
            </div>
          </div>

          {/* Architecture Status Callout */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-neutral-500" />
              <span>Identity Architecture</span>
            </h3>

            <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 leading-relaxed space-y-2">
              <p>
                Your Google OAuth session is active with PKCE session persistence.
              </p>
              <p>
                In OLTREX, <strong>one account supports dual role-specific profiles</strong>:
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-neutral-900 font-medium pt-0.5">
                <li>Homeowner Profile (residential house planning &amp; briefs)</li>
                <li>Contractor Profile (civil trades, service areas &amp; tenders)</li>
              </ul>
            </div>
          </div>

          {/* Security & Sample Data Disclosure */}
          <div className="flex items-start gap-2 text-xs text-neutral-500 p-2.5 bg-white rounded-xl border border-neutral-200">
            <Shield className="w-3.5 h-3.5 text-neutral-700 shrink-0 mt-0.5" />
            <span>
              <strong>Data Isolation:</strong> Sample reference data remains isolated from your authenticated account records.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3.5 sm:px-6 bg-neutral-50 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-lg transition-colors cursor-pointer"
          >
            <span>Close</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
