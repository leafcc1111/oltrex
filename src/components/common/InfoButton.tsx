import { useState, useRef, useEffect } from 'react'
import type { FC } from 'react'
import { Info, X } from 'lucide-react'
import type { FieldGuidance } from '../../data/planningGuidance'

interface InfoButtonProps {
  guidance: FieldGuidance
  className?: string
  align?: 'auto' | 'left' | 'right' | 'center'
}

export const InfoButton: FC<InfoButtonProps> = ({
  guidance,
  className = '',
  align = 'auto',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [placement, setPlacement] = useState<{
    horizontal: 'left' | 'right' | 'center'
    vertical: 'bottom' | 'top'
  }>({
    horizontal: 'left',
    vertical: 'bottom',
  })

  const popoverRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const computePlacement = () => {
    if (align !== 'auto') {
      return { horizontal: align, vertical: 'bottom' as const }
    }
    if (!buttonRef.current) {
      return { horizontal: 'left' as const, vertical: 'bottom' as const }
    }

    const rect = buttonRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    // Horizontal placement: if button is in right half of screen, align right edge
    const isRightHalf = rect.left + rect.width / 2 > viewportWidth * 0.55
    const horizontal: 'left' | 'right' = isRightHalf ? 'right' : 'left'

    // Vertical placement: if button is too close to bottom of screen, open upwards
    const spaceBelow = viewportHeight - rect.bottom
    const spaceAbove = rect.top
    const vertical: 'bottom' | 'top' = spaceBelow < 250 && spaceAbove > 250 ? 'top' : 'bottom'

    return { horizontal, vertical }
  }

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isOpen) {
      setPlacement(computePlacement())
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  // Close on click outside or escape key
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const getPositionClasses = () => {
    const vClass = placement.vertical === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
    let hClass = 'left-0 origin-top-left'

    if (placement.horizontal === 'right') {
      hClass = 'right-0 origin-top-right'
    } else if (placement.horizontal === 'center') {
      hClass = 'left-1/2 -translate-x-1/2 origin-top'
    }

    return `${vClass} ${hClass}`
  }

  return (
    <div className={`relative inline-flex items-center text-left ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={`Learn more about ${guidance.title}`}
        aria-expanded={isOpen}
        className={`p-1 rounded-full text-[#716A64] hover:text-[#C65D36] hover:bg-[#F6E7DF]/60 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C65D36]/30 ${
          isOpen ? 'text-[#C65D36] bg-[#F6E7DF]' : ''
        }`}
        title={`Information: ${guidance.title}`}
      >
        <Info className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          role="tooltip"
          className={`absolute w-72 sm:w-80 max-w-[calc(100vw-2rem)] p-4 bg-white rounded-2xl border border-[#E5DDD5] shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150 text-left ${getPositionClasses()}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E5DDD5]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#C65D36] shrink-0" />
              <h5 className="font-bold text-[13px] text-[#24211F] truncate leading-tight">
                {guidance.title}
              </h5>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 -mr-1 text-neutral-400 hover:text-[#24211F] rounded-lg hover:bg-[#F6F3EE] transition-colors cursor-pointer shrink-0"
              aria-label="Close information"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="space-y-2.5 pt-2.5 text-xs text-[#24211F] leading-relaxed">
            <div>
              <span className="font-bold text-[#C65D36] block text-[10px] uppercase tracking-wider mb-0.5">
                What to enter
              </span>
              <p className="text-[#3A3532] text-left leading-normal">{guidance.what}</p>
            </div>

            {guidance.why && (
              <div>
                <span className="font-bold text-[#716A64] block text-[10px] uppercase tracking-wider mb-0.5">
                  Why it matters
                </span>
                <p className="text-[#554E48] text-left leading-normal">{guidance.why}</p>
              </div>
            )}

            {guidance.example && (
              <div className="pt-2 border-t border-[#E5DDD5]/60 bg-[#F6F3EE]/60 -mx-4 -mb-4 p-3 rounded-b-2xl">
                <span className="font-semibold text-[#716A64] block text-[10px] uppercase tracking-wider">
                  Example
                </span>
                <p className="text-xs font-mono font-medium text-[#24211F] text-left mt-0.5">
                  {guidance.example}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
