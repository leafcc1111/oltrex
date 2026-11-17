import type { FC } from 'react'
import { 
  CheckCircle2, 
  Circle, 
  ArrowUpRight,
  MapPin
} from 'lucide-react'
import type { Project } from '../../types/project'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'

interface OverviewTabProps {
  project: Project
  onNavigateTab: (tab: 'overview' | 'budget' | 'plot' | 'design' | 'team') => void
  onToggleMilestone: (milestoneId: string) => void
}

export const OverviewTab: FC<OverviewTabProps> = ({
  project,
  onNavigateTab,
  onToggleMilestone,
}) => {
  const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
  const targetBudget = project.targetBudget || 25000000
  const actualSpent = (project.budgetLineItems || []).reduce((acc, i) => acc + (i.actualExpense || 0), 0)
  const spentPercent = targetBudget > 0 ? Math.min(100, Math.round((actualSpent / targetBudget) * 100)) : 0
  
  const milestones = project.milestones || []
  const completedMilestones = milestones.filter((m) => m.status === 'Completed').length
  const floorsCount = (project.floorsConfig || []).length

  return (
    <div className="space-y-6">
      {/* Executive Summary Card */}
      <div className="bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block mb-1">
              Project Statement & Scope
            </span>
            <h2 className="text-xl font-serif font-semibold text-[#262B27] tracking-tight mb-2">
              {project.name}
            </h2>
            <p className="text-xs text-[#576059] leading-relaxed">
              {project.description}
            </p>

            <div className="flex items-center gap-1.5 text-xs text-[#262B27] font-medium mt-3">
              <MapPin className="w-3.5 h-3.5 text-[#29483D] shrink-0" />
              <span>
                {formatAddress(project.address) || project.location || 'Location specified on record'}
              </span>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 p-3.5 bg-[#FAF8F5] rounded-xl border border-[#E5DED2] shrink-0">
            <div className="text-left md:text-right">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Homeowner / Client</span>
              <span className="text-xs font-semibold text-[#262B27]">{project.clientName}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Target Handover</span>
              <span className="text-xs font-medium text-[#262B27] font-mono">{project.targetCompletionDate || 'Dec 2026'}</span>
            </div>
          </div>
        </div>

        {/* Highlight Spec Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-6 mt-6 border-t border-[#E5DED2]">
          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Plot Area</span>
            <span className="text-sm font-serif font-semibold text-[#262B27] mt-0.5 block">
              {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">House Type</span>
            <span className="text-xs font-semibold text-[#262B27] mt-0.5 block truncate">
              {project.houseType}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Architecture</span>
            <span className="text-xs font-semibold text-[#262B27] mt-0.5 block truncate">
              {project.architecturalStyle || 'Contemporary'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Building Floors</span>
            <span className="text-sm font-serif font-semibold text-[#262B27] mt-0.5 block">
              {floorsCount} Level{floorsCount > 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Target Budget</span>
            <span className="text-sm font-serif font-semibold text-[#262B27] mt-0.5 block">
              {formatCurrencyAmount(targetBudget, currency)}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Actual Paid</span>
            <span className="text-sm font-serif font-semibold text-[#29483D] mt-0.5 block">
              {formatCurrencyAmount(actualSpent, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Progress & Milestone Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Milestones Card */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5DED2]">
            <div>
              <h3 className="text-sm font-serif font-semibold text-[#262B27]">Construction Phasing & Milestones</h3>
              <p className="text-xs text-[#576059] mt-0.5">
                {completedMilestones} of {milestones.length} milestones completed
              </p>
            </div>
            <span className="text-xs font-mono font-medium text-[#29483D] bg-[#DCE5DC] px-2 py-0.5 rounded">
              Phase Tracker
            </span>
          </div>

          <div className="space-y-3">
            {milestones.map((milestone) => {
              const isCompleted = milestone.status === 'Completed'
              const isInProgress = milestone.status === 'In Progress'

              return (
                <div
                  key={milestone.id}
                  onClick={() => onToggleMilestone(milestone.id)}
                  className={`p-3.5 rounded-lg border transition-all flex items-start justify-between gap-4 cursor-pointer group ${
                    isCompleted
                      ? 'bg-[#FAF8F5]/60 border-[#E5DED2] text-neutral-500'
                      : isInProgress
                      ? 'bg-white border-[#29483D] ring-1 ring-[#29483D]'
                      : 'bg-white border-[#E5DED2] hover:border-[#AD8B5E]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      className="mt-0.5 text-[#29483D] group-hover:scale-105 transition-transform"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-[#29483D]" />
                      ) : isInProgress ? (
                        <div className="w-4 h-4 rounded-full border-2 border-[#29483D] border-t-transparent animate-spin" />
                      ) : (
                        <Circle className="w-4 h-4 text-neutral-300" />
                      )}
                    </button>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#262B27]">
                          {milestone.title}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#FAF8F5] text-[#29483D] uppercase tracking-wide border border-[#E5DED2]">
                          {milestone.phase}
                        </span>
                      </div>
                      {milestone.notes && (
                        <p className="text-[11px] text-[#576059] mt-0.5">{milestone.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-mono text-[#576059] block">
                      {milestone.targetDate}
                    </span>
                    <span
                      className={`text-[10px] font-medium block mt-0.5 ${
                        isCompleted
                          ? 'text-[#29483D]'
                          : isInProgress
                          ? 'text-[#AD8B5E] font-bold'
                          : 'text-neutral-400'
                      }`}
                    >
                      {milestone.status}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Workspace Quick Links */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#E5DED2] p-5 shadow-xs space-y-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#AD8B5E]">
              Capital Disbursement
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#576059]">Paid to Date</span>
                <span className="font-semibold text-[#262B27] font-mono">{spentPercent}%</span>
              </div>
              <div className="w-full bg-[#FAF8F5] border border-[#E5DED2] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#29483D] h-full rounded-full transition-all duration-300"
                  style={{ width: `${spentPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-neutral-400 pt-1 font-mono">
                <span>{formatCurrencyAmount(actualSpent, currency)}</span>
                <span>{formatCurrencyAmount(targetBudget, currency)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('budget')}
              className="w-full mt-3 py-2 text-xs font-semibold text-[#29483D] bg-[#DCE5DC]/50 hover:bg-[#DCE5DC] rounded-lg border border-[#DCE5DC] transition-colors flex items-center justify-center gap-1.5"
            >
              <span>Manage Dedicated Budget</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-xl border border-[#E5DED2] p-5 shadow-xs space-y-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#AD8B5E]">
              Workspace Navigation
            </h4>
            <div className="space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => onNavigateTab('plot')}
                className="w-full p-2.5 rounded-lg text-left hover:bg-[#FAF8F5] border border-transparent hover:border-[#E5DED2] transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-medium text-[#262B27] block">Plot & Boundary Details</span>
                  <span className="text-neutral-400 text-[11px]">{project.plotDetails.facing} facing • {project.plotDetails.terrain}</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('design')}
                className="w-full p-2.5 rounded-lg text-left hover:bg-[#FAF8F5] border border-transparent hover:border-[#E5DED2] transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-medium text-[#262B27] block">House Typology & Rooms</span>
                  <span className="text-neutral-400 text-[11px]">{floorsCount} Floors Configured</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('team')}
                className="w-full p-2.5 rounded-lg text-left hover:bg-[#FAF8F5] border border-transparent hover:border-[#E5DED2] transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="font-medium text-[#262B27] block">Consultants & Team</span>
                  <span className="text-neutral-400 text-[11px]">{(project.team || []).length} Stakeholders</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
