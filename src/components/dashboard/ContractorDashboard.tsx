import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import type { FC } from 'react'
import {
  HardHat,
  MapPin,
  Award,
  Layers,
  ArrowRightLeft,
  Edit3,
  Lock,
  CheckCircle2,
  Send,
  ArrowRight,
  Globe,
  FileText,
  Search,
} from 'lucide-react'
import type { ContractorProfile } from '../../types/profile'
import type { Project } from '../../types/project'
import type { Quotation } from '../../types/quotation'
import { getQuotationsByContractor } from '../../services/quotationStorage'
import { getMarketplacePublishedProjects } from '../../services/projectStorageSync'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'
import { SubmitQuotationModal } from '../quotations/SubmitQuotationModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { useAuth } from '../../context/useAuth'

interface ContractorDashboardProps {
  contractor: ContractorProfile | null
  authenticatedUserId?: string | null
  onEditProfile: () => void
  onSwitchToHomeowner: () => void
  onSelectProject?: (projectId: string) => void
  currentSection?: 'overview' | 'opportunities' | 'quotations'
  onNavigateSection?: (section: 'opportunities' | 'quotations' | 'profile') => void
}

type ContractorTab = 'overview' | 'discover' | 'quotations' | 'active'

export const ContractorDashboard: FC<ContractorDashboardProps> = ({
  contractor,
  authenticatedUserId,
  onEditProfile,
  onSwitchToHomeowner,
  onSelectProject: _onSelectProject,
  currentSection = 'overview',
  onNavigateSection,
}) => {
  const [activeTab, setActiveTab] = useState<ContractorTab>(() => {
    if (currentSection === 'opportunities') return 'discover'
    if (currentSection === 'quotations') return 'quotations'
    return 'overview'
  })

  const [publishedProjects, setPublishedProjects] = useState<Project[]>([])
  const [myQuotations, setMyQuotations] = useState<Quotation[]>([])
  const [selectedProjectForQuote, setSelectedProjectForQuote] = useState<Project | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCityFilter, setSelectedCityFilter] = useState('All')

  useModalScrollLock(selectedProjectForQuote !== null)

  useEffect(() => {
    if (currentSection === 'opportunities') setActiveTab('discover')
    else if (currentSection === 'quotations') setActiveTab('quotations')
    else if (currentSection === 'overview') setActiveTab('overview')
  }, [currentSection])

  const { user } = useAuth()
  const authUserId = user?.id ?? null
  const hasPropIdentityMismatch = Boolean(
    authenticatedUserId && authenticatedUserId !== authUserId
  )
  const effectiveUserId = hasPropIdentityMismatch ? null : authUserId
  const loadSeqRef = useRef(0)

  const loadData = useCallback(async () => {
    const requestId = ++loadSeqRef.current
    if (!contractor || !effectiveUserId || contractor.accountId !== effectiveUserId) {
      setPublishedProjects([])
      setMyQuotations([])
      return
    }
    const [briefs, quotes] = await Promise.all([
      getMarketplacePublishedProjects(effectiveUserId),
      getQuotationsByContractor(contractor.id, effectiveUserId),
    ])
    if (requestId !== loadSeqRef.current) return
    setPublishedProjects(briefs)
    setMyQuotations(quotes)
  }, [contractor, effectiveUserId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Quotation metrics
  const quoteStats = useMemo(() => {
    const total = myQuotations.length
    const accepted = myQuotations.filter((q) => q.status === 'accepted').length
    const submitted = myQuotations.filter((q) => q.status === 'submitted').length
    const underReview = myQuotations.filter((q) => q.status === 'under_review').length
    return { total, accepted, submitted, underReview }
  }, [myQuotations])

  // Filtered published projects for Opportunities
  const filteredProjects = useMemo(() => {
    return publishedProjects.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.houseType && p.houseType.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.address?.city && p.address.city.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchesCity =
        selectedCityFilter === 'All' ||
        (p.address?.city && p.address.city.toLowerCase() === selectedCityFilter.toLowerCase())

      return matchesSearch && matchesCity
    })
  }, [publishedProjects, searchQuery, selectedCityFilter])

  // Unique operating cities from published projects
  const availableCities = useMemo(() => {
    const cities = new Set<string>()
    publishedProjects.forEach((p) => {
      if (p.address?.city) cities.add(p.address.city)
    })
    return ['All', ...Array.from(cities)]
  }, [publishedProjects])

  // Profile completion status calculator
  const profileCompletion = useMemo(() => {
    if (!contractor) return 0
    let score = 0
    if (contractor.fullName) score += 20
    if (contractor.businessName) score += 20
    if (contractor.specializations && contractor.specializations.length > 0) score += 20
    if (contractor.serviceLocations && contractor.serviceLocations.length > 0) score += 20
    if (contractor.description) score += 10
    if (contractor.licenseNumber) score += 10
    return score
  }, [contractor])

  if (!contractor || !effectiveUserId || hasPropIdentityMismatch || contractor.accountId !== effectiveUserId) {
    return (
      <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-neutral-500 space-y-4 animate-in fade-in duration-150">
        <HardHat className="w-10 h-10 text-neutral-400 mx-auto" />
        <div>
          <h3 className="font-semibold text-neutral-900 text-sm">
            {!authUserId
              ? 'Authentication Required'
              : hasPropIdentityMismatch || (contractor && contractor.accountId !== authUserId)
              ? 'Account Identity Mismatch'
              : 'Contractor Profile Incomplete'}
          </h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {!authUserId
              ? 'Please sign in with your contractor account to explore open briefs and submit tenders.'
              : hasPropIdentityMismatch || (contractor && contractor.accountId !== authUserId)
              ? 'The active contractor profile does not belong to your signed-in account. Please create or switch to your own contractor profile.'
              : 'Set up your professional contractor profile to explore open briefs and submit tenders.'}
          </p>
        </div>
        {authUserId && !hasPropIdentityMismatch && (
          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Create Business Profile</span>
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* ── Contractor Business Identity Header Card ── */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-6 h-6 stroke-[2]" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white">
                  Contractor Portal
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                  Profile {profileCompletion}% Complete
                </span>
              </div>

              <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">
                {contractor.businessName || contractor.fullName}
              </h1>

              {contractor.businessName && (
                <p className="text-xs text-neutral-500 mt-0.5">
                  Lead Engineer / Principal: <span className="font-medium text-neutral-800">{contractor.fullName}</span>
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-neutral-500" />
              <span>Business Profile</span>
            </button>

            <button
              type="button"
              onClick={onSwitchToHomeowner}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Switch to Homeowner</span>
            </button>
          </div>
        </div>

        {/* Profile Attributes Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-6">
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
              <Layers className="w-3.5 h-3.5 text-neutral-400" />
              <span>Specializations</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {contractor.specializations.map((spec) => (
                <span
                  key={spec}
                  className="px-2 py-0.5 bg-white text-neutral-800 text-[10px] font-medium rounded border border-neutral-200"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
              <MapPin className="w-3.5 h-3.5 text-neutral-400" />
              <span>Operating Locations</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {contractor.serviceLocations.map((loc) => (
                <span
                  key={loc}
                  className="px-2 py-0.5 bg-white text-neutral-800 text-[10px] font-medium rounded border border-neutral-200"
                >
                  {loc}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                <Award className="w-3.5 h-3.5 text-neutral-400" />
                <span>Experience &amp; License</span>
              </div>
              <div className="text-xs font-semibold text-neutral-900">
                {contractor.yearsExperience} Years Industry Experience
              </div>
              {contractor.licenseNumber && (
                <div className="text-[11px] font-mono text-neutral-600 mt-0.5">
                  Lic: {contractor.licenseNumber}
                </div>
              )}
            </div>
            <div className="pt-2 text-[10px] text-neutral-400 flex items-center gap-1">
              <Lock className="w-3 h-3 text-neutral-400" />
              <span>Public Directory Certified</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 1: OVERVIEW ── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-neutral-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Open Opportunities
              </span>
              <span className="text-2xl font-bold text-neutral-900 font-mono">
                {publishedProjects.length}
              </span>
              <span className="text-xs text-neutral-500 block mt-0.5">
                Published briefs in marketplace
              </span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-neutral-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Submitted Quotations
              </span>
              <span className="text-2xl font-bold text-neutral-900 font-mono">
                {quoteStats.total}
              </span>
              <span className="text-xs text-neutral-500 block mt-0.5">
                Tenders delivered
              </span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-neutral-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Under Review
              </span>
              <span className="text-2xl font-bold text-neutral-900 font-mono">
                {quoteStats.submitted + quoteStats.underReview}
              </span>
              <span className="text-xs text-neutral-500 block mt-0.5">
                Awaiting homeowner decision
              </span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-neutral-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Awarded Contracts
              </span>
              <span className="text-2xl font-bold text-neutral-900 font-mono">
                {quoteStats.accepted}
              </span>
              <span className="text-xs text-neutral-500 block mt-0.5">
                Winning tenders
              </span>
            </div>
          </div>

          {/* Useful Business Actions */}
          <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-4">
            <h3 className="text-sm font-bold text-neutral-900">Recommended Business Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  if (onNavigateSection) onNavigateSection('opportunities')
                  else setActiveTab('discover')
                }}
                className="p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-neutral-50/50 hover:bg-white text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-neutral-900 flex items-center justify-between">
                  <span>Browse Opportunities</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Explore {publishedProjects.length} published project briefs and prepare line-item bids.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onNavigateSection) onNavigateSection('quotations')
                  else setActiveTab('quotations')
                }}
                className="p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-neutral-50/50 hover:bg-white text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-neutral-900 flex items-center justify-between">
                  <span>View Submitted Bids</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Track decision status across {myQuotations.length} active client quotations.
                </p>
              </button>

              <button
                type="button"
                onClick={onEditProfile}
                className="p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-neutral-50/50 hover:bg-white text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-neutral-900 flex items-center justify-between">
                  <span>Update Business Details</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Keep specializations, operating locations, and license details up to date.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SECTION 2: PROJECT OPPORTUNITIES ── */}
      {activeTab === 'discover' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                Marketplace Project Opportunities
              </h2>
              <p className="text-xs text-neutral-500">
                Genuinely published homeowner architectural briefs open for contractor tenders.
              </p>
            </div>

            {/* Search & Location Filter */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects or types..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 bg-white"
                />
              </div>

              {availableCities.length > 2 && (
                <select
                  value={selectedCityFilter}
                  onChange={(e) => setSelectedCityFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-neutral-200 bg-white text-neutral-700 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                >
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city === 'All' ? 'All Cities' : city}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-3 border border-neutral-200">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Project Briefs Found</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                {searchQuery || selectedCityFilter !== 'All'
                  ? 'No published projects match your search filters. Try clearing your search.'
                  : 'When homeowners publish residential architectural plans to the marketplace, they will appear here.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProjects.map((p) => {
                const locStr = formatAddress(p.address) || p.location || 'Pune, India'
                const plotArea = p.plotDetails?.area || p.plotAreaSqFt || 0
                const floorsCount = p.floorsConfig?.length || 1
                const hasQuoted = myQuotations.some((q) => q.projectId === p.id)
                const isAwarded = Boolean(p.awardedContractorId)

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-neutral-200 p-5 hover:border-neutral-900 transition-all flex flex-col justify-between space-y-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                          {p.status || 'In Planning'}
                        </span>
                        {p.isSampleData && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-50 border border-neutral-200 text-neutral-500">
                            Demo
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                        {p.name}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                        <span className="truncate">{locStr}</span>
                      </p>

                      <div className="mt-3 pt-3 border-t border-neutral-100 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Typology:</span>
                          <strong className="text-neutral-900 truncate block">{p.houseType || 'Villa'}</strong>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Plot Area:</span>
                          <strong className="text-neutral-900 font-mono">
                            {plotArea ? `${plotArea} sq. ft.` : '—'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Levels:</span>
                          <strong className="text-neutral-900">{floorsCount} Floors</strong>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Target Budget:</span>
                          <strong className="text-neutral-900 font-mono">
                            {formatCurrencyAmount(p.targetBudget || 0, p.currency?.code || 'INR')}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-neutral-100">
                      {isAwarded ? (
                        <div className="py-2 px-3 bg-neutral-50 rounded-xl text-center text-xs font-medium text-neutral-600 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-neutral-900" />
                          <span>Contract Awarded</span>
                        </div>
                      ) : hasQuoted ? (
                        <div className="py-2 px-3 bg-emerald-50 rounded-xl text-center text-xs font-semibold text-emerald-800 border border-emerald-200 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Quotation Submitted</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedProjectForQuote(p)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Prepare &amp; Submit Quotation</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SECTION 3: MY QUOTATIONS ── */}
      {activeTab === 'quotations' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-neutral-900">My Submitted Quotations</h2>
              <p className="text-xs text-neutral-500">
                Detailed line-item tenders submitted to homeowners with status tracking.
              </p>
            </div>
          </div>

          {myQuotations.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-500 space-y-2">
              <FileText className="w-8 h-8 text-neutral-400 mx-auto" />
              <p className="font-semibold text-neutral-800">No Quotations Submitted Yet</p>
              <p className="max-w-sm mx-auto">
                Explore open project briefs in Project Opportunities to submit itemized bids.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myQuotations.map((q) => (
                <div
                  key={q.id}
                  className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          q.status === 'accepted'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : q.status === 'rejected'
                            ? 'bg-neutral-200 text-neutral-700'
                            : 'bg-neutral-900 text-white'
                        }`}
                      >
                        {q.status}
                      </span>
                      <span className="text-[11px] text-neutral-400 font-mono">
                        Submitted {q.submittedAt.split('T')[0]}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-neutral-900">{q.projectName || 'Project'}</h4>
                    <p className="text-xs text-neutral-500">
                      Duration: <strong className="font-mono">{q.estimatedDurationWeeks} Weeks</strong> &bull; {q.items?.length || 0} line items
                    </p>
                    <p className="text-xs text-neutral-600 line-clamp-1 mt-1">
                      {q.scopeOfWork}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-base font-bold text-neutral-900 font-mono block">
                      {formatCurrencyAmount(q.totalAmount, 'INR')}
                    </span>
                    {q.status === 'accepted' && (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center justify-end gap-1 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Contract Awarded to You</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Submit Quotation Modal */}
      {selectedProjectForQuote && (
        <SubmitQuotationModal
          isOpen={selectedProjectForQuote !== null}
          onClose={() => setSelectedProjectForQuote(null)}
          project={selectedProjectForQuote}
          contractor={contractor}
          authenticatedUserId={effectiveUserId}
          onQuotationSubmitted={loadData}
        />
      )}
    </div>
  )
}
