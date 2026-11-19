import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import {
  ArrowLeft,
  MapPin,
  Edit3,
  Check,
  ChevronDown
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
  ProjectAddress
} from '../../types/project'
import {
  formatAddress,
  getAllCountries,
  getStatesForCountry,
  getCitiesForState,
  getCountryName,
  getStateName,
  getPostalLabel
} from '../../data/addressHelper'
import { OverviewTab } from './OverviewTab'
import { BudgetTab } from './BudgetTab'
import { PlotDetailsTab } from './PlotDetailsTab'
import { HouseDesignTab } from './HouseDesignTab'
import { TeamTab } from './TeamTab'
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

type WorkspaceTab = 'overview' | 'budget' | 'plot' | 'design' | 'team'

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

  const handleStatusChange = (newStatus: ProjectStatus) => {
    const updated: Project = {
      ...project,
      status: newStatus,
      updatedAt: new Date().toISOString().split('T')[0],
    }
    onUpdateProject(updated)
    setShowStatusMenu(false)
  }

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault()

    const resolvedCountryName = editCountryCode ? getCountryName(editCountryCode) : (project.address?.countryName || '')
    const resolvedStateName = editCountryCode && editStateCode ? getStateName(editCountryCode, editStateCode) : (project.address?.stateName || '')
    const resolvedPostalLabel = editCountryCode ? getPostalLabel(editCountryCode) : (project.address?.postalLabel || 'PIN / Postal Code')

    const updatedAddress: ProjectAddress = {
      countryCode: editCountryCode,
      countryName: resolvedCountryName,
      stateCode: editStateCode,
      stateName: resolvedStateName,
      city: editCity,
      locality: editLocality.trim(),
      streetAddress: editStreetAddress.trim(),
      postalCode: editPostalCode.trim(),
      postalLabel: resolvedPostalLabel,
    }

    const updated: Project = {
      ...project,
      name: editName.trim() || project.name,
      clientName: editClientName.trim() || project.clientName,
      description: editDescription.trim() || project.description,
      targetCompletionDate: editTargetCompletionDate.trim() || project.targetCompletionDate,
      address: updatedAddress,
      location: formatAddress(updatedAddress) || project.location,
      updatedAt: new Date().toISOString().split('T')[0],
    }

    onUpdateProject(updated)
    setShowEditOverviewModal(false)
  }

  // -------------------------------------------------------------
  // Milestone Handlers
  // -------------------------------------------------------------
  const handleToggleMilestone = (milestoneId: string) => {
    const newMilestones = (project.milestones || []).map((m) => {
      if (m.id === milestoneId) {
        const nextStatus: Milestone['status'] =
          m.status === 'Completed'
            ? 'In Progress'
            : m.status === 'In Progress'
            ? 'Upcoming'
            : 'Completed'
        return { ...m, status: nextStatus }
      }
      return m
    })
    onUpdateProject({
      ...project,
      milestones: newMilestones,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleAddMilestone = (newMilestone: Milestone) => {
    onUpdateProject({
      ...project,
      milestones: [...(project.milestones || []), newMilestone],
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  const handleUpdateMilestone = (updatedMilestone: Milestone) => {
    onUpdateProject({
      ...project,
      milestones: (project.milestones || []).map((m) =>
        m.id === updatedMilestone.id ? updatedMilestone : m
      ),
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

  // -------------------------------------------------------------
  // Plot Details Handler
  // -------------------------------------------------------------
  const handleUpdatePlotDetails = (updatedPlot: PlotDetails) => {
    onUpdateProject({
      ...project,
      plotDetails: updatedPlot,
      plotAreaSqFt: updatedPlot.areaSqFt || updatedPlot.area || project.plotAreaSqFt,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // -------------------------------------------------------------
  // House Design Handler
  // -------------------------------------------------------------
  const handleUpdateHouseDesign = (data: {
    houseType?: HouseType
    architecturalStyle?: ArchitecturalStyle
    floorsConfig: FloorConfig[]
    description?: string
  }) => {
    onUpdateProject({
      ...project,
      houseType: data.houseType !== undefined ? data.houseType : project.houseType,
      architecturalStyle: data.architecturalStyle !== undefined ? data.architecturalStyle : project.architecturalStyle,
      floorsConfig: data.floorsConfig,
      description: data.description !== undefined ? data.description : project.description,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // -------------------------------------------------------------
  // Team Handlers
  // -------------------------------------------------------------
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
        return 'bg-[#F6F3EE] text-[#24211F] border-[#E5DDD5]'
      case 'Permitting':
        return 'bg-amber-50 text-amber-800 border-amber-200'
      case 'Under Construction':
        return 'bg-[#F6E7DF] text-[#C65D36] border-[#F6E7DF]'
      case 'Completed':
        return 'bg-[#24211F] text-white border-[#24211F]'
      default:
        return 'bg-[#F6F3EE] text-[#24211F] border-[#E5DDD5]'
    }
  }

  const tabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'budget', label: 'Budget' },
    { id: 'plot', label: 'Plot Details' },
    { id: 'design', label: 'House Design' },
    { id: 'team', label: 'Team' },
  ]

  const formattedAddress = formatAddress(project.address) || project.location || 'Location specified on record'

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
      {/* Top Breadcrumb & Return Action */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD5]">
        <div className="flex items-center gap-2.5 text-[13px] text-[#716A64]">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="hover:text-[#A94A2B] transition-colors flex items-center gap-1.5 font-bold text-[#C65D36] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Projects Portfolio</span>
          </button>
          <span>/</span>
          <span className="font-semibold text-[#24211F] truncate max-w-sm">{project.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {onEditProjectSetup && (
            <button
              type="button"
              onClick={onEditProjectSetup}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#24211F] bg-white hover:bg-[#F6F3EE] border border-[#E5DDD5] rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#C65D36]" />
              <span>Full Setup Wizard</span>
            </button>
          )}
          <button
            type="button"
            onClick={openEditOverview}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#24211F] bg-white hover:bg-[#F6F3EE] border border-[#E5DDD5] rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#C65D36]" />
            <span>Edit Overview</span>
          </button>
        </div>
      </div>

      {/* Project Workspace Header Card */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-7 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-3.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#24211F]">
                {project.name}
              </h1>

              {/* Status Switcher Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowStatusMenu(!showStatusMenu)}
                  className={`text-xs px-3.5 py-1.5 rounded-full font-bold border flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs ${getStatusBadge(
                    project.status
                  )}`}
                >
                  <span>{project.status}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {showStatusMenu && (
                  <div className="absolute left-0 mt-2 w-48 bg-white rounded-xl border border-[#E5DDD5] shadow-lg py-1.5 z-30 text-xs">
                    {(['In Planning', 'Permitting', 'Under Construction', 'Completed'] as ProjectStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(st)}
                          className={`w-full text-left px-4 py-2.5 hover:bg-[#F6F3EE] flex items-center justify-between transition-colors cursor-pointer ${
                            project.status === st ? 'font-bold text-[#C65D36] bg-[#F6E7DF]/40' : 'text-[#24211F]'
                          }`}
                        >
                          <span>{st}</span>
                          {project.status === st && <Check className="w-3.5 h-3.5 text-[#C65D36]" />}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-[13px] text-[#716A64] pt-0.5 flex-wrap">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#C65D36] shrink-0" />
                <span className="font-medium text-[#24211F]">{formattedAddress}</span>
              </div>
              <span>•</span>
              <div>
                <span>House Type: </span>
                <span className="font-semibold text-[#24211F]">{project.houseType || 'Unspecified'}</span>
              </div>
              <span>•</span>
              <div>
                <span>Style: </span>
                <span className="font-semibold text-[#C65D36]">{project.architecturalStyle || 'Unspecified'}</span>
              </div>
            </div>
          </div>

          {/* Key Metric Tags */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="px-4 py-2.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] text-right">
              <span className="text-[11px] uppercase tracking-wider text-[#716A64] block font-semibold">Plot Footprint</span>
              <span className="text-base sm:text-lg font-bold text-[#24211F]">
                {typeof project.plotDetails?.area === 'number' && project.plotDetails.area > 0
                  ? `${project.plotDetails.area.toLocaleString()} ${project.plotDetails.unit || 'sq. ft.'}`
                  : typeof project.plotDetails?.areaSqFt === 'number' && project.plotDetails.areaSqFt > 0
                  ? `${project.plotDetails.areaSqFt.toLocaleString()} sq. ft.`
                  : 'Not specified'}
              </span>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] text-right">
              <span className="text-[11px] uppercase tracking-wider text-[#716A64] block font-semibold">Floors</span>
              <span className="text-base sm:text-lg font-bold text-[#C65D36]">
                {(project.floorsConfig || []).length} Levels
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Tab Bar */}
        <div className="flex items-center gap-1.5 mt-6 pt-5 border-t border-[#E5DDD5] overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs sm:text-[13px] font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#24211F] text-white shadow-xs'
                  : 'text-[#716A64] hover:text-[#24211F] hover:bg-[#F6E7DF]/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'overview' && (
          <OverviewTab
            project={project}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onToggleMilestone={handleToggleMilestone}
            onAddMilestone={handleAddMilestone}
            onUpdateMilestone={handleUpdateMilestone}
            onDeleteMilestone={handleDeleteMilestone}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetTab
            project={project}
            onUpdateProject={onUpdateProject}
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
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain"
          onClick={handleCloseEditOverview}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-xl w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0">
              <h4 className="text-lg font-bold text-[#24211F]">Edit Overview & Location</h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                Update project title, client information, handover targets, vision statement, and site address.
              </p>
            </div>

            <form onSubmit={handleEditSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs overscroll-contain">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#24211F] mb-1">
                    Project Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#24211F] mb-1">Client / Homeowner Name</label>
                  <input
                    type="text"
                    value={editClientName}
                    onChange={(e) => setEditClientName(e.target.value)}
                    placeholder="e.g. Vikram & Radhika Verma"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">Target Handover / Completion</label>
                <input
                  type="text"
                  value={editTargetCompletionDate}
                  onChange={(e) => setEditTargetCompletionDate(e.target.value)}
                  placeholder="e.g. Q4 2026 or December 2026"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] font-mono focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">Vision Statement / Project Scope</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Comprehensive architectural statement..."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                />
              </div>

              {/* Structured Address */}
              <div className="pt-3 border-t border-[#E5DDD5] space-y-3">
                <span className="font-bold text-[#C65D36] uppercase tracking-wider text-[11px] block">
                  Project Site Location
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Country</label>
                    <SearchableSelect
                      value={editCountryCode}
                      options={allCountries}
                      onChange={(code) => {
                        setEditCountryCode(code)
                        setEditStateCode('')
                        setEditCity('')
                      }}
                      placeholder="Select country"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">State / Province</label>
                    <SearchableSelect
                      value={editStateCode}
                      options={availableStates}
                      onChange={(code) => {
                        setEditStateCode(code)
                        setEditCity('')
                      }}
                      disabled={!editCountryCode || availableStates.length === 0}
                      placeholder={editCountryCode ? 'Select state' : 'Select country first'}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">City / District</label>
                    {availableCities.length > 0 ? (
                      <SearchableSelect
                        value={editCity}
                        options={availableCities}
                        onChange={(city) => setEditCity(city)}
                        placeholder="Select city"
                      />
                    ) : (
                      <input
                        type="text"
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        placeholder="e.g. Bangalore"
                        className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">
                      {editCountryCode ? getPostalLabel(editCountryCode) : 'Postal Code'}
                    </label>
                    <input
                      type="text"
                      value={editPostalCode}
                      onChange={(e) => setEditPostalCode(e.target.value)}
                      placeholder="e.g. 560068"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Locality / Sector</label>
                    <input
                      type="text"
                      value={editLocality}
                      onChange={(e) => setEditLocality(e.target.value)}
                      placeholder="e.g. Koramangala 4th Block"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Street Address</label>
                    <input
                      type="text"
                      value={editStreetAddress}
                      onChange={(e) => setEditStreetAddress(e.target.value)}
                      placeholder="e.g. Plot No. 42, 7th Cross Road"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseEditOverview}
                  className="px-4 py-2 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Warning for Overview */}
      <ConfirmModal
        isOpen={showOverviewDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified project overview details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={() => {
          setShowOverviewDiscardConfirm(false)
          setShowEditOverviewModal(false)
        }}
        onCancel={() => setShowOverviewDiscardConfirm(false)}
      />
    </div>
  )
}
