import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import {
  ArrowLeft,
  MapPin,
  Edit3,
  Check,
  ChevronDown,
} from 'lucide-react'
import type {
  Project,
  ProjectStatus,
  Milestone,
  TeamMember,
  PlotDetails,
  HouseType,
  ArchitecturalStyle,
  FloorConfig,
  ProjectAddress,
} from '../../types/project'
import {
  formatAddress,
  getAllCountries,
  getStatesForCountry,
  getCitiesForState,
  getCountryName,
  getStateName,
  getPostalLabel,
} from '../../data/addressHelper'
import { OverviewTab } from './OverviewTab'
import { PlotDetailsTab } from './PlotDetailsTab'
import { HouseDesignTab } from './HouseDesignTab'
import { TeamTab } from './TeamTab'
import { MilestonesTab } from './MilestonesTab'
import { QuotationComparisonView } from '../quotations/QuotationComparisonView'
import { SearchableSelect } from '../common/SearchableSelect'
import { ConfirmModal } from '../common/ConfirmModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'

interface ProjectWorkspaceProps {
  project: Project
  onBackToDashboard: () => void
  onUpdateProject: (updated: Project) => void
  onEditProjectSetup?: () => void
}

type WorkspaceTab = 'overview' | 'plot' | 'design' | 'milestones' | 'quotations' | 'team'

