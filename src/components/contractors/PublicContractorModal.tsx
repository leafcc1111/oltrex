import { useState, useEffect, useMemo } from 'react'
import type { FC } from 'react'
import {
  HardHat,
  MapPin,
  Award,
  X,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Search,
  CheckCircle2,
  Send,
  AlertCircle,
} from 'lucide-react'
import type { PublicContractorProfile } from '../../types/profile'
import type { Project } from '../../types/project'
import { useAuth } from '../../context/useAuth'
import { loadUserProjectsFromCloud } from '../../services/projectStorageSync'
import {
  getRequestsForHomeowner,
  requestContractorQuotations,
} from '../../services/quotationRequestStorage'

interface PublicContractorModalProps {
  contractor: PublicContractorProfile | null
  onClose: () => void
  onRequestQuotation?: (contractor: PublicContractorProfile) => void
}

export const PublicContractorModal: FC<PublicContractorModalProps> = ({
  contractor,
  onClose,
}) => {
  const { user } = useAuth()
  const authUserId = user?.id ?? null

  const [showRequestPanel, setShowRequestPanel] = useState(false)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [projectSearch, setProjectSearch] = useState('')
  const [homeownerProjects, setHomeownerProjects] = useState<Project[]>([])
  const [alreadyRequestedProjectIds, setAlreadyRequestedProjectIds] = useState<Set<string>>(
    () => new Set()
  )
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([])
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)
  const [isSendingRequests, setIsSendingRequests] = useState(false)
  const [requestFeedback, setRequestFeedback] = useState<{
    type: 'success' | 'info' | 'error'
    text: string
  } | null>(null)

  // Reset transient modal state whenever contractor switches
  useEffect(() => {
    setShowRequestPanel(false)
    setIsDropdownOpen(false)
    setProjectSearch('')
    setSelectedProjectIds([])
    setRequestFeedback(null)
  }, [contractor?.id])

  // Load authenticated homeowner projects and existing requests when Request Quotation opens
  useEffect(() => {
    if (!showRequestPanel || !contractor || !authUserId) return
    let active = true
    setIsLoadingProjects(true)
    Promise.all([
      loadUserProjectsFromCloud(authUserId),
      getRequestsForHomeowner(authUserId),
    ])
      .then(([projects, requests]) => {
        if (!active) return
        setHomeownerProjects(projects)
        const existingForContractor = new Set(
          requests
            .filter((r) => r.contractorId === contractor.id && r.status !== 'cancelled')
            .map((r) => r.projectId)
        )
        setAlreadyRequestedProjectIds(existingForContractor)
      })
      .catch((err) => {
        if (!active) return
        setRequestFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Unable to load your projects.',
        })
      })
      .finally(() => {
        if (active) setIsLoadingProjects(false)
      })

    return () => {
      active = false
    }
  }, [showRequestPanel, contractor, authUserId])

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase()
    if (!q) return homeownerProjects
    return homeownerProjects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.address?.city && p.address.city.toLowerCase().includes(q)) ||
        (p.houseType && p.houseType.toLowerCase().includes(q))
    )
  }, [homeownerProjects, projectSearch])

  if (!contractor) return null

  const isProjectEligible = (p: Project): boolean => {
    return (
      p.visibility === 'published' &&
      !p.isSampleData &&
      (p.status === 'In Planning' || p.status === 'Permitting') &&
      !p.awardedContractorId
    )
  }

  const toggleProjectSelection = (projectId: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    )
  }

  const handleOpenRequestPanel = () => {
    setShowRequestPanel((prev) => !prev)
    setRequestFeedback(null)
  }

  const handleAskQuotation = async () => {
    if (!authUserId) {
      setRequestFeedback({
        type: 'error',
        text: 'Please sign in as a homeowner to send quotation requests.',
      })
      return
    }
    if (selectedProjectIds.length === 0) {
      setRequestFeedback({
        type: 'error',
        text: 'Please select at least one eligible published project.',
      })
      return
    }

    setIsSendingRequests(true)
    setRequestFeedback(null)
    try {
      const result = await requestContractorQuotations(
        contractor.id,
        selectedProjectIds,
        authUserId
      )

      const updatedSet = new Set(alreadyRequestedProjectIds)
      result.createdProjectIds.forEach((id) => updatedSet.add(id))
      result.alreadyRequestedProjectIds.forEach((id) => updatedSet.add(id))
      setAlreadyRequestedProjectIds(updatedSet)
      setSelectedProjectIds([])
      setIsDropdownOpen(false)

      if (result.createdProjectIds.length > 0 && result.alreadyRequestedProjectIds.length > 0) {
        setRequestFeedback({
          type: 'success',
          text: `Sent ${result.createdProjectIds.length} new quotation request(s). ${result.alreadyRequestedProjectIds.length} project(s) already had an active request.`,
        })
      } else if (result.createdProjectIds.length > 0) {
        setRequestFeedback({
          type: 'success',
          text: `Quotation request sent for ${result.createdProjectIds.length} project${
            result.createdProjectIds.length === 1 ? '' : 's'
          }. The contractor can now view it in Asked Quotation.`,
        })
      } else {
        setRequestFeedback({
          type: 'info',
          text: 'A quotation request already exists for the selected project(s) and this contractor.',
        })
      }
    } catch (err) {
      setRequestFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to send quotation request.',
      })
    } finally {
      setIsSendingRequests(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:pt-6 sm:pb-4 border-b border-neutral-200 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center shadow-xs shrink-0">
              <HardHat className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                Contractor Profile
              </span>
              <h3 className="text-base font-bold text-neutral-900 break-words">
                {contractor.businessName || contractor.displayName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 sm:w-auto sm:h-auto sm:p-1 -mr-1.5 sm:mr-0 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto overscroll-contain">
          {/* Contact Privacy Notice */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 flex items-start gap-2.5 text-xs text-neutral-600">
            <ShieldCheck className="w-4 h-4 text-neutral-700 shrink-0 mt-0.5" />
            <div>
              <strong className="text-neutral-900 block font-semibold">Privacy Boundary Protected</strong>
              Direct telephone and email contacts remain confidential unless explicitly shared by the contractor. Request quotations securely through OLTREX project workspaces.
            </div>
          </div>

          {/* Primary Details */}
          <div className="space-y-3">
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Representative Contact
              </h4>
              <p className="text-xs font-semibold text-neutral-900">
                {contractor.displayName}
              </p>
            </div>

            {contractor.licenseNumber && (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  License &amp; Registrations
                </h4>
                <p className="text-xs font-mono text-neutral-900 bg-neutral-50 px-2.5 py-1 rounded-lg border border-neutral-200 inline-block">
                  {contractor.licenseNumber}
                </p>
              </div>
            )}

            {contractor.yearsExperience ? (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Industry Track Record
                </h4>
                <p className="text-xs text-neutral-800 flex items-center gap-1.5 font-medium">
                  <Award className="w-3.5 h-3.5 text-neutral-500" />
                  <span>{contractor.yearsExperience} Years in Residential &amp; Civil Construction</span>
                </p>
              </div>
            ) : null}

            {/* Specializations */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                Core Specializations
              </h4>
              <div className="flex flex-wrap gap-1">
                {contractor.specializations.map((spec) => (
                  <span
                    key={spec}
                    className="px-2 py-0.5 bg-neutral-50 text-neutral-700 text-[10px] font-medium rounded border border-neutral-200"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            {/* Operating Locations */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                Active Service Locations
              </h4>
              <div className="flex flex-wrap gap-1">
                {contractor.serviceLocations.map((loc) => (
                  <span
                    key={loc}
                    className="px-2 py-0.5 bg-white text-neutral-600 text-[10px] rounded border border-neutral-200 flex items-center gap-1"
                  >
                    <MapPin className="w-3 h-3 text-neutral-400" />
                    <span>{loc}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Description */}
            {contractor.description && (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Professional Methodology
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                  {contractor.description}
                </p>
              </div>
            )}

            {/* Portfolio Highlights */}
            {contractor.portfolioHighlights && (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Portfolio Highlights
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                  {contractor.portfolioHighlights}
                </p>
              </div>
            )}
          </div>

          {/* Inline Project Select & Ask Quotation Section */}
          {showRequestPanel && (
            <div className="p-3.5 sm:p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-bold text-neutral-900">Project Select</span>
                <span className="text-[11px] text-neutral-500">
                  Choose published project(s)
                </span>
              </div>

              {!authUserId ? (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Please sign in to select your projects and request quotations.</span>
                </div>
              ) : isLoadingProjects ? (
                <p className="text-xs text-neutral-500 py-2">Loading your projects...</p>
              ) : (
                <>
                  {/* Collapsible Multi-Select Trigger (Count ONLY in collapsed state) */}
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    aria-expanded={isDropdownOpen}
                    className="w-full px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-white border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-900 flex items-center justify-between cursor-pointer hover:border-neutral-300 transition-colors"
                  >
                    <span>
                      {selectedProjectIds.length}{' '}
                      {selectedProjectIds.length === 1 ? 'Project Selected' : 'Projects Selected'}
                    </span>
                    {isDropdownOpen ? (
                      <ChevronUp className="w-4 h-4 text-neutral-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" />
                    )}
                  </button>

                  {isDropdownOpen && (
                    <div className="bg-white border border-neutral-200 rounded-xl p-2.5 space-y-2 shadow-xs">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={projectSearch}
                          onChange={(e) => setProjectSearch(e.target.value)}
                          placeholder="Search your projects..."
                          className="w-full pl-8 pr-2.5 py-2 sm:py-1.5 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-neutral-900"
                        />
                      </div>

                      <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100">
                        {filteredProjects.length === 0 ? (
                          <p className="text-xs text-neutral-500 py-3 text-center">
                            {homeownerProjects.length === 0
                              ? 'No projects found on your account.'
                              : 'No matching projects found.'}
                          </p>
                        ) : (
                          filteredProjects.map((p) => {
                            const eligible = isProjectEligible(p)
                            const alreadyRequested = alreadyRequestedProjectIds.has(p.id)
                            const disabled = !eligible || alreadyRequested
                            const checked = selectedProjectIds.includes(p.id)

                            return (
                              <label
                                key={p.id}
                                className={`flex items-start gap-2.5 py-2.5 sm:py-2 px-2 sm:px-1.5 min-h-[44px] sm:min-h-0 rounded-lg text-xs ${
                                  disabled
                                    ? 'opacity-65 cursor-not-allowed'
                                    : 'hover:bg-neutral-50 cursor-pointer'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={disabled}
                                  checked={checked}
                                  onChange={() => toggleProjectSelection(p.id)}
                                  className="mt-0.5 w-4 h-4 sm:w-3.5 sm:h-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <span className="font-semibold text-neutral-900 block truncate">
                                    {p.name}
                                  </span>
                                  {alreadyRequested ? (
                                    <span className="text-[11px] text-emerald-700 font-medium block">
                                      Request already sent to this contractor
                                    </span>
                                  ) : !eligible ? (
                                    <span className="text-[11px] text-amber-700 block">
                                      {p.visibility !== 'published'
                                        ? 'Publish this project before requesting a quotation.'
                                        : 'This project is not currently open for bidding.'}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-neutral-500 block">
                                      Published &bull; {p.status}
                                    </span>
                                  )}
                                </div>
                              </label>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {requestFeedback && (
                    <div
                      className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                        requestFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : requestFeedback.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-neutral-100 border-neutral-200 text-neutral-700'
                      }`}
                    >
                      {requestFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{requestFeedback.text}</span>
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      disabled={isSendingRequests || selectedProjectIds.length === 0}
                      onClick={() => void handleAskQuotation()}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black disabled:bg-neutral-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSendingRequests ? 'Sending...' : 'Ask Quotation'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-t border-neutral-200 bg-neutral-50 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleOpenRequestPanel}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            <span>Request Quotation</span>
          </button>
        </div>
      </div>
    </div>
  )
}
