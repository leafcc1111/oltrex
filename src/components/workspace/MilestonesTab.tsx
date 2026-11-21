import { useState, useMemo } from 'react'
import type { FC, FormEvent } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  Edit2,
  X,
  Flag,
  Percent,
} from 'lucide-react'
import type { Project, Milestone } from '../../types/project'
import { ConfirmModal } from '../common/ConfirmModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface MilestonesTabProps {
  project: Project
  onUpdateProject: (updated: Project) => void
  isContractorView?: boolean
}

export const MilestonesTab: FC<MilestonesTabProps> = ({
  project,
  onUpdateProject,
  isContractorView = false,
}) => {
  const milestones = useMemo(() => project.milestones || [], [project.milestones])

  const [showAddModal, setShowAddModal] = useState(false)
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null)
  const [milestoneToDelete, setMilestoneToDelete] = useState<string | null>(null)

  useModalScrollLock(showAddModal || editingMilestone !== null)

  // Form State
  const [title, setTitle] = useState('')
  const [phase, setPhase] = useState('Substructure')
  const [status, setStatus] = useState<Milestone['status']>('Upcoming')
  const [targetDate, setTargetDate] = useState('')
  const [actualCompletionDate, setActualCompletionDate] = useState('')
  const [progressPercent, setProgressPercent] = useState<number>(0)
  const [notes, setNotes] = useState('')

  // Compute Overall Progress derived purely from saved milestone records
  const progressMetrics = useMemo(() => {
    if (milestones.length === 0) {
      return { total: 0, completed: 0, inProgress: 0, upcoming: 0, percent: 0 }
    }
    const completed = milestones.filter((m) => m.status === 'Completed').length
    const inProgress = milestones.filter((m) => m.status === 'In Progress').length
    const upcoming = milestones.filter((m) => m.status === 'Upcoming').length

    let weightedSum = 0
    for (const m of milestones) {
      if (m.status === 'Completed') {
        weightedSum += 100
      } else if (m.status === 'In Progress') {
        weightedSum += m.progressPercent !== undefined ? m.progressPercent : 50
      }
    }
    const percent = Math.round(weightedSum / milestones.length)

    return { total: milestones.length, completed, inProgress, upcoming, percent }
  }, [milestones])

  const openAddModal = () => {
    setTitle('')
    setPhase('Substructure & Foundation')
    setStatus('Upcoming')
    setTargetDate('')
    setActualCompletionDate('')
    setProgressPercent(0)
    setNotes('')
    setShowAddModal(true)
  }

  const openEditModal = (m: Milestone) => {
    setEditingMilestone(m)
    setTitle(m.title)
    setPhase(m.phase)
    setStatus(m.status)
    setTargetDate(m.targetDate || '')
    setActualCompletionDate(m.actualCompletionDate || '')
    setProgressPercent(m.progressPercent || (m.status === 'Completed' ? 100 : 0))
    setNotes(m.notes || '')
  }

  const handleSaveMilestone = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const now = new Date().toISOString()
    const autoProgress = status === 'Completed' ? 100 : status === 'Upcoming' ? 0 : progressPercent

    if (editingMilestone) {
      const updatedList = milestones.map((m) =>
        m.id === editingMilestone.id
          ? {
              ...m,
              title: title.trim(),
              phase,
              status,
              targetDate,
              actualCompletionDate: status === 'Completed' ? actualCompletionDate || now.split('T')[0] : undefined,
              progressPercent: autoProgress,
              notes: notes.trim() || undefined,
            }
          : m
      )
      onUpdateProject({ ...project, milestones: updatedList })
      setEditingMilestone(null)
    } else {
      const newMilestone: Milestone = {
        id: `ms-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: title.trim(),
        phase,
        status,
        targetDate,
        actualCompletionDate: status === 'Completed' ? actualCompletionDate || now.split('T')[0] : undefined,
        progressPercent: autoProgress,
        notes: notes.trim() || undefined,
      }
      onUpdateProject({ ...project, milestones: [...milestones, newMilestone] })
      setShowAddModal(false)
    }
  }

  const handleDelete = () => {
    if (!milestoneToDelete) return
    const updated = milestones.filter((m) => m.id !== milestoneToDelete)
    onUpdateProject({ ...project, milestones: updated })
    setMilestoneToDelete(null)
  }

  const standardPhases = [
    'Design & Approvals',
    'Substructure & Foundation',
    'Superstructure Framing',
    'Masonry & Plastering',
    'Plumbing & MEP',
    'Finishes & Flooring',
    'Handover & Snagging',
  ]

  return (
    <div className="space-y-6">
      {/* Top Banner / Progress Summary */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                Timeline & Schedule
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                {progressMetrics.completed} of {progressMetrics.total} Complete
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900">
              Project Milestones
            </h2>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl leading-relaxed">
              Define phases, record verification dates, and track field execution against the architectural plan.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Milestone</span>
          </button>
        </div>

        {/* Progress Bar & Stat Badges */}
        <div className="pt-6 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-700 flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-neutral-500" />
              Overall Progress
            </span>
            <span className="font-mono font-bold text-neutral-900 text-sm">
              {progressMetrics.percent}%
            </span>
          </div>

          {/* Minimalist Progress Track */}
          <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-neutral-900 rounded-full transition-all duration-300"
              style={{ width: `${progressMetrics.percent}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block">Completed</span>
              <span className="text-base font-mono font-bold text-neutral-900">{progressMetrics.completed}</span>
            </div>
            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block">In Progress</span>
              <span className="text-base font-mono font-bold text-neutral-900">{progressMetrics.inProgress}</span>
            </div>
            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block">Upcoming</span>
              <span className="text-base font-mono font-bold text-neutral-500">{progressMetrics.upcoming}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Milestones List */}
      <div className="space-y-3">
        {milestones.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
            <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 text-neutral-700 flex items-center justify-center mx-auto mb-3">
              <Flag className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Milestones Recorded</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-4 leading-relaxed">
              Track checkpoints to monitor physical construction progress against your planned schedule.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Milestone</span>
            </button>
          </div>
        ) : (
          milestones.map((m, idx) => {
            const isCompleted = m.status === 'Completed'
            const isInProgress = m.status === 'In Progress'

            return (
              <div
                key={m.id}
                className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-5 hover:border-neutral-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border text-xs font-bold ${
                      isCompleted
                        ? 'bg-neutral-900 border-neutral-900 text-white'
                        : isInProgress
                        ? 'bg-neutral-100 border-neutral-300 text-neutral-900'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-400'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    ) : isInProgress ? (
                      <Clock className="w-4 h-4 text-neutral-900" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-600">
                        {m.phase}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                          isCompleted
                            ? 'bg-neutral-900 text-white'
                            : isInProgress
                            ? 'bg-neutral-100 text-neutral-800 border border-neutral-200'
                            : 'bg-neutral-50 text-neutral-500 border border-neutral-200'
                        }`}
                      >
                        {m.status}
                      </span>
                      {isInProgress && m.progressPercent !== undefined && (
                        <span className="text-[10px] font-mono font-semibold text-neutral-700">
                          {m.progressPercent}%
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold text-neutral-900 truncate">{m.title}</h4>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500 mt-1">
                      {m.targetDate && (
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3 h-3 text-neutral-400" />
                          Target: {m.targetDate}
                        </span>
                      )}
                      {m.actualCompletionDate && (
                        <span className="flex items-center gap-1 font-mono text-neutral-900 font-medium">
                          <CheckCircle2 className="w-3 h-3 text-neutral-700" />
                          Handover: {m.actualCompletionDate}
                        </span>
                      )}
                    </div>

                    {m.notes && (
                      <p className="text-xs text-neutral-600 mt-2 bg-neutral-50 p-2 rounded-lg border border-neutral-200/60 leading-relaxed">
                        {m.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(m)}
                    className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                    aria-label="Edit milestone"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {!isContractorView && (
                    <button
                      type="button"
                      onClick={() => setMilestoneToDelete(m.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      aria-label="Delete milestone"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add / Edit Milestone Modal */}
      {(showAddModal || editingMilestone !== null) && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => {
            setShowAddModal(false)
            setEditingMilestone(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full shadow-2xl overflow-hidden my-8"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-neutral-200">
              <h3 className="text-base font-bold text-neutral-900">
                {editingMilestone ? 'Edit Milestone' : 'Add Milestone'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false)
                  setEditingMilestone(null)
                }}
                className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Milestone Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Plinth Beam Concrete Pour & Inspection"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Construction Phase
                  </label>
                  <select
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    {standardPhases.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Execution Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Milestone['status'])}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                {status === 'Completed' ? (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                      Actual Handover Date
                    </label>
                    <input
                      type="date"
                      value={actualCompletionDate}
                      onChange={(e) => setActualCompletionDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                ) : status === 'In Progress' ? (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                      Progress ({progressPercent}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={95}
                      step={5}
                      value={progressPercent}
                      onChange={(e) => setProgressPercent(Number(e.target.value))}
                      className="w-full h-1.5 bg-neutral-200 rounded-lg cursor-pointer accent-neutral-900 mt-2"
                    />
                  </div>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Inspection Notes & Sign-offs
                </label>
                <textarea
                  rows={3}
                  placeholder="Structural inspection notes, batch certification, or site sign-off details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false)
                    setEditingMilestone(null)
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                >
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={milestoneToDelete !== null}
        title="Delete Milestone"
        message="Are you sure you want to delete this construction milestone? Progress calculations will adjust accordingly."
        confirmText="Delete Milestone"
        isDestructive
        onConfirm={handleDelete}
        onCancel={() => setMilestoneToDelete(null)}
      />
    </div>
  )
}
