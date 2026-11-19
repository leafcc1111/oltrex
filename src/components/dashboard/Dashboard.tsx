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
        return 'bg-[#F6F3EE] text-[#716A64] border-[#E5DDD5]'
      case 'Permitting':
        return 'bg-amber-50 text-amber-800 border-amber-200'
      case 'Under Construction':
        return 'bg-[#F6E7DF] text-[#C65D36] border-[#F6E7DF]'
      case 'Completed':
        return 'bg-[#F6F3EE] text-[#24211F] border-[#E5DDD5]'
      default:
        return 'bg-[#F6F3EE] text-[#24211F] border-[#E5DDD5]'
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-9">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#E5DDD5]">
        <div>
          <span className="text-[13px] uppercase tracking-wider font-bold text-[#C65D36] block mb-1.5">
            Architecture & Capital Construction
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#24211F]">
            Projects Portfolio
          </h1>
          <p className="text-[15px] text-[#716A64] mt-2 max-w-2xl leading-relaxed">
            Centralized spatial planning, site parameters, floor-by-floor specifications and capital allocation ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          className="inline-flex items-center justify-center gap-2.5 px-5 py-3 text-[15px] font-semibold text-white bg-[#C65D36] hover:bg-[#A94A2B] active:bg-[#8F3E22] rounded-xl transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Create Project</span>
        </button>
      </div>

      {/* KPI Stats Bar (Derived from actual saved project records) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-[0_2px_8px_rgba(36,33,31,0.03)] hover:border-[#C65D36]/40 transition-colors duration-200">
          <span className="text-[12px] uppercase tracking-wider font-bold text-[#716A64] block">Total Projects</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#24211F] tracking-tight">{stats.total}</span>
            <span className="text-[13px] text-[#716A64] font-medium">In Registry</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-[0_2px_8px_rgba(36,33,31,0.03)] hover:border-[#C65D36]/40 transition-colors duration-200">
          <span className="text-[12px] uppercase tracking-wider font-bold text-[#716A64] block">Active Sites</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#24211F] tracking-tight">{stats.active}</span>
            <span className="text-[12px] text-[#C65D36] bg-[#F6E7DF] px-2.5 py-1 rounded-full font-bold">
              Live Build
            </span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-[0_2px_8px_rgba(36,33,31,0.03)] hover:border-[#C65D36]/40 transition-colors duration-200">
          <span className="text-[12px] uppercase tracking-wider font-bold text-[#716A64] block">Portfolio Target Budget</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#24211F] tracking-tight truncate">
              {formatCurrencyAmount(stats.totalBudget, 'INR')}
            </span>
            <span className="text-[13px] text-[#716A64] font-medium shrink-0 ml-2">Total Volume</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-[0_2px_8px_rgba(36,33,31,0.03)] hover:border-[#C65D36]/40 transition-colors duration-200">
          <span className="text-[12px] uppercase tracking-wider font-bold text-[#716A64] block">Avg. Plot Footprint</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#24211F] tracking-tight">{stats.avgPlot.toLocaleString()}</span>
            <span className="text-[13px] text-[#716A64] font-medium">sq. ft.</span>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Filters, View Modes */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#716A64]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, clients, or locations..."
            className="w-full pl-11 pr-4 py-2.5 bg-white text-[14px] text-[#24211F] placeholder-[#716A64]/70 border border-[#E5DDD5] rounded-xl focus:outline-none focus:border-[#C65D36] focus:ring-2 focus:ring-[#C65D36]/15 transition-all duration-200 shadow-xs"
          />
        </div>

        {/* Status Filter & View Toggle */}
        <div className="flex items-center gap-3 overflow-x-auto pb-1 sm:pb-0">
          <div className="inline-flex p-1 bg-[#E5DDD5]/50 rounded-xl border border-[#E5DDD5] text-[13px] font-medium">
            {statusOptions.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedStatus(st)}
                className={`px-3.5 py-1.5 rounded-lg transition-all duration-180 cursor-pointer font-medium ${
                  selectedStatus === st
                    ? 'bg-[#24211F] text-white font-semibold shadow-xs'
                    : 'text-[#716A64] hover:text-[#24211F] hover:bg-white/50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="hidden sm:inline-flex p-1 bg-[#E5DDD5]/50 rounded-xl border border-[#E5DDD5]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#24211F] text-white shadow-xs' : 'text-[#716A64] hover:text-[#24211F]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-[#24211F] text-white shadow-xs' : 'text-[#716A64] hover:text-[#24211F]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Projects Display */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DDD5] p-16 text-center max-w-lg mx-auto my-10 shadow-sm">
          <SlidersHorizontal className="w-10 h-10 mx-auto text-[#C65D36] mb-4" />
          <h3 className="text-xl font-bold text-[#24211F]">No projects found</h3>
          <p className="text-[14px] text-[#716A64] mt-2 mb-6 leading-relaxed">
            No projects matched your search criteria. Try modifying your filters or create a new project.
          </p>
          <div className="flex items-center justify-center gap-3">
            {(searchQuery || selectedStatus !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedStatus('All')
                }}
                className="px-4 py-2.5 text-[14px] font-semibold text-[#24211F] bg-[#F6F3EE] hover:bg-[#E5DDD5] rounded-xl transition-colors border border-[#E5DDD5]"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onCreateProject}
              className="px-5 py-2.5 text-[14px] font-semibold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-sm"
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
                className="group bg-white rounded-2xl border border-[#E5DDD5] hover:border-[#C65D36] transition-all duration-200 p-7 flex flex-col justify-between shadow-[0_2px_8px_rgba(36,33,31,0.03)] hover:shadow-md"
              >
                <div>
                  {/* Top Status & Sample Tag */}
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <span
                      className={`text-[12px] px-3 py-1 rounded-full font-bold border ${getStatusBadge(
                        project.status
                      )}`}
                    >
                      {project.status}
                    </span>

                    {project.isSampleData && (
                      <span className="text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F6F3EE] text-[#716A64] border border-[#E5DDD5]">
                        Sample Record
                      </span>
                    )}
                  </div>

                  {/* Title & Location */}
                  <h3
                    onClick={() => onSelectProject(project.id)}
                    className="text-xl font-bold text-[#24211F] group-hover:text-[#C65D36] cursor-pointer transition-colors duration-200 line-clamp-1"
                  >
                    {project.name}
                  </h3>

                  <div className="flex items-center gap-1.5 text-[14px] text-[#716A64] mt-1.5 mb-4 font-medium">
                    <MapPin className="w-4 h-4 text-[#C65D36] shrink-0" />
                    <span className="truncate">{locStr}</span>
                  </div>

                  {/* Description snippet */}
                  <p className="text-[14px] text-[#716A64] line-clamp-2 leading-relaxed mb-5">
                    {project.description}
                  </p>

                  {/* Specs Grid */}
                  <div className="grid grid-cols-2 gap-3.5 py-4 border-y border-[#E5DDD5]/70 mb-5 text-[14px]">
                    <div>
                      <span className="text-[#716A64] block text-[12px] uppercase tracking-wider font-bold">House Typology</span>
                      <span className="font-semibold text-[#24211F] truncate block mt-1">
                        {project.houseType}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#716A64] block text-[12px] uppercase tracking-wider font-bold">Building Levels</span>
                      <span className="font-semibold text-[#24211F] block mt-1">
                        {floorsCount > 0 ? `${floorsCount} Levels` : project.floors || '1 Level'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#716A64] block text-[12px] uppercase tracking-wider font-bold">Plot Footprint</span>
                      <span className="font-semibold text-[#24211F] block mt-1 font-mono">
                        {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#716A64] block text-[12px] uppercase tracking-wider font-bold">Target Budget</span>
                      <span className="font-bold text-[#24211F] block mt-1">
                        {formatCurrencyAmount(targetBudget, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Budget Spent Progress */}
                  <div className="space-y-2 mb-5">
                    <div className="flex items-center justify-between text-[13px] text-[#716A64] font-medium">
                      <span>Capital Disbursed</span>
                      <span className="font-mono text-[#24211F] font-bold">{spentPercent}%</span>
                    </div>
                    <div className="w-full bg-[#F6F3EE] border border-[#E5DDD5] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#C65D36] h-full rounded-full transition-all duration-300"
                        style={{ width: `${spentPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 flex items-center justify-between border-t border-[#E5DDD5]/60">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="inline-flex items-center gap-2 text-[14px] font-bold text-[#C65D36] hover:text-[#A94A2B] transition-colors py-1 group/btn cursor-pointer"
                  >
                    <span>Open Workspace</span>
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setProjectToDelete(project.id)}
                    title="Delete Project"
                    className="p-2 text-[#716A64] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-[#E5DDD5] overflow-hidden shadow-[0_2px_8px_rgba(36,33,31,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-[#F6F3EE] border-b border-[#E5DDD5] font-bold text-[#716A64] text-[13px] uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-5">Project & Homeowner</th>
                  <th className="py-4 px-5">Location</th>
                  <th className="py-4 px-5">House Typology & Levels</th>
                  <th className="py-4 px-5">Plot Area</th>
                  <th className="py-4 px-5">Target Budget</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DDD5]/70">
                {filteredProjects.map((project) => {
                  const locStr = formatAddress(project.address) || project.location || 'On record'
                  const targetBudget = project.targetBudget || project.budget || 0
                  const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
                  const floorsCount = (project.floorsConfig || []).length

                  return (
                    <tr
                      key={project.id}
                      className="hover:bg-[#F6E7DF]/20 transition-colors group cursor-pointer"
                      onClick={() => onSelectProject(project.id)}
                    >
                      <td className="py-4 px-5">
                        <div className="font-bold text-[#24211F] group-hover:text-[#C65D36] text-[15px]">
                          {project.name}
                        </div>
                        <div className="text-[13px] text-[#716A64] mt-0.5">{project.clientName}</div>
                      </td>
                      <td className="py-4 px-5 text-[#716A64] text-[14px] max-w-xs truncate">{locStr}</td>
                      <td className="py-4 px-5 text-[14px]">
                        <span className="font-semibold text-[#24211F]">{project.houseType}</span>
                        <div className="text-[13px] text-[#716A64]">{floorsCount} Levels</div>
                      </td>
                      <td className="py-4 px-5 text-[14px] font-semibold text-[#24211F] font-mono">
                        {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
                      </td>
                      <td className="py-4 px-5 text-[14px] font-bold text-[#24211F]">
                        {formatCurrencyAmount(targetBudget, currency)}
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`text-[12px] px-3 py-1 rounded-full font-bold border ${getStatusBadge(
                            project.status
                          )}`}
                        >
                          {project.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => onSelectProject(project.id)}
                            className="px-3.5 py-1.5 text-[13px] font-bold text-[#C65D36] hover:bg-[#F6E7DF] rounded-lg border border-[#F6E7DF] transition-colors cursor-pointer"
                          >
                            Workspace
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(project.id)}
                            className="p-1.5 text-[#716A64] hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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
        <div className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DDD5] p-7 max-w-md w-full shadow-2xl space-y-4">
            <h4 className="text-xl font-bold text-[#24211F]">Confirm Deletion</h4>
            <p className="text-[14px] text-[#716A64] leading-relaxed">
              Are you sure you want to delete this project? This will permanently remove its workspace, budget ledger, and site records from your local browser storage.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5DDD5]">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                className="px-4 py-2 text-[14px] font-semibold text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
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
                className="px-5 py-2 text-[14px] font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm cursor-pointer"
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
