import { useState, useEffect } from 'react'
import type { FC } from 'react'
import {
  HardHat,
  Search,
  MapPin,
  Award,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import type { PublicContractorProfile } from '../../types/profile'
import {
  CONTRACTOR_SPECIALIZATIONS,
  COMMON_SERVICE_LOCATIONS,
} from '../../types/profile'
import { searchContractors } from '../../services/contractorStorage'
import { PublicContractorModal } from './PublicContractorModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface ContractorDirectoryScreenProps {
  onNavigateToProjects?: () => void
}

export const ContractorDirectoryScreen: FC<ContractorDirectoryScreenProps> = ({
  onNavigateToProjects: _onNavigateToProjects,
}) => {
  const [contractors, setContractors] = useState<PublicContractorProfile[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSpec, setSelectedSpec] = useState('All')
  const [selectedLocation, setSelectedLocation] = useState('All')
  const [minExp, setMinExp] = useState(0)

  // Selected for modal
  const [selectedContractor, setSelectedContractor] = useState<PublicContractorProfile | null>(
    null
  )

  useModalScrollLock(selectedContractor !== null)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    searchContractors({
      searchQuery,
      specialization: selectedSpec,
      location: selectedLocation,
      minExperience: minExp,
    }).then((results) => {
      if (isMounted) {
        setContractors(results)
        setIsLoading(false)
      }
    })

    return () => {
      isMounted = false
    }
  }, [searchQuery, selectedSpec, selectedLocation, minExp])

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-neutral-200">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                Marketplace Directory
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                {contractors.length} Verified Contractor Entities
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
              Contractor Directory
            </h1>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl leading-relaxed">
              Discover licensed general civil contractors, structural framing specialists, and turnkey home builders across Maharashtra.
            </p>
          </div>

          <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 flex items-start sm:items-center gap-2.5 text-xs text-neutral-600 shrink-0">
            <ShieldCheck className="w-4 h-4 text-neutral-700 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold text-neutral-900 block leading-tight">Privacy by Default</span>
              <span className="text-[11px] text-neutral-500 leading-tight">Direct contacts remain protected until quotes are accepted.</span>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="pt-5 sm:pt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Keyword Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, trade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          {/* Specialization Filter */}
          <div>
            <select
              value={selectedSpec}
              onChange={(e) => setSelectedSpec(e.target.value)}
              className="w-full px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            >
              <option value="All">All Specializations</option>
              {CONTRACTOR_SPECIALIZATIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Service Location Filter */}
          <div>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            >
              <option value="All">All Locations</option>
              {COMMON_SERVICE_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Experience Filter */}
          <div>
            <select
              value={minExp}
              onChange={(e) => setMinExp(Number(e.target.value))}
              className="w-full px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            >
              <option value={0}>Any Experience Level</option>
              <option value={5}>5+ Years in Civil Works</option>
              <option value={10}>10+ Years in Civil Works</option>
              <option value={15}>15+ Years in Civil Works</option>
            </select>
          </div>
        </div>
      </div>

      {/* Contractors Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-neutral-500">Searching contractor directory...</div>
      ) : contractors.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-3 border border-neutral-200">
            <HardHat className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Contractors Found</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-4 leading-relaxed">
            No contractors match your selected filters. Try broadening your specialization or location search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedSpec('All')
              setSelectedLocation('All')
              setMinExp(0)
            }}
            className="px-3 py-1.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-900 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contractors.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-neutral-200 p-5 hover:border-neutral-300 transition-colors flex flex-col justify-between space-y-4 group"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
                    <HardHat className="w-5 h-5" />
                  </div>
                  {c.licenseNumber && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-50 border border-neutral-200 text-neutral-600">
                      {c.licenseNumber}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                  {c.businessName || c.displayName}
                </h3>
                {c.businessName && (
                  <p className="text-xs text-neutral-500">
                    Lead: <span className="font-medium text-neutral-800">{c.displayName}</span>
                  </p>
                )}

                {/* Experience Badge */}
                {c.yearsExperience ? (
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                    <Award className="w-3.5 h-3.5 text-neutral-500" />
                    <span>{c.yearsExperience} Years Industry Track Record</span>
                  </div>
                ) : null}

                {/* Description snippet */}
                {c.description && (
                  <p className="text-xs text-neutral-500 mt-2 line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>
                )}

                {/* Specializations */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.specializations.slice(0, 3).map((spec) => (
                    <span
                      key={spec}
                      className="px-2 py-0.5 bg-neutral-50 text-neutral-700 text-[10px] font-medium rounded border border-neutral-200"
                    >
                      {spec}
                    </span>
                  ))}
                  {c.specializations.length > 3 && (
                    <span className="px-1.5 py-0.5 text-[10px] text-neutral-400">
                      +{c.specializations.length - 3}
                    </span>
                  )}
                </div>

                {/* Locations */}
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-neutral-500">
                  <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                  <span className="truncate">{c.serviceLocations.join(', ')}</span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                <span className="text-[11px] text-neutral-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-neutral-700" />
                  Verified
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedContractor(c)}
                  className="inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 bg-neutral-50 hover:bg-neutral-100 text-neutral-900 border border-neutral-200 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>View Details</span>
                  <ArrowRight className="w-3 h-3 text-neutral-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Public Profile Modal */}
      <PublicContractorModal
        contractor={selectedContractor}
        onClose={() => setSelectedContractor(null)}
      />
    </div>
  )
}
