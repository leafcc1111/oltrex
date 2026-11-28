import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { X, Lock, Eye, AlertCircle, CheckCircle2 } from 'lucide-react'
import type { ContractorProfile } from '../../types/profile'
import {
  CONTRACTOR_SPECIALIZATIONS,
  COMMON_SERVICE_LOCATIONS,
} from '../../types/profile'
import { validateContractorProfile } from '../../services/profileStorage'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface ContractorProfileModalProps {
  isOpen: boolean
  profile: ContractorProfile | null
  defaultName?: string | null
  defaultEmail?: string | null
  onSave: (updated: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}

interface InnerFormProps {
  profile: ContractorProfile | null
  defaultName?: string | null
  defaultEmail?: string | null
  onSave: (updated: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}

const ContractorProfileForm: FC<InnerFormProps> = ({ profile, defaultName, defaultEmail, onSave, onCancel }) => {
  const [fullName, setFullName] = useState(() => profile?.fullName || defaultName || '')
  const [businessName, setBusinessName] = useState(() => profile?.businessName || '')
  const [email, setEmail] = useState(() => profile?.email || defaultEmail || '')
  const [phone, setPhone] = useState(() => profile?.phone || '')
  const [specializations, setSpecializations] = useState<string[]>(() => profile?.specializations || [])
  const [yearsExperience, setYearsExperience] = useState<string>(() =>
    profile?.yearsExperience !== undefined && profile?.yearsExperience !== null
      ? String(profile.yearsExperience)
      : ''
  )
  const [serviceLocations, setServiceLocations] = useState<string[]>(() => profile?.serviceLocations || [])
  const [newLocationInput, setNewLocationInput] = useState('')
  const [description, setDescription] = useState(() => profile?.description || '')
  const [portfolioHighlights, setPortfolioHighlights] = useState(() => profile?.portfolioHighlights || '')
  const [licenseNumber, setLicenseNumber] = useState(() => profile?.licenseNumber || '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const toggleSpecialization = (spec: string) => {
    setSpecializations((prev) => {
      const exists = prev.includes(spec)
      const next = exists ? prev.filter((s) => s !== spec) : [...prev, spec]
      if (touched.specializations) {
        const val = validateContractorProfile({
          fullName,
          email,
          phone,
          specializations: next,
          serviceLocations,
          yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
        })
        setErrors((prevErr) => ({ ...prevErr, specializations: val.errors.specializations || '' }))
      }
      return next
    })
  }

  const toggleLocation = (loc: string) => {
    setServiceLocations((prev) => {
      const exists = prev.includes(loc)
      const next = exists ? prev.filter((l) => l !== loc) : [...prev, loc]
      if (touched.serviceLocations) {
        const val = validateContractorProfile({
          fullName,
          email,
          phone,
          specializations,
          serviceLocations: next,
          yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
        })
        setErrors((prevErr) => ({ ...prevErr, serviceLocations: val.errors.serviceLocations || '' }))
      }
      return next
    })
  }

  const handleAddCustomLocation = () => {
    const trimmed = newLocationInput.trim()
    if (!trimmed) return
    if (!serviceLocations.includes(trimmed)) {
      setServiceLocations((prev) => [...prev, trimmed])
    }
    setNewLocationInput('')
    if (errors.serviceLocations) {
      setErrors((prevErr) => ({ ...prevErr, serviceLocations: '' }))
    }
  }

  const handleRemoveLocation = (loc: string) => {
    setServiceLocations((prev) => prev.filter((l) => l !== loc))
  }

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const result = validateContractorProfile({
      fullName,
      email,
      phone,
      specializations,
      serviceLocations,
      yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
    })
    setErrors(result.errors)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      specializations: true,
      serviceLocations: true,
    })

    const result = validateContractorProfile({
      fullName,
      email,
      phone,
      specializations,
      serviceLocations,
      yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
    })

    if (!result.isValid) {
      setErrors(result.errors)
      return
    }

    onSave({
      fullName: fullName.trim(),
      businessName: businessName.trim() || undefined,
      email: email.trim(),
      phone: phone.trim() || undefined,
      specializations,
      yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
      serviceLocations,
      description: description.trim() || undefined,
      portfolioHighlights: portfolioHighlights.trim() || undefined,
      licenseNumber: licenseNumber.trim() || undefined,
      isSampleData: profile?.isSampleData,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
      {/* Business Name */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Business / Firm Name <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
        </label>
        <input
          type="text"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="e.g. Apex Civil & Structural Contractors"
          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
        />
      </div>

      {/* Primary Contact Person (Required) */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Lead Contact Person <span className="text-neutral-500">*</span>
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          onBlur={() => handleBlur('fullName')}
          placeholder="e.g. Rajesh Patil"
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

      {/* Email & Phone Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
            Email Address <span className="text-neutral-500">*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => handleBlur('email')}
            placeholder="rajesh@apexcivil.com"
            className={`w-full px-3 py-2 text-xs rounded-xl border bg-white focus:outline-none transition-all font-mono ${
              touched.email && errors.email
                ? 'border-red-400 focus:ring-1 focus:ring-red-400'
                : 'border-neutral-200 focus:ring-1 focus:ring-neutral-900'
            }`}
          />
          {touched.email && errors.email && (
            <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
            Contact Phone <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => handleBlur('phone')}
            placeholder="+91 98220 54321"
            className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
          />
        </div>
      </div>

      {/* Specializations (Required at least 1) */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Civil & Construction Specializations <span className="text-neutral-500">*</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {CONTRACTOR_SPECIALIZATIONS.map((spec) => {
            const isSelected = specializations.includes(spec)
            return (
              <button
                type="button"
                key={spec}
                onClick={() => toggleSpecialization(spec)}
                className={`px-2.5 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-neutral-900 text-white border-neutral-900 font-medium'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {spec}
              </button>
            )
          })}
        </div>
        {touched.specializations && errors.specializations && (
          <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errors.specializations}</span>
          </p>
        )}
      </div>

      {/* Experience & License Number */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
            Years in Construction <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
          </label>
          <input
            type="number"
            min={0}
            max={60}
            value={yearsExperience}
            onChange={(e) => setYearsExperience(e.target.value)}
            placeholder="e.g. 14"
            className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
            License / Registration <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
          </label>
          <input
            type="text"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.target.value)}
            placeholder="e.g. PWD-CL1-2024-MH"
            className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
          />
        </div>
      </div>

      {/* Service Locations */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Service Locations <span className="text-neutral-500">*</span>
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {COMMON_SERVICE_LOCATIONS.map((loc) => {
            const isSelected = serviceLocations.includes(loc)
            return (
              <button
                type="button"
                key={loc}
                onClick={() => toggleLocation(loc)}
                className={`px-2.5 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-neutral-900 text-white border-neutral-900 font-medium'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                {loc}
              </button>
            )
          })}
        </div>

        {/* Custom Location input */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newLocationInput}
            onChange={(e) => setNewLocationInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddCustomLocation()
              }
            }}
            placeholder="Add custom region or taluka..."
            className="min-w-0 flex-1 px-3 py-2 sm:py-1.5 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
          <button
            type="button"
            onClick={handleAddCustomLocation}
            className="px-3.5 sm:px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-medium cursor-pointer transition-colors shrink-0"
          >
            Add
          </button>
        </div>

        {/* Selected non-standard tags */}
        <div className="flex flex-wrap gap-1 mt-2">
          {serviceLocations
            .filter((l) => !COMMON_SERVICE_LOCATIONS.includes(l))
            .map((customLoc) => (
              <span
                key={customLoc}
                className="px-2 py-0.5 bg-neutral-100 text-neutral-800 rounded text-xs flex items-center gap-1 border border-neutral-200"
              >
                <span>{customLoc}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveLocation(customLoc)}
                  className="text-neutral-400 hover:text-neutral-900"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Enterprise Profile / Methodology <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
        </label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Turnkey residential RCC framing, masonry, and finishing services with verified labor forces."
          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900 resize-none leading-relaxed"
        />
      </div>

      {/* Portfolio Highlights */}
      <div>
        <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
          Portfolio Highlights <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
        </label>
        <textarea
          rows={2}
          value={portfolioHighlights}
          onChange={(e) => setPortfolioHighlights(e.target.value)}
          placeholder="Notable residential bungalows, villas, or structural handovers."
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
          <span>Save Contractor Profile</span>
        </button>
      </div>
    </form>
  )
}

export const ContractorProfileModal: FC<ContractorProfileModalProps> = ({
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
        className="bg-white rounded-2xl border border-neutral-200 max-w-2xl w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-neutral-200 bg-neutral-50 shrink-0">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white">
                Contractor
              </span>
              <span className="text-xs text-neutral-500 font-mono">Profile Settings</span>
            </div>
            <h2 className="text-base font-bold text-neutral-900 mt-1">
              {profile ? 'Edit Contractor Profile' : 'Set Up Contractor Profile'}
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

        {/* Privacy Callout */}
        <div className="px-4 sm:px-6 py-2.5 bg-neutral-50/50 border-b border-neutral-200 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 text-xs text-neutral-500">
          <div className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
            <span>Public: Business name, specializations & locations.</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
            <span>Private: Direct phone & email.</span>
          </div>
        </div>

        {/* Keyed Inner Form */}
        <ContractorProfileForm
          key={profile ? profile.id : 'new-contractor'}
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
