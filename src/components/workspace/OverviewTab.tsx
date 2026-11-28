import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import {
  CheckCircle2,
  Circle,
  ArrowUpRight,
  MapPin,
  Plus,
  Edit3,
  Trash2
} from 'lucide-react'
import type { Project, Milestone } from '../../types/project'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'
import { ConfirmModal } from '../common/ConfirmModal'
import { InfoButton } from '../common/InfoButton'
import { PLANNING_GUIDANCE } from '../../data/planningGuidance'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'
import { calculateBuildingProgram } from '../../utils/roomCalculations'
import { formatPlotAreaDisplay } from '../../utils/projectFormatting'

interface OverviewTabProps {
  project: Project
  onNavigateTab: (tab: 'overview' | 'budget' | 'plot' | 'design' | 'team') => void
  onToggleMilestone: (milestoneId: string) => void
  onAddMilestone?: (milestone: Milestone) => void
  onUpdateMilestone?: (milestone: Milestone) => void
  onDeleteMilestone?: (milestoneId: string) => void
}

const DEFAULT_PHASES = [
  'Site Preparation & Foundation',
  'Structural Shell & Framing',
  'Brickwork & Enclosure',
  'MEP & Infrastructure',
  'Finishing & Interiors',
  'Handover & Snagging',
  'Permits & Regulatory Approvals',
  'Custom Phase',
]

