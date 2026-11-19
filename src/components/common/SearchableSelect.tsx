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

  const openDropdown = () => {
    setSearch('')
    setHighlightedIndex(0)
    setIsOpen(true)
  }

  const toggleDropdown = () => {
    if (isOpen) {
      setIsOpen(false)
    } else {
      openDropdown()
    }
  }

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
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
      if (!disabled) openDropdown()
    }
  }

  return (
    <div className="space-y-1.5 relative" ref={containerRef}>
      {label && (
        <label htmlFor={id} className="block text-[14px] font-semibold text-[#24211F]">
          {label} {required && <span className="text-[#C65D36]">*</span>}
        </label>
      )}

      <button
        ref={triggerButtonRef}
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => !disabled && toggleDropdown()}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full px-4 py-2.5 text-left text-[14px] bg-white rounded-lg border transition-all duration-200 flex items-center justify-between gap-2 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] ${
          error
            ? 'border-red-400 bg-red-50/20'
            : disabled
            ? 'border-[#E5DDD5] bg-[#F6F3EE]/60 text-neutral-400 cursor-not-allowed'
            : 'border-[#E5DDD5] hover:border-[#C65D36]'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={`truncate ${selectedOption ? 'text-[#24211F] font-medium' : 'text-[#716A64]/70'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-[#716A64] shrink-0" />
      </button>

      {error && <p className="text-[13px] text-red-600 mt-1">{error}</p>}

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-[#E5DDD5] rounded-xl shadow-xl overflow-hidden animate-in fade-in duration-150">
          <div className="p-2.5 border-b border-[#E5DDD5] bg-[#F6F3EE]/60 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-[#716A64] shrink-0" />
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
              className="w-full text-[14px] bg-transparent border-none outline-none text-[#24211F] placeholder-[#716A64]/70 font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="p-1 text-[#716A64] hover:text-[#24211F]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 divide-y divide-[#E5DDD5]/40" role="listbox">
            {filteredOptions.length === 0 ? (
              <div className="py-5 text-center text-[13px] text-[#716A64]">No matching options found</div>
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
                    className={`px-3.5 py-2.5 text-[14px] rounded-lg cursor-pointer flex items-center justify-between gap-3 transition-colors duration-150 ${
                      isHighlighted
                        ? 'bg-[#F6E7DF] text-[#24211F] font-medium'
                        : isSelected
                        ? 'bg-[#F6E7DF] text-[#C65D36] font-semibold'
                        : 'text-[#24211F] hover:bg-[#F6F3EE]'
                    }`}
                  >
                    <div className="truncate">
                      <div className="font-medium truncate">{opt.label}</div>
                      {opt.sub && <div className="text-[12px] text-[#716A64] truncate">{opt.sub}</div>}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#C65D36] shrink-0" />}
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
