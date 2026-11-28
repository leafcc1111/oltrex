import { useState } from 'react'
import type { FC } from 'react'
import {
  Home,
  HardHat,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import type { UserRole, HomeownerProfile, ContractorProfile } from '../../types/profile'

interface ProfileOnboardingScreenProps {
  defaultName?: string | null
  defaultEmail?: string | null
  userId: string
  onSaveHomeownerProfile: (
    data: Omit<HomeownerProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>
  onSaveContractorProfile: (
    data: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>
  onSignOut: () => void
}

const COMMON_SPECIALIZATIONS = [
  'General Civil Construction',
  'RCC & Structural Works',
  'Turnkey Home Construction',
  'Masonry & Brickwork',
  'Plastering & Painting',
  'Electrical & MEP',
  'Plumbing & Sanitation',
  'Flooring & Tiling',
  'Carpentry & Woodwork',
  'Waterproofing',
]

export const ProfileOnboardingScreen: FC<ProfileOnboardingScreenProps> = ({
  defaultName = '',
  defaultEmail = '',
  onSaveHomeownerProfile,
  onSaveContractorProfile,
  onSignOut,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Homeowner Form State
  const [hoFullName, setHoFullName] = useState(defaultName || '')
  const [hoCity, setHoCity] = useState('')
  const [hoState, setHoState] = useState('')
  const [hoPhone, setHoPhone] = useState('')
  const [hoRequirements, setHoRequirements] = useState('')

  // Contractor Form State
  const [coFullName, setCoFullName] = useState(defaultName || '')
  const [coBusinessName, setCoBusinessName] = useState('')
  const [coCity, setCoCity] = useState('')
  const [coState, setCoState] = useState('')
  const [coPhone, setCoPhone] = useState('')
  const [coExperience, setCoExperience] = useState<number>(5)
  const [coSpecializations, setCoSpecializations] = useState<string[]>([
    'General Civil Construction',
    'RCC & Structural Works',
  ])
  const [coDescription, setCoDescription] = useState('')
  const [coLicenseNumber, setCoLicenseNumber] = useState('')

  const handleToggleSpecialization = (spec: string) => {
    setCoSpecializations((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    )
  }

  const handleSubmitHomeowner = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!hoFullName.trim()) {
      setErrorMessage('Full name is required.')
      return
    }
    if (!hoCity.trim() || !hoState.trim()) {
      setErrorMessage('City and State are required.')
      return
    }

    try {
      setIsSubmitting(true)
      await onSaveHomeownerProfile({
        fullName: hoFullName.trim(),
        email: defaultEmail || '',
        phone: hoPhone.trim() || undefined,
        city: hoCity.trim(),
        state: hoState.trim(),
        description: hoRequirements.trim() || undefined,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save homeowner profile.'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitContractor = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!coFullName.trim()) {
      setErrorMessage('Primary contact name is required.')
      return
    }
    if (!coBusinessName.trim()) {
      setErrorMessage('Business or Firm name is required.')
      return
    }
    if (!coCity.trim() || !coState.trim()) {
      setErrorMessage('Business location (City & State) is required.')
      return
    }
    if (coSpecializations.length === 0) {
      setErrorMessage('Please select at least one construction specialization.')
      return
    }

    try {
      setIsSubmitting(true)
      await onSaveContractorProfile({
        fullName: coFullName.trim(),
        businessName: coBusinessName.trim(),
        email: defaultEmail || '',
        phone: coPhone.trim() || undefined,
        specializations: coSpecializations,
        yearsExperience: Number(coExperience) || 0,
        serviceLocations: [coCity.trim(), coState.trim()],
        description: coDescription.trim() || undefined,
        licenseNumber: coLicenseNumber.trim() || undefined,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save contractor profile.'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col justify-between p-4 sm:p-6 lg:p-8 text-neutral-900 font-sans">
      {/* Top Bar */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between pb-6 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
            O
          </div>
          <div>
            <span className="font-extrabold tracking-wide text-base text-neutral-900">OLTREX</span>
            <span className="text-[10px] uppercase tracking-wider ml-1.5 px-1.5 py-0.5 rounded font-semibold bg-white text-neutral-600 border border-neutral-200">
              Onboarding
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-500 hidden sm:inline">{defaultEmail}</span>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Form Content */}
      <div className="max-w-2xl w-full mx-auto my-8">
        {selectedRole === null ? (
          /* Step 1: Choose Persona Type */
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="text-center space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
                Welcome to OLTREX. Choose your initial profile.
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 max-w-lg mx-auto leading-relaxed">
                Your verified account connects you to both workspaces. Choose which profile you would like to set up first.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              {/* Option A: Homeowner */}
              <button
                type="button"
                onClick={() => setSelectedRole('homeowner')}
                className="p-6 bg-white rounded-2xl border-2 border-neutral-200 hover:border-neutral-900 text-left transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-4"
              >
                <div className="w-12 h-12 rounded-xl bg-neutral-100 group-hover:bg-neutral-900 group-hover:text-white transition-colors flex items-center justify-center text-neutral-900">
                  <Home className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Homeowner</h3>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Planning a residential build or renovation. Define plot parameters, configure rooms, publish tenders, and compare contractor bids.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 group-hover:translate-x-1 transition-transform">
                  <span>Continue as Homeowner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>

              {/* Option B: Contractor */}
              <button
                type="button"
                onClick={() => setSelectedRole('contractor')}
                className="p-6 bg-white rounded-2xl border-2 border-neutral-200 hover:border-neutral-900 text-left transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-4"
              >
                <div className="w-12 h-12 rounded-xl bg-neutral-100 group-hover:bg-neutral-900 group-hover:text-white transition-colors flex items-center justify-center text-neutral-900">
                  <HardHat className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Contractor</h3>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Civil builder or trade specialist. Discover published project opportunities, submit itemized BOQ bids, and manage contracts.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 group-hover:translate-x-1 transition-transform">
                  <span>Continue as Contractor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            </div>
          </div>
        ) : selectedRole === 'homeowner' ? (
          /* Step 2A: Complete Homeowner Profile */
          <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200">
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Choose a different profile</span>
              </button>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-700">
                Homeowner Setup
              </span>
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                Set up your Homeowner Profile
              </h2>
              <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                Provide your basic contact and location details to start organizing construction projects.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmitHomeowner} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={hoFullName}
                  onChange={(e) => setHoFullName(e.target.value)}
                  placeholder="e.g. Ramesh Kulkarni"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={hoCity}
                    onChange={(e) => setHoCity(e.target.value)}
                    placeholder="e.g. Pune"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={hoState}
                    onChange={(e) => setHoState(e.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={hoPhone}
                  onChange={(e) => setHoPhone(e.target.value)}
                  placeholder="e.g. +91 98220 12345"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Basic Construction Requirements or Interests
                </label>
                <textarea
                  rows={3}
                  value={hoRequirements}
                  onChange={(e) => setHoRequirements(e.target.value)}
                  placeholder="e.g. Planning a 4BHK independent villa with RCC framing, rainwater harvesting, and terrace solar setup."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 leading-relaxed"
                />
              </div>

              <div className="pt-4 border-t border-neutral-100 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Creating Profile...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Setup &amp; Enter Portal</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Step 2B: Complete Contractor Profile */
          <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200">
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Choose a different profile</span>
              </button>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-700">
                Contractor Setup
              </span>
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                Set up your Contractor Profile
              </h2>
              <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                Create your verified contractor credentials to discover published tenders and submit itemized quotations.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmitContractor} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Primary Contact Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={coFullName}
                    onChange={(e) => setCoFullName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Business / Firm Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={coBusinessName}
                    onChange={(e) => setCoBusinessName(e.target.value)}
                    placeholder="e.g. BuildCraft Civil Solutions"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Operating City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={coCity}
                    onChange={(e) => setCoCity(e.target.value)}
                    placeholder="e.g. Pune"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={coState}
                    onChange={(e) => setCoState(e.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={coExperience}
                    onChange={(e) => setCoExperience(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Contact Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={coPhone}
                    onChange={(e) => setCoPhone(e.target.value)}
                    placeholder="e.g. +91 98901 67890"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    License / Reg. Number
                  </label>
                  <input
                    type="text"
                    value={coLicenseNumber}
                    onChange={(e) => setCoLicenseNumber(e.target.value)}
                    placeholder="e.g. MH-PWD-CL1-2018"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              {/* Specializations Tag Picker */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Construction Specializations <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_SPECIALIZATIONS.map((spec) => {
                    const isSelected = coSpecializations.includes(spec)
                    return (
                      <button
                        type="button"
                        key={spec}
                        onClick={() => handleToggleSpecialization(spec)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-neutral-900 text-white border-neutral-900'
                            : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                        }`}
                      >
                        {spec}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Business Description
                </label>
                <textarea
                  rows={3}
                  value={coDescription}
                  onChange={(e) => setCoDescription(e.target.value)}
                  placeholder="e.g. Specialists in turnkey residential bungalows, RCC structural execution, and quality-assured material procurement."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 leading-relaxed"
                />
              </div>

              <div className="pt-4 border-t border-neutral-100 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Creating Profile...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Setup &amp; Enter Portal</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="max-w-3xl w-full mx-auto text-center text-xs text-neutral-400 pt-6 border-t border-neutral-200">
        OLTREX One Account, Dual Profile Architecture &bull; You can add a secondary profile anytime from Settings.
      </div>
    </div>
  )
}
