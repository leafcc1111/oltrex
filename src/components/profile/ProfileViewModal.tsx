import type { FC } from 'react'
import {
  X,
  Edit3,
  Lock,
  Eye,
  Mail,
  Phone,
  MapPin,
  Award,
  ArrowRightLeft,
} from 'lucide-react'
import type { UserProfile } from '../../types/profile'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface ProfileViewModalProps {
  isOpen: boolean
  profile: UserProfile | null
  onClose: () => void
  onEdit: () => void
  onSwitchRole: () => void
}

export const ProfileViewModal: FC<ProfileViewModalProps> = ({
  isOpen,
  profile,
  onClose,
  onEdit,
  onSwitchRole,
}) => {
  useModalScrollLock(isOpen)

  if (!isOpen || !profile) return null

  const isHomeowner = profile.role === 'homeowner'
  const isContractor = profile.role === 'contractor'

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-neutral-200 bg-neutral-50 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
              {profile.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    isHomeowner
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-200 text-neutral-800'
                  }`}
                >
                  {isHomeowner ? 'Homeowner' : 'Contractor'}
                </span>
                {profile.isSampleData && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                    Demo
                  </span>
                )}
              </div>
              <h2 className="text-base font-bold text-neutral-900 mt-0.5 truncate">
                {profile.fullName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 text-neutral-400 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
          {/* Business Name if Contractor */}
          {isContractor && profile.businessName && (
            <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200">
              <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Business Name</span>
                <span className="inline-flex items-center gap-1 text-neutral-700 font-medium">
                  <Eye className="w-3 h-3" /> Public
                </span>
              </div>
              <div className="text-sm font-bold text-neutral-900">
                {profile.businessName}
              </div>
            </div>
          )}

          {/* Contact Details (Private by Default) */}
          <div className="border border-neutral-200 rounded-xl p-3.5 bg-white">
            <div className="flex items-center justify-between text-xs text-neutral-500 mb-2 pb-1.5 border-b border-neutral-100">
              <span className="font-semibold uppercase tracking-wider text-[10px]">Direct Contact</span>
              <span className="inline-flex items-center gap-1 text-neutral-500 font-medium">
                <Lock className="w-3 h-3" /> Confidential
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-neutral-900">
                <Mail className="w-3.5 h-3.5 text-neutral-400" />
                <span className="font-mono">{profile.email}</span>
              </div>

              {profile.phone ? (
                <div className="flex items-center gap-2 text-neutral-900">
                  <Phone className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="font-mono">{profile.phone}</span>
                </div>
              ) : (
                <div className="text-neutral-400 italic">
                  No phone number provided
                </div>
              )}
            </div>
          </div>

          {/* Contractor Specifics */}
          {isContractor && (
            <div className="space-y-3">
              {/* Specializations */}
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Specializations</span>
                  <span className="inline-flex items-center gap-1 text-neutral-700 font-medium">
                    <Eye className="w-3 h-3" /> Public
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {profile.specializations.map((spec) => (
                    <span
                      key={spec}
                      className="px-2 py-0.5 bg-neutral-100 text-neutral-800 text-[10px] font-medium rounded border border-neutral-200"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>

              {/* Service Locations & Experience */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200">
                  <div className="flex items-center gap-1 text-neutral-500 mb-0.5 font-medium">
                    <MapPin className="w-3 h-3 text-neutral-400" />
                    <span>Locations</span>
                  </div>
                  <div className="font-semibold text-neutral-900">
                    {profile.serviceLocations.join(', ')}
                  </div>
                </div>

                <div className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200">
                  <div className="flex items-center gap-1 text-neutral-500 mb-0.5 font-medium">
                    <Award className="w-3 h-3 text-neutral-400" />
                    <span>Track Record</span>
                  </div>
                  <div className="font-semibold text-neutral-900">
                    {profile.yearsExperience !== undefined
                      ? `${profile.yearsExperience} Years Experience`
                      : 'Not specified'}
                  </div>
                </div>
              </div>

              {/* Description */}
              {profile.description && (
                <div>
                  <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
                    <span className="font-semibold uppercase tracking-wider text-[10px]">Firm Overview</span>
                    <span className="inline-flex items-center gap-1 text-neutral-700 font-medium">
                      <Eye className="w-3 h-3" /> Public
                    </span>
                  </div>
                  <p className="text-xs text-neutral-700 bg-neutral-50 p-2.5 rounded-xl border border-neutral-200 leading-relaxed">
                    {profile.description}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Homeowner Specifics */}
          {isHomeowner && (
            <div className="space-y-2.5">
              {(profile.city || profile.state) && (
                <div className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200">
                  <div className="flex items-center gap-1 text-neutral-500 mb-0.5 text-xs font-medium">
                    <MapPin className="w-3 h-3 text-neutral-400" />
                    <span>Location</span>
                  </div>
                  <div className="font-semibold text-xs text-neutral-900">
                    {[profile.city, profile.state].filter(Boolean).join(', ')}
                  </div>
                </div>
              )}

              {profile.description && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Build Vision
                  </div>
                  <p className="text-xs text-neutral-700 bg-neutral-50 p-2.5 rounded-xl border border-neutral-200 leading-relaxed">
                    {profile.description}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3.5 sm:px-6 bg-neutral-50 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onSwitchRole}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-neutral-700 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-neutral-500" />
            <span>Switch Persona</span>
          </button>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-lg transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
