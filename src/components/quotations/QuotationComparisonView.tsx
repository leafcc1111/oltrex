import { useState, useEffect, useCallback, useRef } from 'react'
import type { FC } from 'react'
import {
  FileSpreadsheet,
  Award,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Users,
} from 'lucide-react'
import type { Project } from '../../types/project'
import type { Quotation } from '../../types/quotation'
import {
  getQuotationsForProject,
  acceptQuotation,
  rejectQuotation,
} from '../../services/quotationStorage'
import { awardProjectContract } from '../../services/projectStorageSync'
import { isDemoMode } from '../../services/demoMode'
import { useAuth } from '../../context/useAuth'
import { formatCurrencyAmount } from '../../data/addressHelper'
import { ConfirmModal } from '../common/ConfirmModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface QuotationComparisonViewProps {
  project: Project
  onUpdateProject: (updated: Project) => void
}

export const QuotationComparisonView: FC<QuotationComparisonViewProps> = ({
  project,
  onUpdateProject,
}) => {
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [expandedQuoteId, setExpandedQuoteId] = useState<string | null>(null)

  // Modals & Errors
  const [quoteToAccept, setQuoteToAccept] = useState<Quotation | null>(null)
  const [quoteToReject, setQuoteToReject] = useState<Quotation | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  useModalScrollLock(quoteToAccept !== null || quoteToReject !== null)

  const { user } = useAuth()
  const loadSeqRef = useRef(0)

  const isPublished = project.visibility === 'published'
  const isAwarded = Boolean(project.awardedContractorId)

  const loadQuotations = useCallback(async () => {
    const requestId = ++loadSeqRef.current
    setIsLoading(true)
    try {
      const data = await getQuotationsForProject(project.id, user?.id)
      if (requestId !== loadSeqRef.current) return
      setQuotations(data)
    } catch (err) {
      if (requestId !== loadSeqRef.current) return
      setActionError(err instanceof Error ? err.message : 'Failed to load quotations.')
    } finally {
      if (requestId === loadSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [project.id, user?.id])

  useEffect(() => {
    void loadQuotations()
  }, [loadQuotations])

  const handleConfirmAccept = async () => {
    if (isDemoMode || !quoteToAccept) return
    setActionError(null)

    try {
      const result = await acceptQuotation(quoteToAccept.id, project.id)
      if (result.success) {
        const updated = await awardProjectContract(
          project.id,
          result.awardedContractorId,
          result.awardedContractorName
        )
        if (updated) {
          onUpdateProject(updated)
        }
      }
      await loadQuotations()
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to accept quotation and award contract.'
      )
    } finally {
      setQuoteToAccept(null)
    }
  }

  const handleConfirmReject = async () => {
    if (isDemoMode || !quoteToReject) return
    setActionError(null)
    try {
      await rejectQuotation(quoteToReject.id, rejectionReason, project.id)
      await loadQuotations()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reject quotation.')
    } finally {
      setQuoteToReject(null)
      setRejectionReason('')
    }
  }

  const acceptedQuote = quotations.find((q) => q.status === 'accepted')

  return (
    <div className="space-y-6">
      {actionError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-red-700 font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {/* Marketplace Publishing & Award Status Banner */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-neutral-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${
                  isPublished
                    ? 'bg-neutral-900 text-white border-neutral-900'
                    : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                }`}
              >
                {isPublished ? 'Published to Marketplace' : 'Private Project Draft'}
              </span>
              {isAwarded && (
                <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-900 border border-neutral-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-neutral-800" />
                  Contract Awarded
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900">
              Contractor Quotations & Proposals
            </h2>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl leading-relaxed">
              Compare itemized bids from verified civil contractors and inspect unit rates for framing and finishes.
            </p>
          </div>
        </div>

        {/* Status Callout */}
        <div className="pt-4">
          {!isPublished && quotations.length === 0 ? (
            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-neutral-500" />
              <div>
                <strong className="block font-semibold text-neutral-900">Brief is private.</strong>
                Publish this project brief so verified contractors can inspect spatial specifications and submit formal tenders.
              </div>
            </div>
          ) : isAwarded ? (
            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-neutral-900" />
              <div>
                <strong className="block font-semibold text-neutral-900">Contract Officially Awarded</strong>
                <span>
                  Awarded to <strong>{project.awardedContractorName}</strong> for{' '}
                  {acceptedQuote ? formatCurrencyAmount(acceptedQuote.totalAmount, project.currency.code || 'INR') : 'contract amount'}. Execution is now governed under active project management.
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500">
              <span>
                <strong>{quotations.length}</strong> {quotations.length === 1 ? 'proposal received' : 'proposals received'}.
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-700">Target Budget:</span>
                <span className="font-bold text-neutral-900 font-mono">
                  {formatCurrencyAmount(project.targetBudget || 0, project.currency.code || 'INR')}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quotations List */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-neutral-500">Loading proposals...</div>
      ) : quotations.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 text-neutral-700 flex items-center justify-center mx-auto mb-3">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Quotations Received Yet</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
            When contractors discover your published brief in the directory, their itemized bids will appear here for side-by-side evaluation.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {quotations.map((q) => {
            const isAccepted = q.status === 'accepted'
            const isRejected = q.status === 'rejected'
            const isExpanded = expandedQuoteId === q.id
            const currencyCode = project.currency?.code || 'INR'
            const hasProposedBudget =
              typeof q.contractorProposedBudget === 'number' && !Number.isNaN(q.contractorProposedBudget)
            const targetBudget = project.targetBudget || 0
            const comparisonAmount = hasProposedBudget ? q.contractorProposedBudget! : null
            const diffFromBudget =
              comparisonAmount !== null && targetBudget > 0 ? targetBudget - comparisonAmount : null
            const isUnderBudget = diffFromBudget !== null && diffFromBudget >= 0
            const durationDisplay =
              q.estimatedDurationValue && q.estimatedDurationUnit
                ? `${q.estimatedDurationValue} ${
                    q.estimatedDurationUnit === 'months'
                      ? q.estimatedDurationValue === 1
                        ? 'Month'
                        : 'Months'
                      : q.estimatedDurationValue === 1
                      ? 'Week'
                      : 'Weeks'
                  }`
                : `${q.estimatedDurationWeeks} Weeks`
            const labourList = Array.isArray(q.labourAvailability) ? q.labourAvailability : []

            return (
              <div
                key={q.id}
                className={`bg-white rounded-2xl border transition-all ${
                  isAccepted
                    ? 'border-neutral-900 shadow-sm'
                    : isRejected
                    ? 'border-neutral-200 opacity-60'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                {/* Quotation Header Card */}
                <div className="p-4 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
                    <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                          isAccepted
                            ? 'bg-neutral-900 border-neutral-900 text-white'
                            : 'bg-neutral-50 text-neutral-700 border-neutral-200'
                        }`}
                      >
                        {isAccepted ? <Award className="w-5 h-5" /> : <FileSpreadsheet className="w-5 h-5" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded ${
                              isAccepted
                                ? 'bg-neutral-900 text-white'
                                : isRejected
                                ? 'bg-neutral-100 text-neutral-500'
                                : 'bg-neutral-100 text-neutral-800 border border-neutral-200'
                            }`}
                          >
                            {isAccepted ? 'Accepted Bid' : isRejected ? 'Declined' : 'Submitted Bid'}
                          </span>
                          {q.contractorLicense && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-50 border border-neutral-200 text-neutral-600">
                              {q.contractorLicense}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-neutral-900 break-words sm:truncate">
                          {q.contractorBusiness || q.contractorName}
                        </h3>
                        <p className="text-xs text-neutral-500">
                          Contact: <span className="font-medium text-neutral-800">{q.contractorName}</span>
                        </p>
                      </div>
                    </div>

                    {/* Financial & Duration Snapshot */}
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-5 w-full lg:w-auto lg:text-right">
                      <div className="min-[360px]:col-span-2 sm:col-span-1 p-2.5 sm:p-0 bg-neutral-50 sm:bg-transparent rounded-xl sm:rounded-none border border-neutral-200 sm:border-0">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                          Proposed Budget
                        </span>
                        <span className="text-lg sm:text-xl font-bold text-neutral-900 font-mono">
                          {hasProposedBudget
                            ? formatCurrencyAmount(q.contractorProposedBudget!, currencyCode)
                            : '—'}
                        </span>
                        {diffFromBudget !== null ? (
                          <span
                            className={`text-[11px] block font-mono ${
                              isUnderBudget ? 'text-neutral-700' : 'text-neutral-500'
                            }`}
                          >
                            {isUnderBudget
                              ? `${formatCurrencyAmount(diffFromBudget, currencyCode)} under target`
                              : `${formatCurrencyAmount(Math.abs(diffFromBudget), currencyCode)} over target`}
                          </span>
                        ) : null}
                      </div>

                      <div className="p-2.5 sm:p-0 bg-neutral-50 sm:bg-transparent rounded-xl sm:rounded-none border border-neutral-200 sm:border-0 sm:pl-4 sm:border-l sm:border-neutral-200">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                          BOQ Total
                        </span>
                        <span className="text-sm font-bold text-neutral-800 font-mono">
                          {formatCurrencyAmount(q.totalAmount, currencyCode)}
                        </span>
                      </div>

                      <div className="p-2.5 sm:p-0 bg-neutral-50 sm:bg-transparent rounded-xl sm:rounded-none border border-neutral-200 sm:border-0 sm:pl-4 sm:border-l sm:border-neutral-200">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                          Expected Completion
                        </span>
                        <span className="text-sm font-bold text-neutral-900 font-mono">
                          {durationDisplay}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Summary Scope, Materials & Labour Availability Row */}
                  <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                        Scope of Work
                      </h4>
                      <p className="text-xs text-neutral-800 leading-relaxed">
                        {q.scopeOfWork}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                        Materials &amp; Brand Specifications
                      </h4>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {q.materialsDescription || '—'}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1 flex items-center gap-1">
                        <Users className="w-3 h-3 text-neutral-400" />
                        <span>Labour Availability</span>
                      </h4>
                      {labourList.length === 0 ? (
                        <p className="text-xs text-neutral-500">Not specified</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {labourList.map((entry, idx) => (
                            <span
                              key={entry.id || idx}
                              className="px-2 py-0.5 bg-neutral-50 border border-neutral-200 rounded text-[11px] text-neutral-800 font-medium"
                            >
                              {entry.category}: <strong className="font-mono">{entry.count}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Itemized Line Items Table Toggle */}
                  <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-neutral-100 mt-4">
                    <button
                      type="button"
                      onClick={() => setExpandedQuoteId(isExpanded ? null : q.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-900 cursor-pointer py-1.5 self-start sm:self-auto"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Hide BOQ Details ({q.items.length} items)</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Inspect BOQ Details ({q.items.length} items)</span>
                        </>
                      )}
                    </button>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                      {!isDemoMode && !isAwarded && q.status === 'submitted' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setQuoteToReject(q)}
                            className="px-3 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 border border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-neutral-600 rounded-lg text-xs font-medium transition-colors cursor-pointer text-center"
                          >
                            Decline Bid
                          </button>

                          <button
                            type="button"
                            onClick={() => setQuoteToAccept(q)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Award Contract</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Expanded Itemized Rates Table */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-neutral-200">
                      <h4 className="text-xs font-semibold text-neutral-900 mb-2">
                        Bill of Quantities (BOQ)
                      </h4>
                      <div className="overflow-x-auto max-w-full rounded-xl border border-neutral-200">
                        <table className="w-full min-w-[520px] text-left text-xs">
                          <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 font-medium">
                            <tr>
                              <th className="py-2.5 px-3">Item</th>
                              <th className="py-2.5 px-3 text-right">Quantity</th>
                              <th className="py-2.5 px-3 text-right">Unit</th>
                              <th className="py-2.5 px-3 text-right">Rate</th>
                              <th className="py-2.5 px-3 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-100 text-neutral-900">
                            {q.items.map((item, i) => (
                              <tr key={item.id || i} className="hover:bg-neutral-50/50">
                                <td className="py-2.5 px-3 font-medium max-w-xs">{item.description}</td>
                                <td className="py-2.5 px-3 text-right font-mono">{item.quantity}</td>
                                <td className="py-2.5 px-3 text-right text-neutral-600">{item.unit}</td>
                                <td className="py-2.5 px-3 text-right font-mono">
                                  {formatCurrencyAmount(item.unitRate, currencyCode)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold">
                                  {formatCurrencyAmount(item.total, currencyCode)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {q.termsAndExclusions && (
                        <div className="mt-3 p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600">
                          <strong className="text-neutral-900 block mb-0.5">Terms & Exclusions:</strong>
                          <span>{q.termsAndExclusions}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Accept Confirmation Modal (Single Winner) */}
      <ConfirmModal
        isOpen={quoteToAccept !== null}
        title="Award Construction Contract"
        message={`Are you sure you want to award this contract to "${
          quoteToAccept?.contractorBusiness || quoteToAccept?.contractorName
        }" for ${
          quoteToAccept
            ? formatCurrencyAmount(
                quoteToAccept.contractorProposedBudget ?? quoteToAccept.totalAmount,
                project.currency.code || 'INR'
              )
            : ''
        }? This will officially bind the contractor to the project and advance project status to "Under Construction".`}
        confirmText="Confirm & Award Contract"
        isDestructive={false}
        onConfirm={handleConfirmAccept}
        onCancel={() => setQuoteToAccept(null)}
      />

      {/* Reject Modal */}
      {quoteToReject && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setQuoteToReject(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-neutral-900 mb-1">Decline Tender Proposal</h3>
            <p className="text-xs text-neutral-500 mb-3 leading-relaxed">
              Provide a note for declining this proposal from {quoteToReject.contractorBusiness || quoteToReject.contractorName}.
            </p>
            <textarea
              rows={3}
              placeholder="e.g. Budget variance or timeline schedule mismatch..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full px-3 py-2.5 sm:py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 mb-3"
            />
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuoteToReject(null)}
                className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                Decline Proposal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
