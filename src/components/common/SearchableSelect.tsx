import { useState, useRef, useEffect } from 'react'
import type { FC, KeyboardEvent } from 'react'
import { ChevronDown, Search, Check, X } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  sub?: string
}

interface SearchableSelectProps {
  label?: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: string
  id?: string
  onNextFocus?: () => void
}

export const SearchableSelect: FC<SearchableSelectProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option...',
  disabled = false,
  required = false,
  error,
  id,
  onNextFocus,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const triggerButtonRef = useRef<HTMLButtonElement>(null)

  const selectedOption = options.find((opt) => opt.value === value)

  // Filter options based on search query
  const filteredOptions = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(search.toLowerCase()) ||
      (opt.sub && opt.sub.toLowerCase().includes(search.toLowerCase()))
  )

  useEffect(() => {
    if (isOpen) {
      setSearch('')
      setHighlightedIndex(0)
      setTimeout(() => {
        searchInputRef.current?.focus()
      }, 50)
    }
  }, [isOpen])

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (val: string) => {
    onChange(val)
    setIsOpen(false)
    triggerButtonRef.current?.focus()
    if (onNextFocus) {
      setTimeout(onNextFocus, 60)
    }
  }

  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : filteredOptions.length - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filteredOptions[highlightedIndex]) {
        handleSelect(filteredOptions[highlightedIndex].value)
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setIsOpen(false)
      triggerButtonRef.current?.focus()
    } else if (e.key === 'Tab') {
      setIsOpen(false)
    }
  }

  const handleTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault()
      if (!disabled) setIsOpen(true)
    }
  }

  return (
    <div className="space-y-1.5 relative" ref={containerRef}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#262B27]">
          {label} {required && <span className="text-red-600">*</span>}
        </label>
      )}

      <button
        ref={triggerButtonRef}
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full px-3.5 py-2.5 text-left text-xs bg-white rounded-lg border transition-all flex items-center justify-between gap-2 shadow-xs focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] ${
          error
            ? 'border-red-400 bg-red-50/20'
            : disabled
            ? 'border-[#E5DED2] bg-[#F5F2EA]/60 text-neutral-400 cursor-not-allowed'
            : 'border-[#E5DED2] hover:border-[#AD8B5E]'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={`truncate ${selectedOption ? 'text-[#262B27] font-medium' : 'text-neutral-400'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
      </button>

      {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-[#E5DED2] rounded-xl shadow-lg overflow-hidden animate-in fade-in duration-100">
          <div className="p-2 border-b border-[#E5DED2] bg-[#FAF8F5] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setHighlightedIndex(0)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Type to search..."
              className="w-full text-xs bg-transparent border-none outline-none text-[#262B27] placeholder-neutral-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="p-0.5 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-1 divide-y divide-[#E5DED2]/30" role="listbox">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-neutral-400">No matching options</div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value
                const isHighlighted = idx === highlightedIndex

                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`px-3 py-2 text-xs rounded-md cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                      isHighlighted
                        ? 'bg-[#DCE5DC] text-[#29483D] font-medium'
                        : isSelected
                        ? 'bg-[#F5F2EA] text-[#29483D] font-medium'
                        : 'text-[#262B27] hover:bg-[#F5F2EA]'
                    }`}
                  >
                    <div className="truncate">
                      <div className="font-medium truncate">{opt.label}</div>
                      {opt.sub && <div className="text-[10px] text-neutral-500 truncate">{opt.sub}</div>}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#29483D] shrink-0" />}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
