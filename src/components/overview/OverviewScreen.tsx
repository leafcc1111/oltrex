import { useMemo } from 'react'
import type { FC } from 'react'
import {
  Plus,
  ArrowRight,
  MapPin,
  HardHat,
  FolderKanban,
  FileText,
} from 'lucide-react'
import type { Project } from '../../types/project'
import type { HomeownerProfile } from '../../types/profile'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'
import { getStoredQuotations } from '../../services/quotationStorage'

interface OverviewScreenProps {
  projects: Project[]
  profile: HomeownerProfile | null
  userEmail?: string | null
  onSelectProject: (projectId: string) => void
  onCreateProject: () => void
  onNavigateToTab: (tab: 'projects' | 'contractors' | 'quotations' | 'profile') => void
}

export const OverviewScreen: FC<OverviewScreenProps> = ({
  projects,
  profile,
  userEmail,
  onSelectProject,
  onCreateProject,
  onNavigateToTab,
}) => {
  // Real project counts
  const stats = useMemo(() => {
    const total = projects.length
    const underConstruction = projects.filter((p) => p.status === 'Under Construction').length
    const inPlanning = projects.filter((p) => p.status === 'In Planning' || !p.status).length
    const published = projects.filter((p) => p.visibility === 'published').length
    const awarded = projects.filter((p) => Boolean(p.awardedContractorId)).length

    return { total, underConstruction, inPlanning, published, awarded }
  }, [projects])

  // Quotations received for homeowner's projects
  const relevantQuotations = useMemo(() => {
    const allQuotes = getStoredQuotations()
    const projectIds = new Set(projects.map((p) => p.id))
    return allQuotes.filter((q) => projectIds.has(q.projectId))
  }, [projects])

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* 1. Account Identity & Welcome Banner */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 pb-5 sm:pb-6 border-b border-neutral-200">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 text-white">
                Homeowner Portal
              </span>
              {profile?.city && (
                <span className="inline-flex items-center gap-1 text-xs text-neutral-500 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <span>{profile.city}{profile.state ? `, ${profile.state}` : ''}</span>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-neutral-900 break-words">
              {profile?.fullName ? `Welcome back, ${profile.fullName}` : 'Welcome to OLTREX'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1 max-w-xl leading-relaxed break-words">
              {userEmail && <span className="font-mono text-neutral-600 mr-2 break-all sm:break-normal">{userEmail}</span>}
              Manage residential architectural briefs, tender published opportunities, and review itemized contractor quotations.
            </p>
          </div>

          {/* Useful Project Actions */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>New Project</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('contractors')}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] sm:min-h-0 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <HardHat className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span>Find Contractors</span>
            </button>
          </div>
        </div>

        {/* Project Summary Metrics (Pure real counts, zero fake data) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-5 sm:pt-6">
          <div className="p-3.5 sm:p-4 bg-neutral-50 rounded-xl border border-neutral-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              Total Projects
            </span>
            <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
              {stats.total}
            </span>
            <span className="text-[11px] text-neutral-500 block mt-0.5">
              In your portfolio
            </span>
          </div>

          <div className="p-3.5 sm:p-4 bg-neutral-50 rounded-xl border border-neutral-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              Planning &amp; Drafts
            </span>
            <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
              {stats.inPlanning}
            </span>
            <span className="text-[11px] text-neutral-500 block mt-0.5">
              Spatial briefs in design
            </span>
          </div>

          <div className="p-3.5 sm:p-4 bg-neutral-50 rounded-xl border border-neutral-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              Published Tenders
            </span>
            <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
              {stats.published}
            </span>
            <span className="text-[11px] text-neutral-500 block mt-0.5">
              Visible to contractors
            </span>
          </div>

          <div className="p-3.5 sm:p-4 bg-neutral-50 rounded-xl border border-neutral-200 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              Quotations Received
            </span>
            <span className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
              {relevantQuotations.length}
            </span>
            <span className="text-[11px] text-neutral-500 block mt-0.5">
              {stats.awarded > 0 ? `${stats.awarded} contract awarded` : 'Ready for review'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Active and Draft Projects */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-neutral-900">Your Projects</h2>
            <p className="text-xs text-neutral-500">Active construction sites and drafting workspaces.</p>
          </div>
          {projects.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateToTab('projects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-800 hover:text-black cursor-pointer py-1.5"
            >
              <span>View All ({projects.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="p-6 sm:p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center mx-auto text-neutral-500">
              <FolderKanban className="w-5 h-5 stroke-[2]" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-900">No Projects Yet</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
              Create your first residential architectural brief to configure plot dimensions, rooms, and publish tenders to verified contractors.
            </p>
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Project</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.slice(0, 3).map((project) => {
              const formattedLocation = formatAddress(project.address)
              const budgetDisplay = project.targetBudget
                ? formatCurrencyAmount(project.targetBudget, project.currency?.code || 'INR')
                : null

              return (
                <div
                  key={project.id}
                  onClick={() => onSelectProject(project.id)}
                  className="p-4 sm:p-5 bg-white rounded-2xl border border-neutral-200 hover:border-neutral-900 transition-all cursor-pointer group shadow-xs space-y-4 min-w-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-700">
                      {project.status || 'In Planning'}
                    </span>
                    {project.visibility === 'published' && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Published Tender
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-neutral-900 group-hover:text-black line-clamp-1">
                      {project.name}
                    </h3>
                    {formattedLocation && (
                      <p className="text-xs text-neutral-500 flex items-center gap-1 mt-1 min-w-0">
                        <MapPin className="w-3 h-3 shrink-0 text-neutral-400" />
                        <span className="truncate">{formattedLocation}</span>
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-neutral-400 block">
                        Target Budget
                      </span>
                      <span className="font-semibold text-neutral-900 font-mono truncate block">
                        {budgetDisplay || 'Not Specified'}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] uppercase font-bold text-neutral-400 block">
                        Floors / Rooms
                      </span>
                      <span className="font-medium text-neutral-600">
                        {project.floorsConfig?.length || 1} Floors
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. Relevant Quotation Updates */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-neutral-900">Recent Quotation Updates</h2>
            <p className="text-xs text-neutral-500">Contractor proposals submitted for your published projects.</p>
          </div>
          {relevantQuotations.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateToTab('quotations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-800 hover:text-black cursor-pointer py-1.5"
            >
              <span>Compare Quotations</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {relevantQuotations.length === 0 ? (
          <div className="p-6 sm:p-8 text-center bg-white rounded-2xl border border-neutral-200 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center mx-auto text-neutral-500">
              <FileText className="w-4 h-4 stroke-[2]" />
            </div>
            <h4 className="text-xs font-semibold text-neutral-800">No Quotations Yet</h4>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Once you publish a project tender, registered contractors will submit itemized line-item proposals here.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden">
            {relevantQuotations.slice(0, 4).map((q) => (
              <div key={q.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-neutral-50/50 transition-colors">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-neutral-900">{q.contractorName}</span>
                    {q.contractorBusiness && (
                      <span className="text-xs text-neutral-500">&bull; {q.contractorBusiness}</span>
                    )}
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      q.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : q.status === 'rejected'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-neutral-100 text-neutral-700'
                    }`}>
                      {q.status}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 line-clamp-1">{q.scopeOfWork}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 w-full sm:w-auto">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-neutral-400 block">Total Bid</span>
                    <span className="text-sm font-bold text-neutral-900 font-mono">
                      {formatCurrencyAmount(q.totalAmount, 'INR')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('quotations')}
                    className="px-4 sm:px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
