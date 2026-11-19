import { useEffect } from 'react'

/**
 * Tracks the count of actively open modals so nested or sequential modals
 * don't prematurely unlock the body scroll until ALL modals are closed.
 */
let activeModalCount = 0
let originalOverflow = ''
let originalPaddingRight = ''

export function lockBodyScroll() {
  if (typeof document === 'undefined') return

  if (activeModalCount === 0) {
    originalOverflow = document.body.style.overflow
    originalPaddingRight = document.body.style.paddingRight

    // Prevent layout shift when scrollbar disappears
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`
    }
  }
  activeModalCount++
}

export function unlockBodyScroll() {
  if (typeof document === 'undefined') return

  activeModalCount = Math.max(0, activeModalCount - 1)
  if (activeModalCount === 0) {
    document.body.style.overflow = originalOverflow
    document.body.style.paddingRight = originalPaddingRight
  }
}

/**
 * React hook to automatically lock body scrolling when a modal is mounted/open
 * and restore it when closed or unmounted.
 */
export function useModalScrollLock(isOpen: boolean = true) {
  useEffect(() => {
    if (!isOpen) return

    lockBodyScroll()
    return () => {
      unlockBodyScroll()
    }
  }, [isOpen])
}
