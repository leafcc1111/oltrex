import type { KeyboardEvent } from 'react'

/**
 * Handles Enter key progression through form fields.
 * Validates that Enter does not accidentally submit the form before completion,
 * and moves focus smoothly to the next focusable enabled field.
 */
export function handleEnterKeyNavigation(
  e: KeyboardEvent<HTMLElement>,
  formContainerRef?: HTMLElement | null
) {
  if (e.key !== 'Enter') return

  const target = e.target as HTMLElement
  if (!target) return

  // Preserve normal newline behaviour for multiline textareas
  if (target.tagName.toLowerCase() === 'textarea') {
    return
  }

  // Preserve normal Enter key for buttons (e.g. submit or trigger actions)
  if (target.tagName.toLowerCase() === 'button') {
    return
  }

  // Prevent default submission
  e.preventDefault()

  // Find container
  const container = formContainerRef || target.closest('form') || target.closest('[data-form-container]') || document.body
  if (!container) return

  // Query all eligible focusable elements
  const focusableSelector = [
    'input:not([disabled]):not([type="hidden"]):not([type="submit"]):not([type="button"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'button[type="button"]:not([disabled])',
    'button[type="submit"]:not([disabled])',
    '[tabindex]:not([tabindex="-1"]):not([disabled])',
  ].join(', ')

  const allFocusables = Array.from(container.querySelectorAll<HTMLElement>(focusableSelector))
    .filter((el) => el.offsetParent !== null) // only visible elements

  const currentIndex = allFocusables.indexOf(target)
  if (currentIndex >= 0 && currentIndex < allFocusables.length - 1) {
    const nextElement = allFocusables[currentIndex + 1]
    nextElement.focus()
  }
}