export const OverviewTab: FC<OverviewTabProps> = ({
  project,
  onNavigateTab,
  onToggleMilestone,
  onAddMilestone,
  onUpdateMilestone,
  onDeleteMilestone,
}) => {
  const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
  const targetBudget = project.targetBudget
  const actualSpent = (project.budgetLineItems || []).reduce((acc, i) => acc + (i.actualExpense || 0), 0)
  const hasTargetBudget = typeof targetBudget === 'number' && targetBudget > 0
  const spentPercent = hasTargetBudget ? Math.min(100, Math.round((actualSpent / targetBudget) * 100)) : 0

  const milestones = project.milestones || []
  const completedMilestones = milestones.filter((m) => m.status === 'Completed').length
  const floors = project.floorsConfig || []
  const floorsCount = floors.length
  const { totalRooms: totalRoomsCount } = calculateBuildingProgram(floors)

  // Milestone Modal State
  const [showMilestoneModal, setShowMilestoneModal] = useState(false)
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null)
  const [milestoneTitle, setMilestoneTitle] = useState('')
  const [milestonePhase, setMilestonePhase] = useState('')
  const [customPhaseText, setCustomPhaseText] = useState('')
  const [milestoneStatus, setMilestoneStatus] = useState<Milestone['status'] | ''>('')
  const [milestoneTargetDate, setMilestoneTargetDate] = useState('')
  const [milestoneNotes, setMilestoneNotes] = useState('')
  const [phaseError, setPhaseError] = useState<string | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  // Confirmation Modals State
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  const [milestoneToDelete, setMilestoneToDelete] = useState<string | null>(null)

  // Modal scroll lock
  useModalScrollLock(showMilestoneModal)

  const openAddMilestone = () => {
    setEditingMilestone(null)
    setMilestoneTitle('')
    setMilestonePhase('')
    setCustomPhaseText('')
    setMilestoneStatus('')
    setMilestoneTargetDate('')
    setMilestoneNotes('')
    setPhaseError(null)
    setStatusError(null)
    setShowMilestoneModal(true)
  }

  const openEditMilestone = (m: Milestone) => {
    setEditingMilestone(m)
    setMilestoneTitle(m.title)
    if (DEFAULT_PHASES.includes(m.phase)) {
      setMilestonePhase(m.phase)
      setCustomPhaseText('')
    } else {
      setMilestonePhase('Custom Phase')
      setCustomPhaseText(m.phase)
    }
    setMilestoneStatus(m.status)
    setMilestoneTargetDate(m.targetDate || '')
    setMilestoneNotes(m.notes || '')
    setPhaseError(null)
    setStatusError(null)
    setShowMilestoneModal(true)
  }

  const isFormDirty = () => {
    if (!editingMilestone) {
      return Boolean(
        milestoneTitle.trim() ||
        milestonePhase ||
        customPhaseText.trim() ||
        milestoneStatus ||
        milestoneTargetDate ||
        milestoneNotes.trim()
      )
    }
    const currentPhase = milestonePhase === 'Custom Phase' ? customPhaseText.trim() : milestonePhase
    return (
      milestoneTitle.trim() !== editingMilestone.title ||
      currentPhase !== editingMilestone.phase ||
      milestoneStatus !== editingMilestone.status ||
      (milestoneTargetDate || '') !== (editingMilestone.targetDate || '') ||
      (milestoneNotes.trim() || '') !== (editingMilestone.notes || '')
    )
  }

  const handleCloseMilestoneModal = () => {
    if (isFormDirty()) {
      setShowDiscardConfirm(true)
    } else {
      setShowMilestoneModal(false)
      setEditingMilestone(null)
    }
  }

  const handleConfirmDiscard = () => {
    setShowDiscardConfirm(false)
    setShowMilestoneModal(false)
    setEditingMilestone(null)
  }

  const handleMilestoneSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!milestoneTitle.trim()) return

    if (!milestonePhase) {
      setPhaseError('Please select a construction phase.')
      return
    }

    if (!milestoneStatus) {
      setStatusError('Please select a status for this milestone.')
      return
    }

    const resolvedPhase = milestonePhase === 'Custom Phase' && customPhaseText.trim()
      ? customPhaseText.trim()
      : milestonePhase

    if (editingMilestone) {
      if (onUpdateMilestone) {
        onUpdateMilestone({
          ...editingMilestone,
          title: milestoneTitle.trim(),
          phase: resolvedPhase,
          status: milestoneStatus as Milestone['status'],
          targetDate: milestoneTargetDate.trim() || 'TBD',
          notes: milestoneNotes.trim(),
        })
      }
    } else {
      if (onAddMilestone) {
        const newM: Milestone = {
          id: `m-${Date.now()}`,
          title: milestoneTitle.trim(),
          phase: resolvedPhase,
          status: milestoneStatus as Milestone['status'],
          targetDate: milestoneTargetDate.trim() || 'TBD',
          notes: milestoneNotes.trim(),
        }
        onAddMilestone(newM)
      }
    }

    setShowMilestoneModal(false)
    setEditingMilestone(null)
  }

  const handleConfirmDelete = () => {
    if (milestoneToDelete && onDeleteMilestone) {
      onDeleteMilestone(milestoneToDelete)
    }
    setMilestoneToDelete(null)
  }

  const plot = project.plotDetails || {}
  const areaDisplay = formatPlotAreaDisplay(plot.area, plot.unit)

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Executive Summary Card */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 lg:p-7 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 sm:gap-5">
          <div className="max-w-2xl space-y-2 min-w-0">
            <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
              Project Statement & Scope
            </span>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#24211F] tracking-tight break-words">
              {project.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#716A64] leading-relaxed">
              {project.description || 'No project description entered yet.'}
            </p>

            <div className="flex items-start sm:items-center gap-2 text-xs sm:text-sm text-[#24211F] font-semibold pt-1">
              <MapPin className="w-4 h-4 text-[#C65D36] shrink-0 mt-0.5 sm:mt-0" />
              <span className="break-words">
                {formatAddress(project.address) || project.location || 'Location specified on record'}
              </span>
            </div>
          </div>

          <div className="flex flex-col min-[380px]:flex-row md:flex-col items-start min-[380px]:items-center md:items-end justify-between gap-3 p-3.5 sm:p-4 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] shrink-0 w-full md:w-auto">
            <div className="text-left md:text-right">
              <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Homeowner / Client</span>
              <span className="text-sm font-bold text-[#24211F]">{project.clientName || 'Not specified'}</span>
            </div>
            <div className="text-left min-[380px]:text-right">
              <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Target Handover</span>
              <span className="text-sm font-bold text-[#24211F] font-mono">{project.targetCompletionDate || 'Not scheduled'}</span>
            </div>
          </div>
        </div>

        {/* Highlight Spec Metrics */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-3.5 pt-5 sm:pt-6 mt-5 sm:mt-6 border-t border-[#E5DDD5]">
          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Plot Area</span>
            <span className="text-sm sm:text-base font-extrabold text-[#24211F] mt-1 block truncate">
              {areaDisplay}
            </span>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">House Type</span>
            <span className="text-sm font-bold text-[#24211F] mt-1 block truncate">
              {project.houseType || 'Not specified'}
            </span>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Architecture</span>
            <span className="text-sm font-bold text-[#C65D36] mt-1 block truncate">
              {project.architecturalStyle || 'Not specified'}
            </span>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Building Floors</span>
            <span className="text-sm sm:text-base font-extrabold text-[#24211F] mt-1 block">
              {floorsCount} Level{floorsCount !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Target Budget</span>
            <span className="text-sm sm:text-base font-extrabold text-[#24211F] mt-1 block truncate">
              {hasTargetBudget ? formatCurrencyAmount(targetBudget, currency) : 'Not set'}
            </span>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold block">Actual Paid</span>
            <span className="text-sm sm:text-base font-extrabold text-[#C65D36] mt-1 block truncate">
              {formatCurrencyAmount(actualSpent, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Progress & Milestone Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-7">
        {/* Milestones Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 lg:p-7 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E5DDD5] gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#24211F]">Construction Phasing & Milestones</h3>
              <p className="text-xs text-[#716A64] mt-0.5">
                {completedMilestones} of {milestones.length} milestones completed
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openAddMilestone}
                className="px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </button>
              <span className="text-xs font-bold text-[#C65D36] bg-[#F6E7DF] px-3 py-1 rounded-full border border-[#F6E7DF]">
                Phase Tracker
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {milestones.length === 0 ? (
              <div className="p-6 sm:p-8 text-center border border-dashed border-[#E5DDD5] rounded-xl text-xs sm:text-sm text-[#716A64]">
                No construction milestones added yet. Click &quot;Add Milestone&quot; to schedule project phases.
              </div>
            ) : (
              milestones.map((milestone) => {
                const isCompleted = milestone.status === 'Completed'
                const isInProgress = milestone.status === 'In Progress'

                return (
                  <div
                    key={milestone.id}
                    className={`p-3.5 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 group ${
                      isCompleted
                        ? 'bg-[#F6F3EE]/50 border-[#E5DDD5] text-[#716A64]'
                        : isInProgress
                        ? 'bg-white border-[#C65D36] ring-2 ring-[#C65D36]/20 shadow-xs'
                        : 'bg-white border-[#E5DDD5] hover:border-[#C65D36]'
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleMilestone(milestone.id)}
                        title={`Click to mark as ${isCompleted ? 'In Progress' : isInProgress ? 'Upcoming' : 'Completed'}`}
                        className="mt-0.5 text-[#C65D36] hover:scale-110 transition-transform cursor-pointer shrink-0 p-1 -m-1"
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5 text-[#C65D36]" />
                        ) : isInProgress ? (
                          <div className="w-5 h-5 rounded-full border-2 border-[#C65D36] border-t-transparent animate-spin" />
                        ) : (
                          <Circle className="w-5 h-5 text-neutral-300 hover:text-[#C65D36]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-sm font-bold break-words ${isCompleted ? 'text-[#716A64] line-through' : 'text-[#24211F]'}`}>
                            {milestone.title}
                          </span>
                          <span className="text-[10px] sm:text-[11px] px-2 py-0.5 rounded-md bg-[#F6F3EE] text-[#C65D36] font-bold uppercase tracking-wide border border-[#E5DDD5]">
                            {milestone.phase}
                          </span>
                        </div>
                        {milestone.notes && (
                          <p className="text-xs text-[#716A64] mt-1 leading-normal break-words">{milestone.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-8 sm:pl-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5DDD5]/60">
                      <div className="text-left sm:text-right">
                        <span className="text-xs font-mono font-semibold text-[#716A64] block">
                          {milestone.targetDate || 'TBD'}
                        </span>
                        <span
                          className={`text-xs font-bold block mt-0.5 ${
                            isCompleted
                              ? 'text-[#24211F]'
                              : isInProgress
                              ? 'text-[#C65D36]'
                              : 'text-neutral-400'
                          }`}
                        >
                          {milestone.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 opacity-100 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => openEditMilestone(milestone)}
                          className="p-2 sm:p-1.5 text-neutral-400 hover:text-[#C65D36] rounded-lg hover:bg-[#F6E7DF] transition-colors cursor-pointer"
                          title="Edit milestone"
                        >
                          <Edit3 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMilestoneToDelete(milestone.id)}
                          className="p-2 sm:p-1.5 text-neutral-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete milestone"
                        >
                          <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Workspace Quick Links */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#C65D36]">
                Capital Disbursement
              </h4>
              <InfoButton guidance={PLANNING_GUIDANCE.targetBudget} />
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#716A64] font-medium">Paid to Date</span>
                <span className="font-extrabold text-[#24211F] font-mono text-sm">
                  {hasTargetBudget ? `${spentPercent}%` : 'No target set'}
                </span>
              </div>
              <div className="w-full bg-[#F6F3EE] border border-[#E5DDD5] h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#C65D36] h-full rounded-full transition-all duration-300"
                  style={{ width: `${hasTargetBudget ? spentPercent : 0}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-[#716A64] pt-1 font-mono">
                <span>{formatCurrencyAmount(actualSpent, currency)}</span>
                <span>{hasTargetBudget ? formatCurrencyAmount(targetBudget, currency) : 'Target unset'}</span>
              </div>
            </div>

            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full mt-4 py-2.5 text-xs font-semibold text-neutral-400 bg-neutral-100 rounded-xl border border-neutral-200 flex items-center justify-center gap-1.5 cursor-not-allowed select-none"
            >
              <span>Manage Dedicated Budget — Coming Soon</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 shadow-xs space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#C65D36]">
              Workspace Navigation
            </h4>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigateTab('plot')}
                className="w-full p-3 rounded-xl text-left hover:bg-[#F6F3EE] border border-transparent hover:border-[#E5DDD5] transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <span className="font-bold text-[#24211F] text-sm block">Plot & Boundary Details</span>
                  <span className="text-[#716A64] text-xs">
                    {plot.facing ? `${plot.facing} facing` : 'Facing unspecified'} • {plot.terrain || 'Terrain unspecified'}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#716A64] group-hover:text-[#C65D36] transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('design')}
                className="w-full p-3 rounded-xl text-left hover:bg-[#F6F3EE] border border-transparent hover:border-[#E5DDD5] transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <span className="font-bold text-[#24211F] text-sm block">House Typology & Rooms</span>
                  <span className="text-[#716A64] text-xs">
                    {floorsCount} Level{floorsCount !== 1 ? 's' : ''} • {totalRoomsCount} Space{totalRoomsCount !== 1 ? 's' : ''}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#716A64] group-hover:text-[#C65D36] transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('team')}
                className="w-full p-3 rounded-xl text-left hover:bg-[#F6F3EE] border border-transparent hover:border-[#E5DDD5] transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <span className="font-bold text-[#24211F] text-sm block">Consultants & Team</span>
                  <span className="text-[#716A64] text-xs">{(project.team || []).length} Stakeholders</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#716A64] group-hover:text-[#C65D36] transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Milestone Modal with internal scrollbar and guidance */}
      {showMilestoneModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 overscroll-contain"
          onClick={handleCloseMilestoneModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-md w-full shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-4 sm:p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0">
              <h4 className="text-base sm:text-lg font-bold text-[#24211F]">
                {editingMilestone ? 'Edit Construction Milestone' : 'Add Construction Milestone'}
              </h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                {editingMilestone ? 'Update phase milestone details and timeline schedule.' : 'Schedule a critical deliverable or inspection target.'}
              </p>
            </div>

            <form onSubmit={handleMilestoneSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs overscroll-contain">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Milestone Title <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.milestoneTitle} />
                </div>
                <input
                  type="text"
                  required
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="e.g. Roof Slab Casting & Curing"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Construction Phase <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.milestonePhase} />
                </div>
                <select
                  value={milestonePhase}
                  onChange={(e) => {
                    setMilestonePhase(e.target.value)
                    setPhaseError(null)
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                >
                  <option value="">Select construction phase</option>
                  {DEFAULT_PHASES.map((ph) => (
                    <option key={ph} value={ph}>{ph}</option>
                  ))}
                </select>
                {phaseError && <p className="text-xs text-red-600 mt-1">{phaseError}</p>}
              </div>

              {milestonePhase === 'Custom Phase' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#24211F]">
                      Custom Phase Name <span className="text-red-500">*</span>
                    </label>
                    <InfoButton guidance={PLANNING_GUIDANCE.milestoneCustomPhase} />
                  </div>
                  <input
                    type="text"
                    required
                    value={customPhaseText}
                    onChange={(e) => setCustomPhaseText(e.target.value)}
                    placeholder="Enter custom phase name"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#24211F]">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <InfoButton guidance={PLANNING_GUIDANCE.milestoneStatus} />
                  </div>
                  <select
                    value={milestoneStatus}
                    onChange={(e) => {
                      setMilestoneStatus(e.target.value as Milestone['status'])
                      setStatusError(null)
                    }}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                  >
                    <option value="">Select status</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                  {statusError && <p className="text-xs text-red-600 mt-1">{statusError}</p>}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#24211F]">Target Date</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.milestoneTargetDate} />
                  </div>
                  <input
                    type="text"
                    value={milestoneTargetDate}
                    onChange={(e) => setMilestoneTargetDate(e.target.value)}
                    placeholder="e.g. Q3 2026 or 15 Nov"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] font-mono focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">Deliverables & Notes</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.milestoneNotes} />
                </div>
                <textarea
                  rows={2}
                  value={milestoneNotes}
                  onChange={(e) => setMilestoneNotes(e.target.value)}
                  placeholder="Optional site notes, inspection criteria or prerequisites"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseMilestoneModal}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {editingMilestone ? 'Save Changes' : 'Add Milestone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Warning Modal */}
      <ConfirmModal
        isOpen={showDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified milestone details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowDiscardConfirm(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={milestoneToDelete !== null}
        title="Delete Milestone?"
        message="Are you sure you want to remove this construction milestone? This action cannot be undone."
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setMilestoneToDelete(null)}
      />
    </div>
  )
}
