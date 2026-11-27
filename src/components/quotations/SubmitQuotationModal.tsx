import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { Plus, Trash2, X, Send, AlertTriangle, Users, Layers } from 'lucide-react'
import type { Project } from '../../types/project'
import type { ContractorProfile } from '../../types/profile'
import type {
  QuotationItem,
  QuotationDurationUnit,
  LabourAvailabilityEntry,
} from '../../types/quotation'
import { submitQuotation } from '../../services/quotationStorage'
import { formatCurrencyAmount } from '../../data/addressHelper'
import { useAuth } from '../../context/useAuth'

interface SubmitQuotationModalProps {
  isOpen: boolean
  onClose: () => void
  project: Project
  contractor: ContractorProfile
  authenticatedUserId?: string | null
  onQuotationSubmitted: () => void
}

export const SubmitQuotationModal: FC<SubmitQuotationModalProps> = ({
  isOpen,
  onClose,
  project,
  contractor,
  authenticatedUserId,
  onQuotationSubmitted,
}) => {
  const { user } = useAuth()
  const authUserId = user?.id ?? null
  const hasPropIdentityMismatch = Boolean(
    authenticatedUserId && authenticatedUserId !== authUserId
  )
  const effectiveUserId = hasPropIdentityMismatch ? null : authUserId

  const [durationValue, setDurationValue] = useState<string>('')
  const [durationUnit, setDurationUnit] = useState<QuotationDurationUnit>('weeks')
  const [proposedBudgetInput, setProposedBudgetInput] = useState<string>('')
  const [scopeOfWork, setScopeOfWork] = useState('')
  const [materialsDescription, setMaterialsDescription] = useState('')
  const [termsAndExclusions, setTermsAndExclusions] = useState('')
  const [items, setItems] = useState<QuotationItem[]>([])
  const [labourAvailability, setLabourAvailability] = useState<LabourAvailabilityEntry[]>([])
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const currencyCode = project.currency?.code || 'INR'
  const currencySymbol = project.currency?.symbol || '₹'

  const isSelfDealing = Boolean(
    (project.ownerId && effectiveUserId && project.ownerId === effectiveUserId) ||
    (project.ownerId && contractor.accountId && project.ownerId === contractor.accountId) ||
    (project.ownerId && contractor.id && project.ownerId === contractor.id)
  )
  const isPublished = project.visibility === 'published' && !project.isSampleData
  const isAuthenticated = Boolean(
    effectiveUserId &&
      effectiveUserId.trim().length > 0 &&
      contractor.accountId &&
      contractor.accountId.trim().length > 0
  )
  const isIdentityMismatch =
    hasPropIdentityMismatch ||
    Boolean(authUserId && contractor.accountId && authUserId !== contractor.accountId)

  const boqTotal = items.reduce((acc, it) => acc + (Number(it.total) || 0), 0)
  const parsedDuration = Number(durationValue)
  const isDurationValid =
    Number.isInteger(parsedDuration) &&
    parsedDuration > 0 &&
    (durationUnit === 'weeks' || durationUnit === 'months')
  const parsedProposedBudget = Number(proposedBudgetInput)
  const isProposedBudgetValid =
    proposedBudgetInput.trim() !== '' &&
    !Number.isNaN(parsedProposedBudget) &&
    parsedProposedBudget > 0

  const areBoqItemsValid =
    items.length > 0 &&
    items.every(
      (it) =>
        it.description.trim().length > 0 &&
        typeof it.quantity === 'number' &&
        !Number.isNaN(it.quantity) &&
        it.quantity > 0 &&
        it.unit.trim().length > 0 &&
        typeof it.unitRate === 'number' &&
        !Number.isNaN(it.unitRate) &&
        it.unitRate >= 0
    )

  const areLabourEntriesValid = labourAvailability.every(
    (entry) =>
      entry.category.trim().length > 0 &&
      Number.isInteger(entry.count) &&
      entry.count > 0
  )

  const handleAddItem = () => {
    const newItem: QuotationItem = {
      id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: '',
      quantity: 1,
      unit: '',
      unitRate: 0,
      total: 0,
      category: 'General',
    }
    setItems((prev) => [...prev, newItem])
  }

  const handleUpdateItem = (
    index: number,
    field: keyof QuotationItem,
    val: string | number
  ) => {
    setItems((prev) => {
      const updated = [...prev]
      const current = { ...updated[index], [field]: val }
      if (field === 'quantity' || field === 'unitRate') {
        const q = Number(current.quantity)
        const r = Number(current.unitRate)
        current.total =
          !Number.isNaN(q) && !Number.isNaN(r) ? Math.max(0, q) * Math.max(0, r) : 0
      }
      updated[index] = current
      return updated
    })
  }

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const handleAddLabourEntry = () => {
    setLabourAvailability((prev) => [
      ...prev,
      {
        id: `lab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: '',
        count: 1,
      },
    ])
  }

  const handleUpdateLabourEntry = (
    index: number,
    field: 'category' | 'count',
    val: string | number
  ) => {
    setLabourAvailability((prev) => {
      const updated = [...prev]
      updated[index] = {
        ...updated[index],
        [field]: field === 'count' ? Math.max(0, Math.floor(Number(val) || 0)) : String(val),
      }
      return updated
    })
  }

  const handleRemoveLabourEntry = (index: number) => {
    setLabourAvailability((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    if (isSelfDealing || !isPublished || !isAuthenticated || isIdentityMismatch || !effectiveUserId) {
      setSubmitError('Contractor authorization or project bidding eligibility failed.')
      return
    }
    if (!isDurationValid) {
      setSubmitError('Please enter a positive whole number for Expected Completion time.')
      return
    }
    if (!isProposedBudgetValid) {
      setSubmitError("Please enter your Overall Proposed Budget greater than 0.")
      return
    }
    if (!areBoqItemsValid) {
      setSubmitError(
        'Please add at least one valid BOQ item with a description, positive quantity, unit, and non-negative unit rate.'
      )
      return
    }
    if (!areLabourEntriesValid) {
      setSubmitError(
        'Each Labour Availability entry must specify a worker category and a positive worker count.'
      )
      return
    }
    if (!scopeOfWork.trim()) {
      setSubmitError('Please enter the Scope of Work for your proposal.')
      return
    }

    const durationWeeksCompat =
      durationUnit === 'months' ? parsedDuration * 4 : parsedDuration

    const normalizedItems = items.map((it) => ({
      ...it,
      description: it.description.trim(),
      unit: it.unit.trim(),
      quantity: Number(it.quantity),
      unitRate: Number(it.unitRate),
      total: Number(it.quantity) * Number(it.unitRate),
      category: it.category?.trim() || 'General',
    }))

    const normalizedLabour = labourAvailability.map((l) => ({
      ...l,
      category: l.category.trim(),
      count: Number(l.count),
    }))

    setIsSubmitting(true)
    try {
      await submitQuotation(
        {
          projectId: project.id,
          projectName: project.name,
          contractorId: contractor.id,
          contractorName: contractor.fullName,
          contractorBusiness: contractor.businessName,
          contractorLicense: contractor.licenseNumber,
          contractorSpecializations: contractor.specializations,
          totalAmount: boqTotal,
          contractorProposedBudget: parsedProposedBudget,
          estimatedDurationWeeks: durationWeeksCompat,
          estimatedDurationValue: parsedDuration,
          estimatedDurationUnit: durationUnit,
          labourAvailability: normalizedLabour,
          scopeOfWork: scopeOfWork.trim(),
          materialsDescription: materialsDescription.trim() || undefined,
          items: normalizedItems,
          termsAndExclusions: termsAndExclusions.trim() || undefined,
        },
        effectiveUserId,
        contractor.accountId
      )

      onQuotationSubmitted()
      onClose()
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to submit quotation. Please check your connection or permissions.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-3xl w-full shadow-2xl overflow-hidden my-8"
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-neutral-200">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
              Tender Submission
            </span>
            <h3 className="text-base font-bold text-neutral-900">
              Give Quotation: {project.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
            aria-label="Close quotation modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Validation & Submission Error Banners */}
          {isSelfDealing && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Self-dealing prohibited: You cannot submit a contractor proposal for your own project.</span>
            </div>
          )}
          {!isPublished && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Project not published: Only published marketplace projects can receive contractor quotations.</span>
            </div>
          )}
          {!isAuthenticated && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Authentication required: Please sign in with a verified contractor account before submitting.</span>
            </div>
          )}
          {isIdentityMismatch && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Account identity mismatch: the active contractor profile does not belong to the signed-in account.</span>
            </div>
          )}
          {submitError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 1. Read-Only Contractor Identity */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                Contractor / Business Name
              </span>
              <strong className="text-xs text-neutral-900">
                {contractor.businessName || contractor.fullName}
              </strong>
              {contractor.businessName && (
                <span className="text-xs text-neutral-500 ml-1.5">({contractor.fullName})</span>
              )}
            </div>
            {contractor.licenseNumber && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-neutral-200 text-neutral-700 shrink-0">
                {contractor.licenseNumber}
              </span>
            )}
          </div>

          {/* 2. Expected Completion & Overall Proposed Budget */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                Expected Completion <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  placeholder="e.g. 12"
                  value={durationValue}
                  onChange={(e) => setDurationValue(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
                <select
                  value={durationUnit}
                  onChange={(e) => setDurationUnit(e.target.value as QuotationDurationUnit)}
                  aria-label="Expected Completion Unit"
                  className="px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900 shrink-0"
                >
                  <option value="weeks">Weeks</option>
                  <option value="months">Months</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                Contractor&apos;s Overall Proposed Budget ({currencyCode} {currencySymbol}) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                placeholder="Enter your total project quote manually"
                value={proposedBudgetInput}
                onChange={(e) => setProposedBudgetInput(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
              <p className="text-[11px] text-neutral-500 mt-1">
                Independent of BOQ Total and Homeowner Target Budget (includes labour, equipment, transport &amp; overheads).
              </p>
            </div>
          </div>

          {/* 3. Scope of Work & Materials */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                Scope of Work <span className="text-red-600">*</span>
              </label>
              <textarea
                required
                rows={3}
                placeholder="Describe your proposed construction phases, execution methodology, and deliverables..."
                value={scopeOfWork}
                onChange={(e) => setScopeOfWork(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                Materials &amp; Specifications
              </label>
              <textarea
                rows={3}
                placeholder="Optional: specify material grades, brands, and technical standards you plan to use..."
                value={materialsDescription}
                onChange={(e) => setMaterialsDescription(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>
          </div>

          {/* 4. Bill of Quantities (BOQ) */}
          <div className="space-y-3 pt-2 border-t border-neutral-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-neutral-600" />
                  <span>Bill of Quantities (BOQ)</span>
                </h4>
                <p className="text-[11px] text-neutral-500">
                  Add material or work items manually. Each item amount is Quantity &times; Unit Rate.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            {items.length === 0 ? (
              <div className="p-6 text-center bg-neutral-50 rounded-xl border border-dashed border-neutral-200 space-y-2">
                <p className="text-xs font-medium text-neutral-700">No BOQ items added yet.</p>
                <p className="text-[11px] text-neutral-500">
                  Click &ldquo;Add Item&rdquo; to enter your own construction materials or work line items.
                </p>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="hidden sm:grid grid-cols-12 gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  <span className="col-span-4">Item / Description</span>
                  <span className="col-span-2 text-right">Quantity</span>
                  <span className="col-span-2">Unit</span>
                  <span className="col-span-2 text-right">Unit Rate</span>
                  <span className="col-span-2 text-right">Amount</span>
                </div>
                {items.map((it, idx) => (
                  <div
                    key={it.id || idx}
                    className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 grid grid-cols-12 gap-2 items-center"
                  >
                    <div className="col-span-12 sm:col-span-4">
                      <input
                        type="text"
                        required
                        placeholder="Item or work description..."
                        value={it.description}
                        onChange={(e) => handleUpdateItem(idx, 'description', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="number"
                        required
                        min={0.01}
                        step="any"
                        placeholder="Qty"
                        value={it.quantity || ''}
                        onChange={(e) => handleUpdateItem(idx, 'quantity', Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 font-mono text-right focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="text"
                        required
                        placeholder="e.g. bags, tonnes"
                        value={it.unit}
                        onChange={(e) => handleUpdateItem(idx, 'unit', e.target.value)}
                        className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="number"
                        required
                        min={0}
                        step="any"
                        placeholder="Rate"
                        value={it.unitRate}
                        onChange={(e) => handleUpdateItem(idx, 'unitRate', Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 font-mono text-right focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div className="col-span-12 sm:col-span-2 flex items-center justify-end gap-1.5">
                      <span className="text-xs font-mono font-semibold text-neutral-900 truncate">
                        {formatCurrencyAmount(it.total || 0, currencyCode)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                        title="Remove item"
                        aria-label="Remove BOQ item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl">
              <span className="text-xs font-semibold text-neutral-700">BOQ Total (Sum of Listed Items)</span>
              <span className="text-sm font-bold text-neutral-900 font-mono">
                {formatCurrencyAmount(boqTotal, currencyCode)}
              </span>
            </div>
          </div>

          {/* 5. Labour Availability */}
          <div className="space-y-3 pt-2 border-t border-neutral-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-neutral-600" />
                  <span>Labour Availability</span>
                  <span className="text-[11px] font-normal text-neutral-400">(Optional)</span>
                </h4>
                <p className="text-[11px] text-neutral-500">
                  List trades and expected worker counts available for this project.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLabourEntry}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Worker Category</span>
              </button>
            </div>

            {labourAvailability.length > 0 && (
              <div className="space-y-2">
                {labourAvailability.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 grid grid-cols-12 gap-2 items-center"
                  >
                    <div className="col-span-7 sm:col-span-7">
                      <input
                        type="text"
                        required
                        placeholder="Worker category / trade (e.g. Masons, Electricians)"
                        value={entry.category}
                        onChange={(e) => handleUpdateLabourEntry(idx, 'category', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-4">
                      <input
                        type="number"
                        required
                        min={1}
                        step={1}
                        placeholder="Workers"
                        value={entry.count || ''}
                        onChange={(e) => handleUpdateLabourEntry(idx, 'count', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 font-mono text-right focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveLabourEntry(idx)}
                        className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer"
                        title="Remove category"
                        aria-label="Remove worker category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6. Terms & Exclusions */}
          <div>
            <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
              Terms &amp; Exclusions
            </label>
            <textarea
              rows={2}
              placeholder="Optional: payment schedule, exclusions, or defect liability terms..."
              value={termsAndExclusions}
              onChange={(e) => setTermsAndExclusions(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isSelfDealing || !isPublished || !isAuthenticated || isIdentityMismatch}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 hover:bg-black disabled:bg-neutral-300 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Proposal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
