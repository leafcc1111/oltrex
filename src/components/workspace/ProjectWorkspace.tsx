import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { 
  ArrowLeft, 
  MapPin, 
  Edit3, 
  Check, 
  ChevronDown
} from 'lucide-react'
import type { Project, ProjectStatus, Milestone, TeamMember } from '../../types/project'
import { formatAddress } from '../../data/addressHelper'
import { OverviewTab } from './OverviewTab'
import { BudgetTab } from './BudgetTab'
import { PlotDetailsTab } from './PlotDetailsTab'
import { HouseDesignTab } from './HouseDesignTab'
import { TeamTab } from './TeamTab'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'

interface ProjectWorkspaceProps {
  project: Project
  onBackToDashboard: () => void
  onUpdateProject: (updated: Project) => void
}

type WorkspaceTab = 'overview' | 'budget' | 'plot' | 'design' | 'team'

export const ProjectWorkspace: FC<ProjectWorkspaceProps> = ({
  project,
  onBackToDashboard,
  onUpdateProject,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview')
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  // Edit fields
  const [editName, setEditName] = useState(project.name)
  const [editDescription, setEditDescription] = useState(project.description)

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
    const updated: Project = {
      ...project,
      name: editName.trim() || project.name,
      description: editDescription.trim() || project.description,
      updatedAt: new Date().toISOString().split('T')[0],
    }
    onUpdateProject(updated)
    setShowEditModal(false)
  }

  // Milestone Toggle Handler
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

  // Team Handlers
  const handleAddTeamMember = (member: TeamMember) => {
    onUpdateProject({
      ...project,
      team: [...(project.team || []), member],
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
        return 'bg-[#FAF8F5] text-[#262B27] border-[#E5DED2]'
      case 'Permitting':
        return 'bg-amber-50 text-amber-800 border-amber-200'
      case 'Under Construction':
        return 'bg-[#DCE5DC] text-[#29483D] border-[#DCE5DC]'
      case 'Completed':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200'
      default:
        return 'bg-[#FAF8F5] text-[#262B27] border-[#E5DED2]'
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Breadcrumb & Return Action - NO REFERENCE CODE */}
      <div className="flex items-center justify-between pb-2 border-b border-[#E5DED2]">
        <div className="flex items-center gap-2 text-xs text-[#576059]">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="hover:text-[#262B27] transition-colors flex items-center gap-1 font-medium text-[#29483D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Projects Portfolio</span>
          </button>
          <span>/</span>
          <span className="font-semibold text-[#262B27] truncate max-w-sm">{project.name}</span>
        </div>

        <button
          type="button"
          onClick={() => setShowEditModal(true)}
          className="px-2.5 py-1 text-xs font-medium text-[#262B27] hover:bg-[#FAF8F5] border border-[#E5DED2] rounded-lg transition-colors flex items-center gap-1"
        >
          <Edit3 className="w-3 h-3 text-[#AD8B5E]" />
          <span>Edit Overview</span>
        </button>
      </div>

      {/* Project Workspace Header Card */}
      <div className="bg-white rounded-2xl border border-[#E5DED2] p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-serif font-bold tracking-tight text-[#262B27]">
                {project.name}
              </h1>

              {/* Status Switcher Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowStatusMenu(!showStatusMenu)}
                  className={`text-xs px-3 py-1 rounded-full font-medium border flex items-center gap-1.5 transition-colors cursor-pointer ${getStatusBadge(
                    project.status
                  )}`}
                >
                  <span>{project.status}</span>
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                </button>

                {showStatusMenu && (
                  <div className="absolute left-0 mt-1.5 w-44 bg-white rounded-xl border border-[#E5DED2] shadow-lg py-1 z-30 text-xs">
                    {(['In Planning', 'Permitting', 'Under Construction', 'Completed'] as ProjectStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(st)}
                          className={`w-full text-left px-3.5 py-2 hover:bg-[#FAF8F5] flex items-center justify-between transition-colors ${
                            project.status === st ? 'font-semibold text-[#29483D] bg-[#DCE5DC]/30' : 'text-[#262B27]'
                          }`}
                        >
                          <span>{st}</span>
                          {project.status === st && <Check className="w-3.5 h-3.5 text-[#29483D]" />}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#576059] pt-0.5 flex-wrap">
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#29483D]" />
                <span className="truncate">{formattedAddress}</span>
              </div>
              <span>•</span>
              <div>
                <span>House Type: </span>
                <span className="font-medium text-[#262B27]">{project.houseType}</span>
              </div>
              <span>•</span>
              <div>
                <span>Style: </span>
                <span className="font-medium text-[#AD8B5E]">{project.architecturalStyle || 'Contemporary'}</span>
              </div>
            </div>
          </div>

          {/* Key Metric Tags */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <div className="px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E5DED2] text-right">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400 block font-medium">Plot Footprint</span>
              <span className="text-sm font-serif font-bold text-[#262B27]">
                {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E5DED2] text-right">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400 block font-medium">Floors</span>
              <span className="text-sm font-serif font-bold text-[#29483D]">
                {(project.floorsConfig || []).length} Levels
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Tab Bar */}
        <div className="flex items-center gap-1 mt-6 pt-4 border-t border-[#E5DED2] overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-[#29483D] text-[#F5F2EA] shadow-xs'
                  : 'text-[#576059] hover:text-[#262B27] hover:bg-[#DCE5DC]/40'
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
          />
        )}

        {activeTab === 'budget' && (
          <BudgetTab
            project={project}
            onUpdateProject={onUpdateProject}
          />
        )}

        {activeTab === 'plot' && (
          <PlotDetailsTab project={project} />
        )}

        {activeTab === 'design' && (
          <HouseDesignTab project={project} />
        )}

        {activeTab === 'team' && (
          <TeamTab
            project={project}
            onAddTeamMember={handleAddTeamMember}
            onDeleteTeamMember={handleDeleteTeamMember}
          />
        )}
      </div>

      {/* Edit Project Summary Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-[#262B27]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div 
            className="bg-white rounded-2xl border border-[#E5DED2] p-6 max-w-md w-full shadow-xl space-y-4"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="border-b border-[#E5DED2] pb-3">
              <h4 className="text-base font-serif font-semibold text-[#262B27]">Edit Project Information</h4>
              <p className="text-xs text-[#576059] mt-0.5">
                Update the official project title and vision statement.
              </p>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Vision Statement</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5DED2]">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-3.5 py-1.5 text-xs text-[#576059] hover:bg-[#FAF8F5] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
