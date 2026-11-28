import type { FC } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface ConfirmModalProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  confirmLabel?: string
  cancelText?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'primary'
  isDestructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export const ConfirmModal: FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText,
  confirmLabel,
  cancelText,
  cancelLabel,
  variant,
  isDestructive,
  onConfirm,
  onCancel,
}) => {
  const resolvedVariant = variant || (isDestructive ? 'danger' : 'warning')
  const resolvedConfirmText = confirmLabel || confirmText || 'Confirm'
  const resolvedCancelText = cancelLabel || cancelText || 'Cancel'

  useModalScrollLock(isOpen)

  if (!isOpen) return null

  const getConfirmButtonClasses = () => {
    switch (resolvedVariant) {
      case 'danger':
        return 'bg-red-600 hover:bg-red-700 text-white'
      case 'warning':
        return 'bg-[#C65D36] hover:bg-[#A94A2B] text-white'
      case 'primary':
      default:
        return 'bg-[#24211F] hover:bg-black text-white'
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overscroll-contain animate-in fade-in duration-150"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 max-w-sm w-full max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 overscroll-contain animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start gap-3.5">
          <div className={`p-2.5 rounded-xl shrink-0 ${variant === 'danger' ? 'bg-red-50 text-red-600' : 'bg-[#F6E7DF] text-[#C65D36]'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-base font-bold text-[#24211F]">{title}</h4>
            <p className="text-xs text-[#716A64] mt-1 leading-relaxed break-words">{message}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-3 border-t border-[#E5DDD5]">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
          >
            {resolvedCancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer ${getConfirmButtonClasses()}`}
          >
            {resolvedConfirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
