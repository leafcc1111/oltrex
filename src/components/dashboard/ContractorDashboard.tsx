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
  Download,
  Loader2,
  X,
  Calendar,
  Eye,
} from 'lucide-react'
import type { ContractorProfile } from '../../types/profile'
import type { Project } from '../../types/project'
import type { Quotation, QuotationRequest } from '../../types/quotation'
import { getQuotationsByContractor } from '../../services/quotationStorage'
import { getRequestsForContractor } from '../../services/quotationRequestStorage'
import {
  getMarketplacePublishedProjects,
} from '../../services/projectStorageSync'
import { formatCurrencyAmount } from '../../data/addressHelper'
import { calculateBuildingProgram } from '../../utils/roomCalculations'
import { downloadMarketplaceProjectPdf } from '../../utils/marketplaceProjectPdf'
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
type OpportunitiesSubTab = 'all' | 'asked'

function formatGeneralLocation(project: Project): string {
  const addr = project.address || ({} as Project['address'])
  const parts = [addr.locality, addr.city, addr.stateName, addr.countryName]
    .map((v) => (v ? v.trim() : ''))
    .filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : 'Location on record'
}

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
  const [opportunitiesSubTab, setOpportunitiesSubTab] = useState<OpportunitiesSubTab>('all')

  const [publishedProjects, setPublishedProjects] = useState<Project[]>([])
  const [myQuotations, setMyQuotations] = useState<Quotation[]>([])
  const [askedRequests, setAskedRequests] = useState<QuotationRequest[]>([])
  const [selectedProjectForQuote, setSelectedProjectForQuote] = useState<Project | null>(null)
  const [selectedProjectForDetails, setSelectedProjectForDetails] = useState<Project | null>(null)
  const [downloadingProjectId, setDownloadingProjectId] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<{ projectId: string; message: string } | null>(
    null
  )

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCityFilter, setSelectedCityFilter] = useState('All')

  useModalScrollLock(selectedProjectForQuote !== null || selectedProjectForDetails !== null)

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
      setAskedRequests([])
      return
    }
    const [briefs, quotes, requests] = await Promise.all([
      getMarketplacePublishedProjects(effectiveUserId),
      getQuotationsByContractor(contractor.id, effectiveUserId),
      getRequestsForContractor(contractor.id, effectiveUserId),
    ])
    if (requestId !== loadSeqRef.current) return
    setPublishedProjects(briefs)
    setMyQuotations(quotes)
    setAskedRequests(requests.filter((r) => r.status !== 'cancelled'))
  }, [contractor, effectiveUserId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleOpenDetailsModal = (project: Project) => {
    setSelectedProjectForDetails(project)
  }

  const handleDownloadBrief = async (project: Project) => {
    if (downloadingProjectId === project.id) return
    setDownloadError(null)
    setDownloadingProjectId(project.id)
    try {
      await downloadMarketplaceProjectPdf(project)
    } catch (err) {
      setDownloadError({
        projectId: project.id,
        message: err instanceof Error ? err.message : 'Failed to generate project brief PDF.',
      })
    } finally {
      setDownloadingProjectId(null)
    }
  }

  // Quotation metrics
  const quoteStats = useMemo(() => {
    const total = myQuotations.length
    const accepted = myQuotations.filter((q) => q.status === 'accepted').length
    const submitted = myQuotations.filter((q) => q.status === 'submitted').length
    const underReview = myQuotations.filter((q) => q.status === 'under_review').length
    return { total, accepted, submitted, underReview }
  }, [myQuotations])

  // Filtered published projects for All in Marketplace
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

  // Joined Asked Quotation items restricted to requests addressed to this contractor profile
  const filteredAskedItems = useMemo(() => {
    const projectMap = new Map(publishedProjects.map((p) => [p.id, p]))
    const quoteSet = new Set(myQuotations.map((q) => q.projectId))

    return askedRequests
      .map((req) => {
        const proj = projectMap.get(req.projectId)
        if (!proj) return null
        const effectiveStatus =
          req.status === 'quotation_submitted' || quoteSet.has(req.projectId)
            ? 'quotation_submitted'
            : req.status
        return { request: { ...req, status: effectiveStatus }, project: proj }
      })
      .filter((item): item is { request: QuotationRequest; project: Project } => item !== null)
      .filter(({ project: p }) => {
        const matchesSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.houseType && p.houseType.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.address?.city && p.address.city.toLowerCase().includes(searchQuery.toLowerCase()))

        const matchesCity =
          selectedCityFilter === 'All' ||
          (p.address?.city && p.address.city.toLowerCase() === selectedCityFilter.toLowerCase())

        return matchesSearch && matchesCity
      })
  }, [askedRequests, publishedProjects, myQuotations, searchQuery, selectedCityFilter])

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
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-neutral-200">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white">
                  Contractor Portal
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                  Profile {profileCompletion}% Complete
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight break-words">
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
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span>Business Profile</span>
            </button>

            <button
              type="button"
              onClick={onSwitchToHomeowner}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-3.5 sm:p-5 bg-white rounded-2xl border border-neutral-200 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Open Opportunities
              </span>
              <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
                {publishedProjects.length}
              </span>
              <span className="text-[11px] sm:text-xs text-neutral-500 block mt-0.5">
                Published briefs in marketplace
              </span>
            </div>

            <div className="p-3.5 sm:p-5 bg-white rounded-2xl border border-neutral-200 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Submitted Quotations
              </span>
              <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
                {quoteStats.total}
              </span>
              <span className="text-[11px] sm:text-xs text-neutral-500 block mt-0.5">
                Tenders delivered
              </span>
            </div>

            <div className="p-3.5 sm:p-5 bg-white rounded-2xl border border-neutral-200 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Under Review
              </span>
              <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
                {quoteStats.submitted + quoteStats.underReview}
              </span>
              <span className="text-[11px] sm:text-xs text-neutral-500 block mt-0.5">
                Awaiting homeowner decision
              </span>
            </div>

            <div className="p-3.5 sm:p-5 bg-white rounded-2xl border border-neutral-200 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Awarded Contracts
              </span>
              <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
                {quoteStats.accepted}
              </span>
              <span className="text-[11px] sm:text-xs text-neutral-500 block mt-0.5">
                Winning tenders
              </span>
            </div>
          </div>

          {/* Useful Business Actions */}
          <div className="p-4 sm:p-6 bg-white rounded-2xl border border-neutral-200 space-y-4">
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
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects or types..."
                  className="w-full pl-8 pr-3 py-2.5 sm:py-1.5 min-h-[42px] sm:min-h-0 text-xs rounded-xl border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 bg-white"
                />
              </div>

              {availableCities.length > 2 && (
                <select
                  value={selectedCityFilter}
                  onChange={(e) => setSelectedCityFilter(e.target.value)}
                  className="w-full sm:w-auto px-3 sm:px-2.5 py-2.5 sm:py-1.5 min-h-[42px] sm:min-h-0 text-xs rounded-xl border border-neutral-200 bg-white text-neutral-700 focus:outline-none focus:ring-1 focus:ring-neutral-900"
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

          {/* Exactly Two Primary Tabs: All in Marketplace | Asked Quotation */}
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 bg-neutral-100 rounded-xl border border-neutral-200 text-xs font-medium">
            <button
              type="button"
              onClick={() => setOpportunitiesSubTab('all')}
              className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center text-[11px] sm:text-xs ${
                opportunitiesSubTab === 'all'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              All in Marketplace ({filteredProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setOpportunitiesSubTab('asked')}
              className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center text-[11px] sm:text-xs ${
                opportunitiesSubTab === 'asked'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Asked Quotation ({filteredAskedItems.length})
            </button>
          </div>

          {opportunitiesSubTab === 'all' ? (
            filteredProjects.length === 0 ? (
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
                  const locStr = formatGeneralLocation(p)
                  const plotArea = p.plotDetails?.area || p.plotAreaSqFt || 0
                  const floorsCount = p.floorsConfig?.length || 1
                  const hasQuoted = myQuotations.some((q) => q.projectId === p.id)
                  const isAwarded = Boolean(p.awardedContractorId)
                  const isDownloading = downloadingProjectId === p.id

                  return (
                    <div
                      key={p.id}
                      onClick={() => handleOpenDetailsModal(p)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleOpenDetailsModal(p)
                        }
                      }}
                      className="bg-white rounded-2xl border border-neutral-200 p-5 hover:border-neutral-900 transition-all flex flex-col justify-between space-y-4 shadow-xs cursor-pointer text-left"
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
                            <strong className="text-neutral-900 truncate block">{p.houseType || '—'}</strong>
                          </div>
                          <div>
                            <span className="text-neutral-400 block text-[10px]">Plot Area:</span>
                            <strong className="text-neutral-900 font-mono">
                              {plotArea ? `${plotArea} ${p.plotDetails?.unit || 'sq. ft.'}` : '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-neutral-400 block text-[10px]">Levels:</span>
                            <strong className="text-neutral-900">{floorsCount} Floors</strong>
                          </div>
                          <div>
                            <span className="text-neutral-400 block text-[10px]">Target Budget:</span>
                            <strong className="text-neutral-900 font-mono">
                              {p.targetBudget
                                ? formatCurrencyAmount(p.targetBudget, p.currency?.code || 'INR')
                                : '—'}
                            </strong>
                          </div>
                        </div>

                        {downloadError?.projectId === p.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-3 px-2.5 py-1.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-700"
                          >
                            {downloadError.message}
                          </div>
                        )}
                      </div>

                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="pt-3 border-t border-neutral-100 space-y-2"
                      >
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
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedProjectForQuote(p)
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Give Quotation</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isDownloading}
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleDownloadBrief(p)
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200 rounded-xl text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>Download Project Document</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          ) : filteredAskedItems.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-3 border border-neutral-200">
                <Send className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 mb-1">
                No Direct Quotation Requests
              </h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                When homeowners specifically invite your profile from the Contractor Directory to quote on their project, requests appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAskedItems.map(({ request: req, project: p }) => {
                const locStr = formatGeneralLocation(p)
                const isSubmitted = req.status === 'quotation_submitted'
                const reqDate = req.requestedAt ? req.requestedAt.split('T')[0] : '—'

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl border border-neutral-200 p-5 flex flex-col justify-between space-y-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                          {p.status || 'In Planning'}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            isSubmitted
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-neutral-900 text-white border-neutral-900'
                          }`}
                        >
                          {isSubmitted ? 'Quotation Submitted' : 'Requested'}
                        </span>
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
                          <span className="text-neutral-400 block text-[10px]">Target Budget:</span>
                          <strong className="text-neutral-900 font-mono">
                            {p.targetBudget
                              ? formatCurrencyAmount(p.targetBudget, p.currency?.code || 'INR')
                              : '—'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Requested On:</span>
                          <strong className="text-neutral-900 font-mono flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-neutral-400" />
                            <span>{reqDate}</span>
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-neutral-100 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDetailsModal(p)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-200 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-neutral-500" />
                        <span>View Project Details</span>
                      </button>

                      {!isSubmitted ? (
                        <button
                          type="button"
                          onClick={() => setSelectedProjectForQuote(p)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          <span>Give Quotation</span>
                        </button>
                      ) : (
                        <div className="py-2 sm:py-1.5 px-3 bg-emerald-50 rounded-xl text-center text-xs font-semibold text-emerald-800 border border-emerald-200 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Quotation Submitted</span>
                        </div>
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
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-neutral-900">My Submitted Quotations</h2>
              <p className="text-xs text-neutral-500">
                Detailed line-item tenders submitted to homeowners with status tracking.
              </p>
            </div>
          </div>

          {myQuotations.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-xs text-neutral-500 space-y-2">
              <FileText className="w-8 h-8 text-neutral-400 mx-auto" />
              <p className="font-semibold text-neutral-800">No Quotations Submitted Yet</p>
              <p className="max-w-sm mx-auto">
                Explore open project briefs in Project Opportunities to submit itemized bids.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myQuotations.map((q) => {
                const durationLabel =
                  q.estimatedDurationValue && q.estimatedDurationUnit
                    ? `${q.estimatedDurationValue} ${
                        q.estimatedDurationUnit === 'months' ? 'Months' : 'Weeks'
                      }`
                    : `${q.estimatedDurationWeeks} Weeks`
                const primaryAmount =
                  typeof q.contractorProposedBudget === 'number'
                    ? q.contractorProposedBudget
                    : q.totalAmount

                return (
                  <div
                    key={q.id}
                    className="p-4 sm:p-5 bg-neutral-50 rounded-2xl border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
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

                      <h4 className="text-sm font-bold text-neutral-900 break-words">{q.projectName || 'Project'}</h4>
                      <p className="text-xs text-neutral-500">
                        Duration: <strong className="font-mono">{durationLabel}</strong> &bull;{' '}
                        {q.items?.length || 0} BOQ items &bull; BOQ Total:{' '}
                        <strong className="font-mono">
                          {formatCurrencyAmount(q.totalAmount, 'INR')}
                        </strong>
                      </p>
                      <p className="text-xs text-neutral-600 line-clamp-1 mt-1">
                        {q.scopeOfWork}
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-200/80">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">
                        Proposed Budget
                      </span>
                      <span className="text-base font-bold text-neutral-900 font-mono block">
                        {formatCurrencyAmount(primaryAmount, 'INR')}
                      </span>
                      {q.status === 'accepted' && (
                        <span className="text-xs font-semibold text-emerald-700 flex items-center sm:justify-end gap-1 mt-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Contract Awarded to You</span>
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Sanitized Contractor Project Details Modal */}
      {selectedProjectForDetails && (() => {
        const p = selectedProjectForDetails
        const program = calculateBuildingProgram(p.floorsConfig)
        const plot = p.plotDetails || {}
        const locStr = formatGeneralLocation(p)
        const currencyCode = p.currency?.code || 'INR'
        const hasQuoted = myQuotations.some((q) => q.projectId === p.id)

        return (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setSelectedProjectForDetails(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-neutral-200 max-w-2xl w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-neutral-200 bg-neutral-50 shrink-0">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Marketplace Project Brief &bull; {p.status || 'In Planning'}
                  </span>
                  <h3 className="text-base font-bold text-neutral-900 mt-0.5 break-words">{p.name}</h3>
                  <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                    <span className="break-words">{locStr}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProjectForDetails(null)}
                  className="inline-flex items-center justify-center w-10 h-10 sm:w-auto sm:h-auto sm:p-1 -mr-1.5 sm:mr-0 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer shrink-0"
                  aria-label="Close project details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5 flex-1 overflow-y-auto overscroll-contain text-xs">
                {/* Summary Metrics */}
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] uppercase font-bold text-neutral-400 block">
                      Target Budget
                    </span>
                    <strong className="text-neutral-900 font-mono mt-0.5 block">
                      {p.targetBudget ? formatCurrencyAmount(p.targetBudget, currencyCode) : '—'}
                    </strong>
                  </div>
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] uppercase font-bold text-neutral-400 block">
                      House Type
                    </span>
                    <strong className="text-neutral-900 mt-0.5 block">{p.houseType || '—'}</strong>
                  </div>
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] uppercase font-bold text-neutral-400 block">
                      Architectural Style
                    </span>
                    <strong className="text-neutral-900 mt-0.5 block">
                      {p.architecturalStyle || '—'}
                    </strong>
                  </div>
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] uppercase font-bold text-neutral-400 block">
                      Target Completion
                    </span>
                    <strong className="text-neutral-900 font-mono mt-0.5 block">
                      {p.targetCompletionDate || '—'}
                    </strong>
                  </div>
                </div>

                {p.description && (
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                      Project Description
                    </h4>
                    <p className="text-neutral-700 leading-relaxed bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                      {p.description}
                    </p>
                  </div>
                )}

                {/* Sanitized Plot & Site Specs */}
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
                    Plot &amp; Site Conditions
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 bg-neutral-50 rounded-xl border border-neutral-200">
                    <div>
                      <span className="text-neutral-400 block text-[10px]">Plot Area</span>
                      <strong className="text-neutral-900 font-mono">
                        {plot.area ? `${plot.area} ${plot.unit || 'sq. ft.'}` : '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px]">Shape &amp; Facing</span>
                      <strong className="text-neutral-900">
                        {[plot.shape, plot.facing].filter(Boolean).join(' • ') || '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px]">Terrain &amp; Road</span>
                      <strong className="text-neutral-900">
                        {[plot.terrain, plot.roadAccessType].filter(Boolean).join(' • ') || '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Floor-Wise Planning */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Floor-Wise Room Plan
                    </h4>
                    <span className="text-[11px] font-mono text-neutral-600">
                      {program.totalFloors} Floor{program.totalFloors === 1 ? '' : 's'} &bull;{' '}
                      {program.totalRooms} Room{program.totalRooms === 1 ? '' : 's'}
                    </span>
                  </div>

                  {(p.floorsConfig || []).length === 0 ? (
                    <p className="text-neutral-500 italic">No floor specifications configured.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {(p.floorsConfig || []).map((fl) => (
                        <div
                          key={fl.id}
                          className="p-3 rounded-xl border border-neutral-200 bg-neutral-50/70"
                        >
                          <div className="font-bold text-neutral-900 mb-1.5">{fl.name}</div>
                          {fl.rooms.length === 0 ? (
                            <span className="text-neutral-500">No rooms listed</span>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {fl.rooms.map((rm) => (
                                <div
                                  key={rm.id}
                                  className="px-2.5 py-1.5 bg-white rounded-lg border border-neutral-200 flex items-center justify-between gap-2"
                                >
                                  <span className="font-medium text-neutral-900 truncate">
                                    {rm.customName || rm.type}
                                    {rm.quantity > 1 ? ` (x${rm.quantity})` : ''}
                                  </span>
                                  {rm.lengthFt && rm.widthFt ? (
                                    <span className="text-[11px] font-mono text-neutral-500 shrink-0">
                                      {rm.lengthFt} ft &times; {rm.widthFt} ft
                                    </span>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Details Modal Footer */}
              <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-neutral-50 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownloadBrief(p)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white hover:bg-neutral-100 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Project Document</span>
                </button>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {!hasQuoted && !p.awardedContractorId && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProjectForDetails(null)
                        setSelectedProjectForQuote(p)
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Give Quotation</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}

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
