import type { FC } from 'react'
import { Lock, X } from 'lucide-react'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface UnderDevelopmentModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  message?: string
}

export const UnderDevelopmentModal: FC<UnderDevelopmentModalProps> = ({
  isOpen,
  onClose,
  title = 'Under Development',
  message = "This section is currently under development. We're working to introduce milestone and construction progress tracking in a future update.",
}) => {
  useModalScrollLock(isOpen)

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl p-4 sm:p-6 space-y-4 animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-800 shrink-0">
            <Lock className="w-5 h-5 stroke-[2]" />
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

        <div>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-neutral-100 text-neutral-600 border border-neutral-200 mb-2">
            Feature Preview
          </div>
          <h3 className="text-base font-bold text-neutral-900 tracking-tight">
            {title}
          </h3>
          <p className="text-xs text-neutral-500 leading-relaxed mt-2">
            {message}
          </p>
        </div>

        <div className="pt-3 border-t border-neutral-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-xs"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  )
}
