import { useMemo } from 'react'
import type { FC } from 'react'
import {
  Plus,
  ArrowRight,
  MapPin,
  HardHat,
  CreditCard,
  FolderKanban,
} from 'lucide-react'
import type { Project } from '../../types/project'
import type { UserRole, UserProfile } from '../../types/profile'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'
import { getStoredTransactions } from '../../services/financeStorage'

interface OverviewScreenProps {
  projects: Project[]
  activeRole: UserRole
  activeProfile: UserProfile | null
  onSelectProject: (projectId: string) => void
  onCreateProject: () => void
  onNavigateToTab: (tab: 'projects' | 'contractors' | 'team' | 'finance' | 'profile') => void
}

export const OverviewScreen: FC<OverviewScreenProps> = ({
  projects,
  activeRole,
  activeProfile,
  onSelectProject,
  onCreateProject,
  onNavigateToTab,
}) => {
  const isHomeowner = activeRole === 'homeowner'

  // Dynamic portfolio stats
  const stats = useMemo(() => {
    const total = projects.length
    const active = projects.filter(
      (p) => p.status === 'Under Construction' || p.status === 'Permitting'
    ).length
    const published = projects.filter((p) => p.visibility === 'published').length
    const awarded = projects.filter((p) => p.awardedContractorId).length
    const totalBudget = projects.reduce((acc, p) => acc + (p.targetBudget || p.budget || 0), 0)

    return { total, active, published, awarded, totalBudget }
  }, [projects])

  // Financial snapshot across all projects
  const financeSnapshot = useMemo(() => {
    const allTxs = getStoredTransactions()
    const paidTxs = allTxs.filter((t) => t.paymentStatus === 'Paid' && t.transactionType === 'expense')
    const totalDisbursed = paidTxs.reduce((acc, t) => acc + t.amount, 0)
    const contractorPaid = paidTxs
      .filter((t) => t.category === 'Contractor')
      .reduce((acc, t) => acc + t.amount, 0)
    const labourPaid = paidTxs
      .filter((t) => t.category === 'Labour')
      .reduce((acc, t) => acc + t.amount, 0)
    const materialsPaid = paidTxs
      .filter((t) => t.category === 'Materials & Suppliers')
      .reduce((acc, t) => acc + t.amount, 0)

    return { totalDisbursed, contractorPaid, labourPaid, materialsPaid }
  }, [])

  return (
    <div className="space-y-10 animate-in fade-in duration-150">
      {/* 1. Header & Primary Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
              {isHomeowner ? 'Homeowner Portal' : 'Contractor Portal'}
            </span>
            <span className="text-xs text-neutral-400">
              {activeProfile?.fullName || 'Active Workspace'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900">
            Overview & Operations
          </h1>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl leading-relaxed">
            Centralized spatial planning, contractor marketplace tenders, milestone schedules, and capital allocations.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateToTab('contractors')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <HardHat className="w-3.5 h-3.5 text-neutral-500" />
            <span>Contractors</span>
          </button>
        </div>
      </div>

      {/* 2. Structured Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-neutral-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
            Total Projects
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 font-mono">
            {stats.total}
          </span>
          <span className="text-xs text-neutral-500 block mt-1">
            {stats.active} under active site execution
          </span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-neutral-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
            Marketplace Briefs
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 font-mono">
            {stats.published}
          </span>
          <span className="text-xs text-neutral-500 block mt-1">
            {stats.awarded} awarded to contractors
          </span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-neutral-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
            Planned Capital
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 font-mono">
            {formatCurrencyAmount(stats.totalBudget, 'INR')}
          </span>
          <span className="text-xs text-neutral-500 block mt-1">
            Total across all project sites
          </span>
        </div>

        <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
            Actual Disbursed
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 font-mono">
            {formatCurrencyAmount(financeSnapshot.totalDisbursed, 'INR')}
          </span>
          <span className="text-xs text-neutral-600 block mt-1">
            Verified milestone disbursements
          </span>
        </div>
      </div>

      {/* 3. Projects Portfolio Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              Active Project Portfolios
            </h2>
            <p className="text-xs text-neutral-500">
              Site planning, architectural typologies, room dimensions, and awarded tenders.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToTab('projects')}
            className="text-xs font-semibold text-neutral-800 hover:text-black flex items-center gap-1 cursor-pointer"
          >
            <span>View All ({projects.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="p-12 text-center bg-neutral-50/50 rounded-2xl border border-dashed border-neutral-200">
            <div className="w-10 h-10 rounded-xl bg-white border border-neutral-200 text-neutral-700 flex items-center justify-center mx-auto mb-3 shadow-xs">
              <FolderKanban className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-neutral-900 mb-1">No Projects in Workspace</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-4">
              Begin by creating your first residential architectural plan.
            </p>
            <button
              type="button"
              onClick={onCreateProject}
              className="px-3.5 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.slice(0, 6).map((p) => {
              const locationStr = formatAddress(p.address) || p.location || 'Pune, India'
              const plotArea = p.plotDetails?.area || p.plotAreaSqFt || 0
              const floorsCount = p.floorsConfig?.length || (p.houseDesign?.floorsCount) || 1
              const isAwarded = Boolean(p.awardedContractorId)
              const isPublished = p.visibility === 'published'

              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProject(p.id)}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-2xs hover:border-neutral-400 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between space-y-4 group"
                >
                  <div>
                    {/* Header Badges */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                        {p.status}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {p.isSampleData && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-500 border border-neutral-200">
                            Demo
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            isPublished
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {isPublished ? 'Marketplace' : 'Draft'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-neutral-900 tracking-tight group-hover:underline">
                      {p.name}
                    </h3>

                    <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span className="truncate">{locationStr}</span>
                    </p>

                    {/* Specifications Grid */}
                    <div className="mt-3.5 pt-3 border-t border-neutral-100 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-neutral-400 block text-[11px]">Typology:</span>
                        <strong className="text-neutral-800 truncate block">
                          {p.houseType || 'Custom Residence'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-neutral-400 block text-[11px]">Plot Area:</span>
                        <strong className="text-neutral-800 font-mono">
                          {plotArea ? `${plotArea} sq. ft.` : '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-neutral-400 block text-[11px]">Levels:</span>
                        <strong className="text-neutral-800">
                          {floorsCount} {floorsCount === 1 ? 'Floor' : 'Floors'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-neutral-400 block text-[11px]">Budget:</span>
                        <strong className="text-neutral-900 font-mono">
                          {formatCurrencyAmount(p.targetBudget || 0, p.currency.code || 'INR')}
                        </strong>
                      </div>
                    </div>

                    {/* Contractor Assignment Badge */}
                    <div className="mt-3.5 p-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs flex items-center justify-between">
                      <span className="text-neutral-500 flex items-center gap-1 text-[11px]">
                        <HardHat className="w-3.5 h-3.5 text-neutral-400" />
                        Contractor:
                      </span>
                      <strong className={isAwarded ? 'text-neutral-900 font-semibold' : 'text-neutral-500'}>
                        {isAwarded ? p.awardedContractorName : 'Open for Bids'}
                      </strong>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs font-semibold text-neutral-800 group-hover:text-black">
                    <span>Open Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 4. Financial Snapshot Card (Overview retains compact summary, links to Finance) */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              Capital &amp; Expenditure Snapshot
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Verified disbursements ledger summary. Invoices and material orders managed in the dedicated Finance module.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab('finance')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <CreditCard className="w-3.5 h-3.5 text-neutral-500" />
            <span>Open Finance Module</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              Contractor Disbursements
            </span>
            <span className="text-lg font-extrabold text-neutral-900 font-mono mt-1 block">
              {formatCurrencyAmount(financeSnapshot.contractorPaid, 'INR')}
            </span>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">Framing &amp; civil stage advances</span>
          </div>

          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              Materials Consignments
            </span>
            <span className="text-lg font-extrabold text-neutral-900 font-mono mt-1 block">
              {formatCurrencyAmount(financeSnapshot.materialsPaid, 'INR')}
            </span>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">Cement, rebar &amp; masonry blocks</span>
          </div>

          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              Labour Workforce Disbursements
            </span>
            <span className="text-lg font-extrabold text-neutral-900 font-mono mt-1 block">
              {formatCurrencyAmount(financeSnapshot.labourPaid, 'INR')}
            </span>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">Trade carpentry &amp; masonry wages</span>
          </div>
        </div>
      </div>
    </div>
  )
}
