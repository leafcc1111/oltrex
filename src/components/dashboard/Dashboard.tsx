import { useState, useMemo } from 'react'
import type { FC } from 'react'
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  ArrowRight, 
  MapPin, 
  Trash2, 
  LayoutGrid, 
  List
} from 'lucide-react'
import type { Project, ProjectStatus } from '../../types/project'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'

interface DashboardProps {
  projects: Project[]
  onSelectProject: (projectId: string) => void
  onCreateProject: () => void
  onDeleteProject: (projectId: string) => void
}

export const Dashboard: FC<DashboardProps> = ({
  projects,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('All')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null)

  // Status Filter Options
  const statusOptions = ['All', 'In Planning', 'Permitting', 'Under Construction', 'Completed']

  // Filtered Projects
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const locStr = formatAddress(p.address) || p.location || ''
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        locStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.houseType.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesStatus = selectedStatus === 'All' || p.status === selectedStatus

      return matchesSearch && matchesStatus
    })
  }, [projects, searchQuery, selectedStatus])

  // Calculated Statistics derived purely from actual saved project records
  const stats = useMemo(() => {
    const total = projects.length
    const active = projects.filter((p) => p.status === 'Under Construction' || p.status === 'Permitting').length
    const totalBudget = projects.reduce((acc, p) => acc + (p.targetBudget || p.budget || 0), 0)
    const avgPlot = total > 0 
      ? Math.round(projects.reduce((acc, p) => acc + (p.plotDetails?.area || p.plotAreaSqFt || 0), 0) / total) 
      : 0

    return { total, active, totalBudget, avgPlot }
  }, [projects])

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DED2]">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Residential Architecture & Build Portfolio
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-tight text-[#262B27] mt-0.5">
            Projects Portfolio
          </h1>
          <p className="text-xs text-[#576059] mt-1 max-w-xl">
            Design governance, site parameters, room configurations, and capital allocation ledgers.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] active:bg-[#162822] rounded-lg transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Create Project</span>
        </button>
      </div>

      {/* KPI Stats Bar (Derived from actual saved project records) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">Total Projects</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold text-[#262B27]">{stats.total}</span>
            <span className="text-xs text-[#576059] font-medium">In Registry</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">Active Sites</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold text-[#262B27]">{stats.active}</span>
            <span className="text-xs text-[#29483D] bg-[#DCE5DC] px-2 py-0.5 rounded font-medium border border-[#DCE5DC]">
              Live Execution
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">Portfolio Target Budget</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-serif font-bold text-[#262B27]">
              {formatCurrencyAmount(stats.totalBudget, 'INR')}
            </span>
            <span className="text-xs text-[#576059] font-medium">Capital Volume</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">Avg. Plot Footprint</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold text-[#262B27]">{stats.avgPlot.toLocaleString()}</span>
            <span className="text-xs text-[#576059] font-medium">sq. ft.</span>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Filters, View Modes */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, clients, or locations..."
            className="w-full pl-9 pr-4 py-2 bg-white text-xs text-[#262B27] placeholder-neutral-400 border border-[#E5DED2] rounded-lg focus:outline-none focus:border-[#29483D] focus:ring-1 focus:ring-[#29483D] transition-colors shadow-xs"
          />
        </div>

        {/* Status Filter & View Toggle */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="inline-flex p-1 bg-[#E5DED2]/50 rounded-lg border border-[#E5DED2] text-xs font-medium">
            {statusOptions.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1.5 rounded-md transition-all ${
                  selectedStatus === st
                    ? 'bg-[#29483D] text-[#F5F2EA] font-semibold shadow-xs'
                    : 'text-[#262B27] hover:text-[#29483D]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="hidden sm:inline-flex p-1 bg-[#E5DED2]/50 rounded-lg border border-[#E5DED2]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-[#29483D] text-[#F5F2EA] shadow-xs' : 'text-[#576059] hover:text-[#262B27]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table' ? 'bg-[#29483D] text-[#F5F2EA] shadow-xs' : 'text-[#576059] hover:text-[#262B27]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Projects Display */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DED2] p-12 text-center max-w-lg mx-auto my-8">
          <SlidersHorizontal className="w-8 h-8 mx-auto text-[#AD8B5E] mb-3" />
          <h3 className="text-base font-serif font-semibold text-[#262B27]">No projects found</h3>
          <p className="text-xs text-[#576059] mt-1 mb-5">
            No projects matched your criteria. You can clear filters or initiate a new project.
          </p>
          <div className="flex items-center justify-center gap-3">
            {(searchQuery || selectedStatus !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedStatus('All')
                }}
                className="px-4 py-2 text-xs font-medium text-[#262B27] bg-[#FAF8F5] hover:bg-[#E5DED2] rounded-lg transition-colors border border-[#E5DED2]"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onCreateProject}
              className="px-4 py-2 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
            >
              Create Project
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => {
            const locStr = formatAddress(project.address) || project.location || 'Location specified on record'
            const targetBudget = project.targetBudget || project.budget || 0
            const actualSpent = (project.budgetLineItems || []).reduce((acc, i) => acc + (i.actualExpense || 0), 0)
            const spentPercent = targetBudget > 0 ? Math.min(100, Math.round((actualSpent / targetBudget) * 100)) : 0
            const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
            const floorsCount = (project.floorsConfig || []).length

            return (
              <div
                key={project.id}
                className="group bg-white rounded-xl border border-[#E5DED2] hover:border-[#AD8B5E] transition-all duration-200 p-6 flex flex-col justify-between shadow-xs hover:shadow-sm"
              >
                <div>
                  {/* Top Status & Sample Tag */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium border ${getStatusBadge(
                        project.status
                      )}`}
                    >
                      {project.status}
                    </span>

                    {project.isSampleData && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#FAF8F5] text-[#AD8B5E] border border-[#E5DED2]">
                        Sample Record
                      </span>
                    )}
                  </div>

                  {/* Title & Location */}
                  <h3
                    onClick={() => onSelectProject(project.id)}
                    className="text-base font-serif font-semibold text-[#262B27] group-hover:text-[#29483D] cursor-pointer transition-colors"
                  >
                    {project.name}
                  </h3>

                  <div className="flex items-center gap-1.5 text-xs text-[#576059] mt-1 mb-3">
                    <MapPin className="w-3.5 h-3.5 text-[#29483D] shrink-0" />
                    <span className="truncate">{locStr}</span>
                  </div>

                  {/* Description snippet */}
                  <p className="text-xs text-[#576059] line-clamp-2 leading-relaxed mb-4">
                    {project.description}
                  </p>

                  {/* Specs Grid */}
                  <div className="grid grid-cols-2 gap-2.5 py-3 border-y border-[#E5DED2]/60 mb-4 text-xs">
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-medium">House Typology</span>
                      <span className="font-medium text-[#262B27] truncate block mt-0.5">
                        {project.houseType}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-medium">Building Levels</span>
                      <span className="font-medium text-[#262B27] block mt-0.5">
                        {floorsCount > 0 ? `${floorsCount} Levels` : project.floors || '1 Level'}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-medium">Plot Footprint</span>
                      <span className="font-medium text-[#262B27] block mt-0.5">
                        {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-medium">Target Budget</span>
                      <span className="font-semibold text-[#262B27] block mt-0.5">
                        {formatCurrencyAmount(targetBudget, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Budget Spent Progress */}
                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center justify-between text-xs text-[#576059]">
                      <span>Disbursed</span>
                      <span className="font-mono text-[#262B27] font-medium">{spentPercent}%</span>
                    </div>
                    <div className="w-full bg-[#FAF8F5] border border-[#E5DED2] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#29483D] h-full rounded-full transition-all duration-300"
                        style={{ width: `${spentPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-2 flex items-center justify-between border-t border-[#E5DED2]/60">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#29483D] hover:text-[#1F382F] transition-colors py-1 group/btn"
                  >
                    <span>Open Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setProjectToDelete(project.id)}
                    title="Delete Project"
                    className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-[#FAF8F5] rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-xl border border-[#E5DED2] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] border-b border-[#E5DED2] font-semibold text-[#838E85] uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Project & Homeowner</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">House Typology & Levels</th>
                  <th className="py-3.5 px-4">Plot Area</th>
                  <th className="py-3.5 px-4">Target Budget</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DED2]/60">
                {filteredProjects.map((project) => {
                  const locStr = formatAddress(project.address) || project.location || 'On record'
                  const targetBudget = project.targetBudget || project.budget || 0
                  const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
                  const floorsCount = (project.floorsConfig || []).length

                  return (
                    <tr
                      key={project.id}
                      className="hover:bg-[#FAF8F5]/60 transition-colors group cursor-pointer"
                      onClick={() => onSelectProject(project.id)}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#262B27] group-hover:text-[#29483D]">
                          {project.name}
                        </div>
                        <div className="text-[11px] text-[#576059]">{project.clientName}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#576059] text-xs">{locStr}</td>
                      <td className="py-3.5 px-4 text-xs">
                        <span className="font-medium text-[#262B27]">{project.houseType}</span>
                        <div className="text-neutral-400">{floorsCount} Levels</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#262B27]">
                        {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#262B27]">
                        {formatCurrencyAmount(targetBudget, currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium border ${getStatusBadge(
                            project.status
                          )}`}
                        >
                          {project.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => onSelectProject(project.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-[#29483D] hover:bg-[#DCE5DC] rounded border border-[#DCE5DC] transition-colors"
                          >
                            Workspace
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(project.id)}
                            className="p-1 text-neutral-400 hover:text-red-600 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 bg-[#262B27]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DED2] p-6 max-w-sm w-full shadow-xl space-y-4">
            <h4 className="text-base font-serif font-semibold text-[#262B27]">Confirm Deletion</h4>
            <p className="text-xs text-[#576059] leading-relaxed">
              Are you sure you want to delete this project? This will remove its workspace, budget ledger, and site records from localStorage.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5DED2]">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                className="px-3 py-1.5 text-xs font-medium text-[#576059] hover:bg-[#FAF8F5] rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (projectToDelete) {
                    onDeleteProject(projectToDelete)
                    setProjectToDelete(null)
                  }
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-xs"
              >
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