export const ProjectWorkspace: FC<ProjectWorkspaceProps> = ({
  project,
  onBackToDashboard,
  onUpdateProject,
  onEditProjectSetup,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview')
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showEditOverviewModal, setShowEditOverviewModal] = useState(false)
  const [showOverviewDiscardConfirm, setShowOverviewDiscardConfirm] = useState(false)
  useModalScrollLock(showEditOverviewModal)

  // Edit Overview form state
  const [editName, setEditName] = useState(project.name)
  const [editClientName, setEditClientName] = useState(project.clientName || '')
  const [editDescription, setEditDescription] = useState(project.description)
  const [editTargetCompletionDate, setEditTargetCompletionDate] = useState(project.targetCompletionDate || '')
  const [editCountryCode, setEditCountryCode] = useState(project.address?.countryCode || '')
  const [editStateCode, setEditStateCode] = useState(project.address?.stateCode || '')
  const [editCity, setEditCity] = useState(project.address?.city || '')
  const [editLocality, setEditLocality] = useState(project.address?.locality || '')
  const [editStreetAddress, setEditStreetAddress] = useState(project.address?.streetAddress || '')
  const [editPostalCode, setEditPostalCode] = useState(project.address?.postalCode || '')

  const openEditOverview = () => {
    setEditName(project.name)
    setEditClientName(project.clientName || '')
    setEditDescription(project.description || '')
    setEditTargetCompletionDate(project.targetCompletionDate || '')
    setEditCountryCode(project.address?.countryCode || '')
    setEditStateCode(project.address?.stateCode || '')
    setEditCity(project.address?.city || '')
    setEditLocality(project.address?.locality || '')
    setEditStreetAddress(project.address?.streetAddress || '')
    setEditPostalCode(project.address?.postalCode || '')
    setShowEditOverviewModal(true)
  }

  const isOverviewDirty = () => {
    return (
      editName.trim() !== project.name ||
      editClientName.trim() !== (project.clientName || '') ||
      editDescription.trim() !== (project.description || '') ||
      editTargetCompletionDate.trim() !== (project.targetCompletionDate || '') ||
      editCountryCode !== (project.address?.countryCode || '') ||
      editStateCode !== (project.address?.stateCode || '') ||
      editCity !== (project.address?.city || '') ||
      editLocality.trim() !== (project.address?.locality || '') ||
      editStreetAddress.trim() !== (project.address?.streetAddress || '') ||
      editPostalCode.trim() !== (project.address?.postalCode || '')
    )
  }

  const handleCloseEditOverview = () => {
    if (isOverviewDirty()) {
      setShowOverviewDiscardConfirm(true)
    } else {
      setShowEditOverviewModal(false)
    }
  }

  const handleConfirmDiscardOverview = () => {
    setShowOverviewDiscardConfirm(false)
    setShowEditOverviewModal(false)
  }

  const handleSaveOverview = (e: FormEvent) => {
    e.preventDefault()
    if (!editName.trim()) return

    const resolvedCountryName = getCountryName(editCountryCode)
    const resolvedStateName = getStateName(editCountryCode, editStateCode)

    const updatedAddress: ProjectAddress = {
      countryCode: editCountryCode,
      countryName: resolvedCountryName,
      stateCode: editStateCode,
      stateName: resolvedStateName,
      city: editCity,
      locality: editLocality.trim() || undefined,
      streetAddress: editStreetAddress.trim() || undefined,
      postalCode: editPostalCode.trim() || '',
      postalLabel: getPostalLabel(editCountryCode),
    }

    const updatedLocation = formatAddress(updatedAddress)

    onUpdateProject({
      ...project,
      name: editName.trim(),
      clientName: editClientName.trim(),
      description: editDescription.trim(),
      targetCompletionDate: editTargetCompletionDate.trim() || undefined,
      address: updatedAddress,
      location: updatedLocation,
      updatedAt: new Date().toISOString().split('T')[0],
    })

    setShowEditOverviewModal(false)
  }

  const handleStatusChange = (newStatus: ProjectStatus) => {
    onUpdateProject({
      ...project,
      status: newStatus,
      updatedAt: new Date().toISOString().split('T')[0],
    })
    setShowStatusMenu(false)
  }

  // Milestone Handlers
  const handleToggleMilestone = (milestoneId: string) => {
    const updated = (project.milestones || []).map((m) => {
      if (m.id === milestoneId) {
        return {
          ...m,
          status: (m.status === 'Completed' ? 'Pending' : 'Completed') as Milestone['status'],
        }
      }
      return m
    })
    onUpdateProject({
      ...project,
      milestones: updated,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleAddMilestone = (milestone: Milestone) => {
    onUpdateProject({
      ...project,
      milestones: [...(project.milestones || []), milestone],
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleUpdateMilestone = (milestone: Milestone) => {
    onUpdateProject({
      ...project,
      milestones: (project.milestones || []).map((m) => (m.id === milestone.id ? milestone : m)),
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleDeleteMilestone = (milestoneId: string) => {
    onUpdateProject({
      ...project,
      milestones: (project.milestones || []).filter((m) => m.id !== milestoneId),
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // Plot details
  const handleUpdatePlotDetails = (details: PlotDetails) => {
    onUpdateProject({
      ...project,
      plotDetails: details,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // House design
  const handleUpdateHouseDesign = (data: {
    houseType?: HouseType
    architecturalStyle?: ArchitecturalStyle
    floorsConfig?: FloorConfig[]
    description?: string
  }) => {
    onUpdateProject({
      ...project,
      houseType: data.houseType || project.houseType,
      architecturalStyle: data.architecturalStyle || project.architecturalStyle,
      floorsConfig: data.floorsConfig || project.floorsConfig,
      description: data.description !== undefined ? data.description : project.description,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // Team
  const handleAddTeamMember = (member: TeamMember) => {
    onUpdateProject({
      ...project,
      team: [...(project.team || []), member],
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleUpdateTeamMember = (member: TeamMember) => {
    onUpdateProject({
      ...project,
      team: (project.team || []).map((t) => (t.id === member.id ? member : t)),
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleDeleteTeamMember = (memberId: string) => {
    onUpdateProject({
      ...project,
      team: (project.team || []).filter((t) => t.id !== memberId),
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const getStatusBadge = (status: ProjectStatus) => {
    switch (status) {
      case 'In Planning':
        return 'bg-neutral-100 text-neutral-800 border-neutral-200'
      case 'Permitting':
        return 'bg-neutral-200 text-neutral-900 border-neutral-300'
      case 'Under Construction':
        return 'bg-neutral-900 text-white border-neutral-900'
      case 'Completed':
        return 'bg-white text-neutral-900 border-neutral-300'
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-200'
    }
  }

  const tabs: { id: WorkspaceTab; label: string; isLocked?: boolean }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'plot', label: 'Plot & Site' },
    { id: 'design', label: 'House Design' },
    { id: 'milestones', label: 'Milestones & Timeline', isLocked: true },
    { id: 'quotations', label: 'Quotations & Bids' },
    { id: 'team', label: 'Team & Labour' },
  ]

  const formattedAddress = formatAddress(project.address) || project.location || 'Location on record'

  // Country, State, City options for edit modal
  const allCountries = getAllCountries().map((c) => ({
    value: c.code,
    label: `${c.flag ? c.flag + ' ' : ''}${c.name}`,
  }))

  const availableStates = editCountryCode
    ? getStatesForCountry(editCountryCode).map((s) => ({
        value: s.code,
        label: s.name,
      }))
    : []

  const availableCities = editCountryCode && editStateCode
    ? getCitiesForState(editCountryCode, editStateCode).map((c) => ({
        value: c.name,
        label: c.name,
      }))
    : []

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* 1. Top Breadcrumb & Return Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-neutral-200">
        <div className="flex items-center gap-2 text-xs text-neutral-500 min-w-0">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="hover:text-neutral-900 transition-colors flex items-center gap-1.5 font-medium cursor-pointer shrink-0 py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Projects Portfolio</span>
          </button>
          <span className="shrink-0">/</span>
          <span className="font-semibold text-neutral-900 truncate min-w-0 sm:max-w-sm">{project.name}</span>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
          {onEditProjectSetup && (
            <button
              type="button"
              onClick={onEditProjectSetup}
              className="px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-neutral-800 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Edit3 className="w-3 h-3 text-neutral-500 shrink-0" />
              <span className="truncate">Setup Wizard</span>
            </button>
          )}
          <button
            type="button"
            onClick={openEditOverview}
            className={`px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-neutral-800 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer ${
              onEditProjectSetup ? '' : 'col-span-2'
            }`}
          >
            <Edit3 className="w-3 h-3 text-neutral-500 shrink-0" />
            <span className="truncate">Edit Overview</span>
          </button>
        </div>
      </div>

      {/* 2. Focused Workspace Header */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-neutral-900 break-words min-w-0">
                {project.name}
              </h1>

              {/* Status Switcher Dropdown */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowStatusMenu(!showStatusMenu)}
                  className={`text-xs px-3 py-1.5 sm:py-1 rounded-full font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${getStatusBadge(
                    project.status
                  )}`}
                >
                  <span>{project.status}</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>

                {showStatusMenu && (
                  <div className="absolute left-0 sm:left-0 mt-1.5 w-44 bg-white rounded-xl border border-neutral-200 shadow-lg py-1 z-30 text-xs">
                    {(['In Planning', 'Permitting', 'Under Construction', 'Completed'] as ProjectStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(st)}
                          className={`w-full text-left px-3.5 py-2.5 sm:py-2 hover:bg-neutral-50 flex items-center justify-between transition-colors cursor-pointer ${
                            project.status === st ? 'font-semibold text-neutral-900 bg-neutral-100' : 'text-neutral-700'
                          }`}
                        >
                          <span>{st}</span>
                          {project.status === st && <Check className="w-3.5 h-3.5 text-neutral-900" />}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-x-2.5 gap-y-1 text-xs text-neutral-500 pt-0.5 flex-wrap">
              <div className="flex items-center gap-1 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span className="font-medium text-neutral-800 break-words">{formattedAddress}</span>
              </div>
              <span className="text-neutral-300 hidden sm:inline">•</span>
              <div>
                <span>Typology: </span>
                <span className="font-medium text-neutral-800">{project.houseType || 'Unspecified'}</span>
              </div>
              <span className="text-neutral-300 hidden sm:inline">•</span>
              <div>
                <span>Style: </span>
                <span className="font-medium text-neutral-800">{project.architecturalStyle || 'Modern'}</span>
              </div>
            </div>
          </div>

          {/* Key Metric Tags */}
          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full md:w-auto shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-left sm:text-right min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400 block font-semibold">Plot Area</span>
              <span className="text-sm font-bold text-neutral-900 font-mono truncate block">
                {typeof project.plotDetails?.area === 'number' && project.plotDetails.area > 0
                  ? `${project.plotDetails.area.toLocaleString()} ${project.plotDetails.unit || 'sq. ft.'}`
                  : typeof project.plotDetails?.areaSqFt === 'number' && project.plotDetails.areaSqFt > 0
                  ? `${project.plotDetails.areaSqFt.toLocaleString()} sq. ft.`
                  : '—'}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-left sm:text-right min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400 block font-semibold">Levels</span>
              <span className="text-sm font-bold text-neutral-900">
                {(project.floorsConfig || []).length} Floors
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Tab Bar (Contained Horizontal Scroll on Narrow Screens) */}
        <div className="flex items-center gap-1.5 sm:gap-1 mt-5 sm:mt-6 pt-4 border-t border-neutral-100 overflow-x-auto max-w-full pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={tab.isLocked}
              aria-disabled={tab.isLocked}
              onClick={(e) => {
                if (!tab.isLocked) {
                  setActiveTab(tab.id)
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
                }
              }}
              className={`px-3.5 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg transition-colors shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab.isLocked
                  ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  : activeTab === tab.id
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs cursor-pointer'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer'
              }`}
            >
              <span>{tab.label}</span>
              {tab.isLocked && (
                <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-500">
                  Coming Soon
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Tab Panels */}
      <div>
        {activeTab === 'overview' && (
          <OverviewTab
            project={project}
            onNavigateTab={(tab) => {
              if (tab !== 'budget') {
                setActiveTab(tab as WorkspaceTab)
              }
            }}
            onToggleMilestone={handleToggleMilestone}
            onAddMilestone={handleAddMilestone}
            onUpdateMilestone={handleUpdateMilestone}
            onDeleteMilestone={handleDeleteMilestone}
          />
        )}

        {activeTab === 'plot' && (
          <PlotDetailsTab
            project={project}
            onUpdatePlotDetails={handleUpdatePlotDetails}
          />
        )}

        {activeTab === 'design' && (
          <HouseDesignTab
            project={project}
            onUpdateHouseDesign={handleUpdateHouseDesign}
          />
        )}

        {activeTab === 'milestones' && (
          <MilestonesTab
            project={project}
            onUpdateProject={onUpdateProject}
          />
        )}

        {activeTab === 'quotations' && (
          <QuotationComparisonView
            project={project}
            onUpdateProject={onUpdateProject}
          />
        )}

        {activeTab === 'team' && (
          <TeamTab
            project={project}
            onAddTeamMember={handleAddTeamMember}
            onUpdateTeamMember={handleUpdateTeamMember}
            onDeleteTeamMember={handleDeleteTeamMember}
          />
        )}
      </div>

      {/* Edit Project Overview Modal */}
      {showEditOverviewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6"
          onClick={handleCloseEditOverview}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-xl w-full shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[85vh] overflow-hidden animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-4 sm:p-5 border-b border-neutral-200 bg-neutral-50 shrink-0">
              <h4 className="text-base font-bold text-neutral-900">Edit Overview &amp; Location</h4>
              <p className="text-xs text-neutral-500 mt-0.5">
                Update core project identity, client details, and physical address parameters.
              </p>
            </div>

            <form onSubmit={handleSaveOverview} className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain flex-1 text-xs">
              <div>
                <label className="block font-semibold text-neutral-800 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 bg-white border border-neutral-200 rounded-lg text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">
                    Client / Homeowner Name
                  </label>
                  <input
                    type="text"
                    value={editClientName}
                    onChange={(e) => setEditClientName(e.target.value)}
                    placeholder="e.g. Anand Sharma"
                    className="w-full px-3 py-2.5 sm:py-2 bg-white border border-neutral-200 rounded-lg text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={editTargetCompletionDate}
                    onChange={(e) => setEditTargetCompletionDate(e.target.value)}
                    className="w-full px-3 py-2.5 sm:py-2 bg-white border border-neutral-200 rounded-lg text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 mb-1">
                  Project Description
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Summary of architectural vision, requirements, or family lifestyle needs..."
                  className="w-full px-3 py-2.5 sm:py-2 bg-white border border-neutral-200 rounded-lg text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>

              {/* Address Fields */}
              <div className="pt-2 border-t border-neutral-100 space-y-3">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                  Geographic Location
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-800 mb-1">Country</label>
                    <SearchableSelect
                      options={allCountries}
                      value={editCountryCode}
                      onChange={(code) => {
                        setEditCountryCode(code)
                        setEditStateCode('')
                        setEditCity('')
                      }}
                      placeholder="Select Country"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-800 mb-1">State / Province</label>
                    <SearchableSelect
                      options={availableStates}
                      value={editStateCode}
                      onChange={(code) => {
                        setEditStateCode(code)
                        setEditCity('')
                      }}
                      placeholder="Select State"
                      disabled={!editCountryCode}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-800 mb-1">City</label>
                    <SearchableSelect
                      options={availableCities}
                      value={editCity}
                      onChange={(city) => setEditCity(city)}
                      placeholder="Select City"
                      disabled={!editStateCode}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-800 mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={editPostalCode}
                      onChange={(e) => setEditPostalCode(e.target.value)}
                      placeholder="e.g. 411045"
                      className="w-full px-3 py-2.5 sm:py-2 bg-white border border-neutral-200 rounded-lg text-neutral-900 text-xs font-mono focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={handleCloseEditOverview}
                  className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-lg shadow-xs cursor-pointer"
                >
                  Save Overview
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Confirmation Modal */}
      <ConfirmModal
        isOpen={showOverviewDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have unsaved edits in this overview form. Discarding will revert to current record."
        confirmText="Discard Changes"
        variant="warning"
        onConfirm={handleConfirmDiscardOverview}
        onCancel={() => setShowOverviewDiscardConfirm(false)}
      />
    </div>
  )
}
