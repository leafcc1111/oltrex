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
  List,
  Globe,
  Lock,
  Download,
  Loader2,
} from 'lucide-react'
import type { Project, ProjectStatus } from '../../types/project'
import { formatAddress, formatCurrencyAmount } from '../../data/addressHelper'
import { downloadProjectReportPdf } from '../../utils/projectReportPdf'

interface DashboardProps {
  projects: Project[]
  onSelectProject: (projectId: string) => void
  onCreateProject: () => void
  onDeleteProject: (projectId: string) => void
  onTogglePublish?: (project: Project) => void
}

export const Dashboard: FC<DashboardProps> = ({
  projects,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onTogglePublish,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('All')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null)
  const [downloadingProjectId, setDownloadingProjectId] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<{ projectId: string; message: string } | null>(null)

  const handleDownloadReport = async (project: Project) => {
    if (downloadingProjectId === project.id) return
    setDownloadError(null)
    setDownloadingProjectId(project.id)
    try {
      await downloadProjectReportPdf(project)
    } catch (err) {
      setDownloadError({
        projectId: project.id,
        message: err instanceof Error ? err.message : 'Unable to generate project PDF report.',
      })
    } finally {
      setDownloadingProjectId(null)
    }
  }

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
        return 'bg-neutral-100 text-neutral-700 border-neutral-200'
      case 'Permitting':
        return 'bg-neutral-200 text-neutral-800 border-neutral-300'
      case 'Under Construction':
        return 'bg-neutral-900 text-white border-neutral-900'
      case 'Completed':
        return 'bg-white text-neutral-900 border-neutral-300'
      default:
        return 'bg-neutral-100 text-neutral-700 border-neutral-200'
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-5 pb-5 sm:pb-6 border-b border-neutral-200">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 block mb-1">
            Registry &amp; Portfolio
          </span>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-neutral-900">
            Projects Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1 max-w-xl leading-relaxed">
            Centralized spatial planning, site parameters, floor-by-floor specifications, and capital allocation ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-xl transition-all shadow-xs cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* 2. Structured Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-neutral-200 min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 block">Total Projects</span>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-neutral-900 font-mono">{stats.total}</span>
            <span className="text-[11px] sm:text-xs text-neutral-500">In Registry</span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-neutral-200 min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 block">Active Sites</span>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-neutral-900 font-mono">{stats.active}</span>
            <span className="text-[10px] sm:text-[11px] text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded-md font-semibold border border-neutral-200 whitespace-nowrap">
              Live Build
            </span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-neutral-200 min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 block">Target Budget</span>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between gap-1">
            <span className="text-lg sm:text-xl lg:text-2xl font-extrabold text-neutral-900 font-mono truncate">
              {formatCurrencyAmount(stats.totalBudget, 'INR')}
            </span>
            <span className="text-[11px] sm:text-xs text-neutral-500 shrink-0 hidden sm:inline">Volume</span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-neutral-200 min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 block">Avg. Plot Area</span>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-neutral-900 font-mono truncate">{stats.avgPlot.toLocaleString()}</span>
            <span className="text-[11px] sm:text-xs text-neutral-500 shrink-0">sq. ft.</span>
          </div>
        </div>
      </div>

      {/* 3. Toolbar: Search, Status Filters & View Mode */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Search */}
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, clients, or locations..."
            className="w-full pl-9 pr-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white text-xs text-neutral-900 placeholder-neutral-400 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900 transition-colors shadow-2xs"
          />
        </div>

        {/* Status Filter & View Toggle */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
          <div className="inline-flex p-1 bg-neutral-100 rounded-xl border border-neutral-200 text-xs font-medium shrink-0">
            {statusOptions.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-lg transition-colors cursor-pointer text-xs whitespace-nowrap shrink-0 ${
                  selectedStatus === st
                    ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="hidden sm:inline-flex p-1 bg-neutral-100 rounded-xl border border-neutral-200">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-neutral-900 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-neutral-900 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Projects Display: Grid or Dense Table */}
      {filteredProjects.length === 0 ? (
        <div className="bg-neutral-50/50 rounded-2xl border border-dashed border-neutral-200 p-12 text-center max-w-md mx-auto my-6">
          <SlidersHorizontal className="w-8 h-8 mx-auto text-neutral-400 mb-3" />
          <h3 className="text-base font-bold text-neutral-900">No projects found</h3>
          <p className="text-xs text-neutral-500 mt-1 mb-5 leading-relaxed">
            No projects matched your criteria. Try adjusting filters or create a new project.
          </p>
          <div className="flex items-center justify-center gap-2">
            {(searchQuery || selectedStatus !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedStatus('All')
                }}
                className="px-3.5 py-2 text-xs font-medium text-neutral-800 bg-white hover:bg-neutral-100 rounded-xl border border-neutral-200 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onCreateProject}
              className="px-4 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-xl transition-colors cursor-pointer"
            >
              Create Project
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const locStr = formatAddress(project.address) || project.location || 'Location on record'
            const targetBudget = project.targetBudget || project.budget || 0
            const actualSpent = (project.budgetLineItems || []).reduce((acc, i) => acc + (i.actualExpense || 0), 0)
            const spentPercent = targetBudget > 0 ? Math.min(100, Math.round((actualSpent / targetBudget) * 100)) : 0
            const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
            const floorsCount = (project.floorsConfig || []).length

            return (
              <div
                key={project.id}
                className="group bg-white rounded-2xl border border-neutral-200 hover:border-neutral-400 transition-all p-4 sm:p-6 flex flex-col justify-between shadow-2xs hover:shadow-xs space-y-4 min-w-0"
              >
                <div>
                  {/* Top Status & Visibility Tag */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${getStatusBadge(
                          project.status
                        )}`}
                      >
                        {project.status}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${
                          project.visibility === 'published'
                            ? 'bg-neutral-900 text-white border-neutral-900'
                            : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                        }`}
                      >
                        {project.visibility === 'published' ? 'Published' : 'Private Draft'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {project.isSampleData && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-500 border border-neutral-200 font-mono">
                          Demo
                        </span>
                      )}
                      {project.visibility === 'published' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleDownloadReport(project)
                          }}
                          disabled={downloadingProjectId === project.id}
                          title="Download Project Report"
                          aria-label="Download Project Report"
                          className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg border border-transparent hover:border-neutral-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                        >
                          {downloadingProjectId === project.id ? (
                            <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {downloadError?.projectId === project.id && (
                    <div className="mb-3 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700 flex items-center justify-between gap-2">
                      <span>{downloadError.message}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDownloadError(null)
                        }}
                        className="font-semibold text-red-800 hover:underline cursor-pointer shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {/* Title & Location */}
                  <h3
                    onClick={() => onSelectProject(project.id)}
                    className="text-lg font-bold text-neutral-900 group-hover:underline cursor-pointer transition-colors line-clamp-1"
                  >
                    {project.name}
                  </h3>

                  <div className="flex items-center gap-1.5 text-xs text-neutral-500 mt-1 mb-3 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span className="truncate">{locStr}</span>
                  </div>

                  {/* Description snippet */}
                  <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed mb-4">
                    {project.description}
                  </p>

                  {/* Specs Grid */}
                  <div className="grid grid-cols-2 gap-2.5 py-3 border-y border-neutral-100 mb-4 text-xs">
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-bold">House Typology</span>
                      <span className="font-semibold text-neutral-800 truncate block mt-0.5">
                        {project.houseType || 'Custom Residence'}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-bold">Levels</span>
                      <span className="font-semibold text-neutral-800 block mt-0.5">
                        {floorsCount > 0 ? `${floorsCount} Levels` : project.floors || '1 Level'}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-bold">Plot Footprint</span>
                      <span className="font-semibold text-neutral-800 block mt-0.5 font-mono">
                        {(project.plotDetails.area || project.plotDetails.areaSqFt || 0).toLocaleString()} {project.plotDetails.unit || 'sq. ft.'}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px] uppercase tracking-wider font-bold">Target Budget</span>
                      <span className="font-bold text-neutral-900 block mt-0.5 font-mono">
                        {formatCurrencyAmount(targetBudget, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Budget Spent Progress */}
                  <div className="space-y-1.5 mb-2">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500 font-medium">
                      <span>Capital Disbursed</span>
                      <span className="font-mono text-neutral-900 font-bold">{spentPercent}%</span>
                    </div>
                    <div className="w-full bg-neutral-100 border border-neutral-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-neutral-900 h-full rounded-full transition-all duration-300"
                        style={{ width: `${spentPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 hover:text-black transition-colors cursor-pointer py-1.5"
                  >
                    <span>Open Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    {onTogglePublish && (
                      <button
                        type="button"
                        onClick={() => onTogglePublish(project)}
                        className={`inline-flex items-center gap-1 px-3 sm:px-2.5 py-1.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          project.visibility === 'published'
                            ? 'bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200'
                            : 'bg-neutral-900 hover:bg-black text-white'
                        }`}
                      >
                        {project.visibility === 'published' ? (
                          <>
                            <Lock className="w-3 h-3 text-neutral-500" />
                            <span>Unpublish</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3 h-3" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setProjectToDelete(project.id)}
                      title="Delete Project"
                      aria-label="Delete Project"
                      className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Dense Data Table (Ellipsus Table View) */
        <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 font-semibold">
                <tr>
                  <th className="py-3 px-4">Project Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Typology</th>
                  <th className="py-3 px-4 text-right">Plot Area</th>
                  <th className="py-3 px-4 text-right">Target Budget</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-neutral-900">
                {filteredProjects.map((p) => {
                  const locStr = formatAddress(p.address) || p.location || 'Location on record'
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectProject(p.id)}
                      className="hover:bg-neutral-50/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-semibold text-neutral-900">
                        {p.name}
                        {p.isSampleData && (
                          <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-500 border border-neutral-200">
                            Demo
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${getStatusBadge(
                            p.status
                          )}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-neutral-500 max-w-xs truncate">{locStr}</td>
                      <td className="py-3 px-4 text-neutral-700">{p.houseType || 'Residence'}</td>
                      <td className="py-3 px-4 text-right font-mono text-neutral-700">
                        {(p.plotDetails?.area || p.plotAreaSqFt || 0).toLocaleString()} sq. ft.
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-neutral-900">
                        {formatCurrencyAmount(p.targetBudget || 0, p.currency || 'INR')}
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectProject(p.id)}
                            className="p-1 text-neutral-600 hover:text-black"
                            title="Open Project"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(p.id)}
                            className="p-1 text-neutral-400 hover:text-neutral-900"
                            title="Delete Project"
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
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setProjectToDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base sm:text-lg font-bold text-neutral-900">Delete Project</h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Are you sure you want to delete this project? All associated architectural specifications, milestones, and planning documents will be removed.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-700 hover:bg-neutral-100 rounded-xl cursor-pointer"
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
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-xl cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
