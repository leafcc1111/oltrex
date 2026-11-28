import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { X, Lock, AlertCircle, CheckCircle2 } from 'lucide-react'
import type { HomeownerProfile } from '../../types/profile'
import { validateHomeownerProfile } from '../../services/profileStorage'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface HomeownerProfileModalProps {
  isOpen: boolean
  profile: HomeownerProfile | null
  defaultName?: string | null
  defaultEmail?: string | null
  onSave: (updated: Omit<HomeownerProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}

interface InnerFormProps {
  profile: HomeownerProfile | null
  defaultName?: string | null
  defaultEmail?: string | null
  onSave: (updated: Omit<HomeownerProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}

const HomeownerProfileForm: FC<InnerFormProps> = ({ profile, defaultName, defaultEmail, onSave, onCancel }) => {
  const [fullName, setFullName] = useState(() => profile?.fullName || defaultName || '')
  const [email, setEmail] = useState(() => profile?.email || defaultEmail || '')
  const [phone, setPhone] = useState(() => profile?.phone || '')
  const [city, setCity] = useState(() => profile?.city || '')
  const [state, setState] = useState(() => profile?.state || '')
  const [description, setDescription] = useState(() => profile?.description || '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const result = validateHomeownerProfile({
      fullName,
      email,
      phone,
      city,
      state,
      description,
    })
    setErrors(result.errors)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      city: true,
      state: true,
      description: true,
    })

    const result = validateHomeownerProfile({
      fullName,
      email,
      phone,
      city,
      state,
      description,
    })

    if (!result.isValid) {
      setErrors(result.errors)
      return
    }

    onSave({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      city: city.trim() || undefined,
      state: state.trim() || undefined,
      description: description.trim() || undefined,
      projectsCreated: profile?.projectsCreated || [],
      isSampleData: profile?.isSampleData,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
      {/* Full Name (Required) */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Full Name <span className="text-neutral-500">*</span>
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          onBlur={() => handleBlur('fullName')}
          placeholder="e.g. Aditi Deshmukh"
          className={`w-full px-3 py-2 text-xs rounded-xl border bg-white focus:outline-none transition-all ${
            touched.fullName && errors.fullName
              ? 'border-red-400 focus:ring-1 focus:ring-red-400'
              : 'border-neutral-200 focus:ring-1 focus:ring-neutral-900'
          }`}
        />
        {touched.fullName && errors.fullName && (
          <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errors.fullName}</span>
          </p>
        )}
      </div>

      {/* Email Address (Required) */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Email Address <span className="text-neutral-500">*</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => handleBlur('email')}
          placeholder="e.g. aditi.deshmukh@example.com"
          className={`w-full px-3 py-2 text-xs rounded-xl border bg-white focus:outline-none transition-all font-mono ${
            touched.email && errors.email
              ? 'border-red-400 focus:ring-1 focus:ring-red-400'
              : 'border-neutral-200 focus:ring-1 focus:ring-neutral-900'
          }`}
        />
        {touched.email && errors.email ? (
          <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errors.email}</span>
          </p>
        ) : (
          <p className="mt-1 text-[11px] text-neutral-400">
            Private by default. Used for your profile identity.
          </p>
        )}
      </div>

      {/* Phone Number (Optional) */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Phone Number <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onBlur={() => handleBlur('phone')}
          placeholder="e.g. +91 98220 12345"
          className={`w-full px-3 py-2 text-xs rounded-xl border bg-white focus:outline-none transition-all font-mono ${
            touched.phone && errors.phone
              ? 'border-red-400 focus:ring-1 focus:ring-red-400'
              : 'border-neutral-200 focus:ring-1 focus:ring-neutral-900'
          }`}
        />
        {touched.phone && errors.phone ? (
          <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errors.phone}</span>
          </p>
        ) : (
          <p className="mt-1 text-[11px] text-neutral-400">
            Protected by privacy boundary and hidden from open tenders.
          </p>
        )}
      </div>

      {/* Location: City and State (Optional) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
            City <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune"
            className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
            State <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
          </label>
          <input
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="e.g. Maharashtra"
            className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>
      </div>

      {/* Profile Description (Optional) */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Build Vision / Notes <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Planning a modern 4BHK family villa with sustainable ventilation and rainwater harvesting."
          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900 resize-none leading-relaxed"
        />
      </div>

      {/* Actions */}
      <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 border-t border-neutral-200">
        <button
          type="button"
          onClick={onCancel}
          className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Save Homeowner Profile</span>
        </button>
      </div>
    </form>
  )
}

export const HomeownerProfileModal: FC<HomeownerProfileModalProps> = ({
  isOpen,
  profile,
  defaultName,
  defaultEmail,
  onSave,
  onCancel,
}) => {
  useModalScrollLock(isOpen)

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-neutral-200 bg-neutral-50 shrink-0">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white">
                Homeowner
              </span>
              <span className="text-xs text-neutral-500 font-mono">Profile Settings</span>
            </div>
            <h2 className="text-base font-bold text-neutral-900 mt-1">
              {profile ? 'Edit Homeowner Profile' : 'Set Up Homeowner Profile'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 text-neutral-400 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Privacy Note */}
        <div className="px-4 sm:px-6 py-2.5 bg-neutral-50/50 border-b border-neutral-200 flex items-center gap-2 text-xs text-neutral-500 shrink-0">
          <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
          <span>
            <strong>Contact Privacy:</strong> Direct phone and email are never published on open briefs.
          </span>
        </div>

        {/* Keyed Inner Form */}
        <HomeownerProfileForm
          key={profile ? profile.id : 'new-homeowner'}
          profile={profile}
          defaultName={defaultName}
          defaultEmail={defaultEmail}
          onSave={onSave}
          onCancel={onCancel}
        />
      </div>
    </div>
  )
}
