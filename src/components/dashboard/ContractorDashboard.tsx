import { useState, useEffect, useCallback } from 'react'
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
} from 'lucide-react'
import type { ContractorProfile } from '../../types/profile'
import type { Project } from '../../types/project'
import type { Quotation } from '../../types/quotation'
import { getQuotationsByContractor } from '../../services/quotationStorage'
import { getMarketplacePublishedProjects } from '../../services/projectStorageSync'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'
import { SubmitQuotationModal } from '../quotations/SubmitQuotationModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface ContractorDashboardProps {
  contractor: ContractorProfile
  onEditProfile: () => void
  onSwitchToHomeowner: () => void
  onSelectProject?: (projectId: string) => void
}

type ContractorTab = 'discover' | 'quotations' | 'active'

export const ContractorDashboard: FC<ContractorDashboardProps> = ({
  contractor,
  onEditProfile,
  onSwitchToHomeowner,
  onSelectProject,
}) => {
  const [activeTab, setActiveTab] = useState<ContractorTab>('discover')
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([])
  const [myQuotations, setMyQuotations] = useState<Quotation[]>([])
  const [selectedProjectForQuote, setSelectedProjectForQuote] = useState<Project | null>(null)

  useModalScrollLock(selectedProjectForQuote !== null)

  const loadData = useCallback(async () => {
    const [briefs, quotes] = await Promise.all([
      getMarketplacePublishedProjects(),
      getQuotationsByContractor(contractor.id),
    ])
    setPublishedProjects(briefs)
    setMyQuotations(quotes)
  }, [contractor.id])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Active Projects: strictly those genuinely awarded to this contractor
  const awardedProjects = publishedProjects.filter(
    (p) => p.awardedContractorId === contractor.id
  )

  return (
    <div className="space-y-6">
      {/* Contractor Welcome & Profile Summary Card */}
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
                {contractor.isSampleData && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                    Demo Profile
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">
                {contractor.businessName || contractor.fullName}
              </h1>

              {contractor.businessName && (
                <p className="text-xs text-neutral-500 mt-0.5">
                  Lead: <span className="font-medium text-neutral-800">{contractor.fullName}</span>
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
              <span>Edit Profile</span>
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
                <span>Track Record</span>
              </div>
              <div className="text-xs font-semibold text-neutral-900">
                {contractor.yearsExperience
                  ? `${contractor.yearsExperience} Years Industry Experience`
                  : 'Licensed Contractor'}
              </div>
            </div>
            <div className="pt-2 text-[10px] text-neutral-400 flex items-center gap-1">
              <Lock className="w-3 h-3 text-neutral-400" />
              <span>Contact details protected by privacy boundary</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="pt-6 border-t border-neutral-200 mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('discover')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'discover'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Open Briefs ({publishedProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quotations')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'quotations'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              My Proposals ({myQuotations.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'active'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Awarded Projects ({awardedProjects.length})
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: DISCOVER PUBLISHED BRIEFS */}
      {activeTab === 'discover' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                Marketplace Project Briefs
              </h2>
              <p className="text-xs text-neutral-500">
                Homeowner architectural briefs open for contractor tenders and estimates.
              </p>
            </div>
          </div>

          {publishedProjects.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-3 border border-neutral-200">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Open Briefs Published</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                When homeowners publish residential architectural plans to the marketplace, they will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {publishedProjects.map((p) => {
                const locStr = formatAddress(p.address) || p.location || 'Pune, India'
                const plotArea = p.plotDetails?.area || p.plotAreaSqFt || 0
                const floorsCount = p.floorsConfig?.length || 1
                const hasQuoted = myQuotations.some((q) => q.projectId === p.id)
                const isAwarded = Boolean(p.awardedContractorId)

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-xl border border-neutral-200 p-5 hover:border-neutral-300 transition-colors flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                          Open Brief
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
                            {formatCurrencyAmount(p.targetBudget || 0, p.currency.code || 'INR')}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                      {isAwarded ? (
                        <span className="text-xs font-medium text-neutral-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-neutral-900" />
                          Contract Awarded
                        </span>
                      ) : hasQuoted ? (
                        <span className="text-xs font-medium text-neutral-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-neutral-900" />
                          Quotation Submitted
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedProjectForQuote(p)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Submit Quotation</span>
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

      {/* TAB 2: MY SUBMITTED QUOTATIONS */}
      {activeTab === 'quotations' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
          <div>
            <h3 className="text-base font-bold text-neutral-900">Submitted Proposals</h3>
            <p className="text-xs text-neutral-500">
              Tenders submitted to homeowners with status tracking.
            </p>
          </div>

          {myQuotations.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-500">
              No quotations submitted yet. Discover open briefs in the first tab to bid.
            </div>
          ) : (
            <div className="space-y-3">
              {myQuotations.map((q) => (
                <div
                  key={q.id}
                  className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded ${
                          q.status === 'accepted'
                            ? 'bg-neutral-900 text-white'
                            : q.status === 'rejected'
                            ? 'bg-neutral-200 text-neutral-700'
                            : 'bg-neutral-100 text-neutral-800 border border-neutral-200'
                        }`}
                      >
                        {q.status}
                      </span>
                      <span className="text-[11px] text-neutral-400 font-mono">
                        Submitted {q.submittedAt.split('T')[0]}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-neutral-900">{q.projectName || 'Project'}</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Duration: <strong className="font-mono">{q.estimatedDurationWeeks} Weeks</strong> | {q.items.length} line items
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-base font-bold text-neutral-900 font-mono block">
                      {formatCurrencyAmount(q.totalAmount, 'INR')}
                    </span>
                    {q.status === 'accepted' && (
                      <span className="text-xs font-semibold text-neutral-900">
                        Contract Awarded to You
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ACTIVE AWARDED PROJECTS */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-neutral-900">Awarded Construction Sites</h3>
            <p className="text-xs text-neutral-500">
              Projects for which your enterprise was officially awarded the contract.
            </p>
          </div>

          {awardedProjects.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-3 border border-neutral-200">
                <HardHat className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Active Awarded Contracts Yet</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                When a homeowner officially awards their project to your proposal, it will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {awardedProjects.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-xl border border-neutral-200 p-5 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white">
                        Contract Active
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">Under Construction</span>
                    </div>

                    <h4 className="text-base font-bold text-neutral-900">{p.name}</h4>
                    <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-neutral-400" />
                      <span>{formatAddress(p.address) || p.location}</span>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-neutral-900">
                      Target: {formatCurrencyAmount(p.targetBudget || 0, p.currency.code || 'INR')}
                    </span>
                    {onSelectProject && (
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-lg text-xs font-medium cursor-pointer transition-colors"
                      >
                        <span>Open Workspace</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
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
          onQuotationSubmitted={loadData}
        />
      )}
    </div>
  )
}
