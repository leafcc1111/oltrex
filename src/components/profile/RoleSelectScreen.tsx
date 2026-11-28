import type { FC } from 'react'
import { Home, HardHat, Check, ArrowRight, ShieldCheck, X } from 'lucide-react'
import type { UserRole } from '../../types/profile'

interface RoleSelectScreenProps {
  currentRole?: UserRole | null
  onSelectRole: (role: UserRole) => void
  onCancel?: () => void
  isModal?: boolean
}

export const RoleSelectScreen: FC<RoleSelectScreenProps> = ({
  currentRole,
  onSelectRole,
  onCancel,
  isModal = false,
}) => {
  const content = (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Modal Close Button */}
      {isModal && onCancel && (
        <div className="flex justify-end mb-2">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close role selection"
            className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="text-center mb-6 sm:mb-8">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 text-[10px] font-bold tracking-wider uppercase mb-2 border border-neutral-200">
          Persona Selection
        </span>
        <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight mb-1.5">
          Choose Your Active Workspace Persona
        </h1>
        <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
          Switch personas anytime without altering your projects, saved estimates, or contractor registrations.
        </p>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Homeowner Card */}
        <div
          className={`relative flex flex-col justify-between bg-white rounded-2xl border p-5 sm:p-6 transition-all ${
            currentRole === 'homeowner'
              ? 'border-neutral-900 shadow-sm ring-1 ring-neutral-900'
              : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          {currentRole === 'homeowner' && (
            <div className="absolute -top-2.5 left-5 px-2 py-0.5 bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-wider rounded-full">
              Active Persona
            </div>
          )}

          <div>
            <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-900 flex items-center justify-center mb-4 border border-neutral-200">
              <Home className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
              For Land & Home Builders
            </div>
            <h2 className="text-base font-bold text-neutral-900 mb-1.5">
              Homeowner Mode
            </h2>
            <p className="text-xs text-neutral-500 mb-4 leading-relaxed">
              Plan and configure your residential home build. Define room schedules,
              track budgets, and prepare specifications for contractor tenders.
            </p>

            <div className="space-y-2 mb-6">
              <div className="flex items-start gap-2 text-xs text-neutral-700">
                <Check className="w-3.5 h-3.5 text-neutral-900 shrink-0 mt-0.5" />
                <span>Configure plot boundaries, setbacks, and room layouts</span>
              </div>
              <div className="flex items-start gap-2 text-xs text-neutral-700">
                <Check className="w-3.5 h-3.5 text-neutral-900 shrink-0 mt-0.5" />
                <span>Track construction stages, team members, and milestones</span>
              </div>
              <div className="flex items-start gap-2 text-xs text-neutral-700">
                <Check className="w-3.5 h-3.5 text-neutral-900 shrink-0 mt-0.5" />
                <span>Maintain private contact details protected from broadcast</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectRole('homeowner')}
            className={`w-full py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              currentRole === 'homeowner'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900'
            }`}
          >
            <span>{currentRole === 'homeowner' ? 'Continue as Homeowner' : 'Select Homeowner'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Contractor Card */}
        <div
          className={`relative flex flex-col justify-between bg-white rounded-2xl border p-5 sm:p-6 transition-all ${
            currentRole === 'contractor'
              ? 'border-neutral-900 shadow-sm ring-1 ring-neutral-900'
              : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          {currentRole === 'contractor' && (
            <div className="absolute -top-2.5 left-5 px-2 py-0.5 bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-wider rounded-full">
              Active Persona
            </div>
          )}

          <div>
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center mb-4">
              <HardHat className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
              For Civil & Specialty Contractors
            </div>
            <h2 className="text-base font-bold text-neutral-900 mb-1.5">
              Contractor Mode
            </h2>
            <p className="text-xs text-neutral-500 mb-4 leading-relaxed">
              Showcase civil execution specializations, establish service locations,
              and review open residential project briefs to submit tenders.
            </p>

            <div className="space-y-2 mb-6">
              <div className="flex items-start gap-2 text-xs text-neutral-700">
                <Check className="w-3.5 h-3.5 text-neutral-900 shrink-0 mt-0.5" />
                <span>Select specializations (RCC, Turnkey, MEP, etc.)</span>
              </div>
              <div className="flex items-start gap-2 text-xs text-neutral-700">
                <Check className="w-3.5 h-3.5 text-neutral-900 shrink-0 mt-0.5" />
                <span>Specify service locations and highlight completed builds</span>
              </div>
              <div className="flex items-start gap-2 text-xs text-neutral-700">
                <Check className="w-3.5 h-3.5 text-neutral-900 shrink-0 mt-0.5" />
                <span>Direct personal contact information is protected</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectRole('contractor')}
            className={`w-full py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              currentRole === 'contractor'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900'
            }`}
          >
            <span>{currentRole === 'contractor' ? 'Continue as Contractor' : 'Select Contractor'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-center justify-center gap-2 text-center text-xs text-neutral-500 bg-neutral-50 rounded-xl py-2.5 px-4 max-w-xl mx-auto border border-neutral-200">
        <ShieldCheck className="w-4 h-4 text-neutral-600 shrink-0" />
        <span>
          One account connects both personas. Your active selection can be toggled anytime from the sidebar.
        </span>
      </div>
    </div>
  )

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
        onClick={onCancel}
      >
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl border border-neutral-200 max-w-3xl w-full max-h-[92dvh] overflow-y-auto overscroll-contain shadow-2xl animate-in zoom-in-95 duration-150"
        >
          {content}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      {content}
    </div>
  )
}
