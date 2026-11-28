import type { FC } from 'react'
import {
  HardHat,
  Home,
  ShieldCheck,
  Edit3,
  LogOut,
} from 'lucide-react'
import type {
  UserRole,
  UserProfile,
  HomeownerProfile,
  ContractorProfile,
} from '../../types/profile'
import { getStoredProfiles } from '../../services/profileStorage'

interface ProfileSettingsScreenProps {
  activeRole: UserRole
  activeProfile?: UserProfile | null
  onRoleChange: (newRole: UserRole) => void
  onEditHomeownerProfile: () => void
  onEditContractorProfile: () => void
  isAuthenticated: boolean
  userEmail?: string | null
  userDisplayName?: string | null
  onSignOut: () => void
  onOpenSignIn: () => void
}

export const ProfileSettingsScreen: FC<ProfileSettingsScreenProps> = ({
  activeRole,
  onRoleChange,
  onEditHomeownerProfile,
  onEditContractorProfile,
  isAuthenticated,
  userEmail,
  onSignOut,
  onOpenSignIn,
}) => {
  const profiles = getStoredProfiles()
  const homeownerProfile = profiles.find((p) => p.role === 'homeowner') as
    | HomeownerProfile
    | undefined
  const contractorProfile = profiles.find((p) => p.role === 'contractor') as
    | ContractorProfile
    | undefined

  const isHomeowner = activeRole === 'homeowner'
  const isContractor = activeRole === 'contractor'

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-neutral-200">
          <div className="min-w-0">
            <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
              Identity & Roles
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 mt-2">
              Profile & Settings
            </h1>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl leading-relaxed">
              OLTREX follows a ONE ACCOUNT, DUAL PROFILE architecture. Maintain both Homeowner and Contractor workspaces under one verified Google identity.
            </p>
          </div>

          {/* Connected Google Account Badge */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 shrink-0 w-full sm:w-auto">
            {isAuthenticated ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-neutral-900 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Google Connected</span>
                </div>
                <div className="text-xs font-mono text-neutral-600 truncate sm:max-w-[200px]">
                  {userEmail}
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer pt-1"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="text-xs text-neutral-500 block">Demo Guest Mode</span>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="w-full sm:w-auto px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 bg-neutral-900 text-white rounded-lg text-xs font-medium hover:bg-black cursor-pointer transition-colors"
                >
                  Sign In with Google
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Active Role Switcher Card */}
        <div className="pt-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2.5">
            Active Workspace Persona
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onRoleChange('homeowner')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                isHomeowner
                  ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                  : 'bg-white border-neutral-200 hover:bg-neutral-50 text-neutral-900'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                      isHomeowner ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    <Home className="w-4 h-4" />
                  </div>
                  <strong className="text-sm font-semibold">Homeowner Mode</strong>
                </div>
                {isHomeowner && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                    Active
                  </span>
                )}
              </div>
              <p className={`text-xs leading-relaxed ${isHomeowner ? 'text-neutral-300' : 'text-neutral-500'}`}>
                Plan residential architecture, manage plot parameters, publish tenders, and award contracts to builders.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onRoleChange('contractor')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                isContractor
                  ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                  : 'bg-white border-neutral-200 hover:bg-neutral-50 text-neutral-900'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                      isContractor ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    <HardHat className="w-4 h-4" />
                  </div>
                  <strong className="text-sm font-semibold">Contractor Mode</strong>
                </div>
                {isContractor && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                    Active
                  </span>
                )}
              </div>
              <p className={`text-xs leading-relaxed ${isContractor ? 'text-neutral-300' : 'text-neutral-500'}`}>
                Discover published homeowner briefs, submit itemized tenders, and execute awarded active construction sites.
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Homeowner Profile Card */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 space-y-3.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-800 flex items-center justify-center border border-neutral-200">
                <Home className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Homeowner Profile</h3>
            </div>
            <button
              type="button"
              onClick={onEditHomeownerProfile}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              <Edit3 className="w-3 h-3 text-neutral-500" />
              <span>{homeownerProfile ? 'Edit Details' : 'Set Up Profile'}</span>
            </button>
          </div>

          {homeownerProfile ? (
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-neutral-400 block text-[10px]">Full Name:</span>
                <strong className="text-neutral-900 text-xs">{homeownerProfile.fullName}</strong>
              </div>
              <div>
                <span className="text-neutral-400 block text-[10px]">Email Address:</span>
                <span className="font-mono text-neutral-700">{homeownerProfile.email}</span>
              </div>
              {homeownerProfile.phone && (
                <div>
                  <span className="text-neutral-400 block text-[10px]">Phone:</span>
                  <span className="font-mono text-neutral-700">{homeownerProfile.phone}</span>
                </div>
              )}
              {homeownerProfile.city && (
                <div>
                  <span className="text-neutral-400 block text-[10px]">Location:</span>
                  <span className="text-neutral-700">
                    {homeownerProfile.city}, {homeownerProfile.state || 'Maharashtra'}
                  </span>
                </div>
              )}
              {homeownerProfile.description && (
                <div className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-600 leading-relaxed">
                  "{homeownerProfile.description}"
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 text-center text-neutral-400 text-xs">
              No homeowner profile configured yet.
            </div>
          )}
        </div>

        {/* Contractor Profile Card */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 space-y-3.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-800 flex items-center justify-center border border-neutral-200">
                <HardHat className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Contractor Profile</h3>
            </div>
            <button
              type="button"
              onClick={onEditContractorProfile}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              <Edit3 className="w-3 h-3 text-neutral-500" />
              <span>{contractorProfile ? 'Edit Details' : 'Set Up Profile'}</span>
            </button>
          </div>

          {contractorProfile ? (
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-neutral-400 block text-[10px]">Business Name:</span>
                <strong className="text-neutral-900 text-xs">
                  {contractorProfile.businessName || contractorProfile.fullName}
                </strong>
              </div>
              <div>
                <span className="text-neutral-400 block text-[10px]">Lead Contact:</span>
                <span className="text-neutral-700">{contractorProfile.fullName}</span>
              </div>
              {contractorProfile.licenseNumber && (
                <div>
                  <span className="text-neutral-400 block text-[10px]">License Number:</span>
                  <span className="font-mono text-neutral-700 bg-neutral-50 px-1.5 py-0.5 rounded border border-neutral-200 text-[11px]">
                    {contractorProfile.licenseNumber}
                  </span>
                </div>
              )}
              {contractorProfile.yearsExperience ? (
                <div>
                  <span className="text-neutral-400 block text-[10px]">Experience:</span>
                  <span className="text-neutral-700">{contractorProfile.yearsExperience} Years</span>
                </div>
              ) : null}
              <div>
                <span className="text-neutral-400 block text-[10px] mb-1">Specializations:</span>
                <div className="flex flex-wrap gap-1">
                  {contractorProfile.specializations.map((spec) => (
                    <span
                      key={spec}
                      className="px-2 py-0.5 bg-neutral-50 text-neutral-700 rounded text-[10px] border border-neutral-200"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-neutral-400 text-xs">
              No contractor profile configured yet.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
