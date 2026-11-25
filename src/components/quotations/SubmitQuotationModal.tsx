import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { Plus, Trash2, X, Send, AlertTriangle } from 'lucide-react'
import type { Project } from '../../types/project'
import type { ContractorProfile } from '../../types/profile'
import type { QuotationItem } from '../../types/quotation'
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
  const [durationWeeks, setDurationWeeks] = useState(36)
  const [scopeOfWork, setScopeOfWork] = useState(
    'Turnkey RCC framing, AAC blockwork masonry, internal gypsum plaster, concealed plumbing, and vitrified flooring.'
  )
  const [materialsDescription, setMaterialsDescription] = useState(
    'Grade 53 OPC Cement (UltraTech/ACC), Fe550D TMT Rebar (Tata Tiscon/JSW), Astral CPVC/UPVC pipes, and Polycab FRLS electrical wiring.'
  )
  const [termsAndExclusions, setTermsAndExclusions] = useState(
    'Excludes municipal approval fees, permanent electric meter connection, and loose movable furniture. 1-year snagging defect liability warranty included.'
  )
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [items, setItems] = useState<QuotationItem[]>([
    {
      id: 'item-1',
      description: 'Substructure excavation, anti-termite treatment, and RCC footings',
      quantity: 1,
      unit: 'lump sum',
      unitRate: 2950000,
      total: 2950000,
      category: 'Foundation',
    },
    {
      id: 'item-2',
      description: 'Superstructure RCC framing (columns, beams, slabs with Fe550D steel)',
      quantity: 3800,
      unit: 'sq. ft. BUA',
      unitRate: 1080,
      total: 4104000,
      category: 'Framing',
    },
    {
      id: 'item-3',
      description: 'AAC block masonry (external 200mm, internal 100mm) with polymer jointing',
      quantity: 3800,
      unit: 'sq. ft. BUA',
      unitRate: 470,
      total: 1786000,
      category: 'Masonry',
    },
    {
      id: 'item-4',
      description: 'Concealed plumbing and electrical conduit network',
      quantity: 1,
      unit: 'lump sum',
      unitRate: 3100000,
      total: 3100000,
      category: 'MEP Services',
    },
    {
      id: 'item-5',
      description: 'Vitrified flooring, wall tiles, and waterproof plaster finishes',
      quantity: 3400,
      unit: 'sq. ft.',
      unitRate: 520,
      total: 1768000,
      category: 'Finishes',
    },
  ])

  if (!isOpen) return null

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

  const calculatedTotal = items.reduce((acc, it) => acc + (it.total || 0), 0)

  const handleAddItem = () => {
    const newItem: QuotationItem = {
      id: `it-${Date.now()}`,
      description: '',
      quantity: 1,
      unit: 'sq. ft.',
      unitRate: 500,
      total: 500,
      category: 'General Civil',
    }
    setItems([...items, newItem])
  }

  const handleUpdateItem = (
    index: number,
    field: keyof QuotationItem,
    val: string | number
  ) => {
    const updated = [...items]
    const current = { ...updated[index], [field]: val }
    if (field === 'quantity' || field === 'unitRate') {
      current.total = (Number(current.quantity) || 0) * (Number(current.unitRate) || 0)
    }
    updated[index] = current
    setItems(updated)
  }

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    if (isSelfDealing || !isPublished || !isAuthenticated || isIdentityMismatch || !effectiveUserId) return
    if (items.length === 0 || calculatedTotal <= 0) return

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
          totalAmount: calculatedTotal,
          estimatedDurationWeeks: Number(durationWeeks),
          scopeOfWork: scopeOfWork.trim(),
          materialsDescription: materialsDescription.trim(),
          items,
          termsAndExclusions: termsAndExclusions.trim(),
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
          : 'Failed to submit quotation. Please check your connection or browser storage.'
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
        className="bg-white rounded-2xl border border-neutral-200 max-w-2xl w-full shadow-2xl overflow-hidden my-8"
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-neutral-200">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
              Tender Submission
            </span>
            <h3 className="text-base font-bold text-neutral-900">
              Submit Proposal: {project.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Validation & Submission Error Banners */}
          {isSelfDealing && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Self-dealing prohibited: You are the owner of this project brief and cannot submit a contractor proposal for your own project.</span>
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
              <span>Authentication required: Please sign in with a verified contractor account before submitting a proposal.</span>
            </div>
          )}
          {isIdentityMismatch && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Account identity mismatch: the active contractor profile does not belong to the currently signed-in account.</span>
            </div>
          )}
          {submitError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Contractor Identity Pill */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-500 block">
                Submitting Entity
              </span>
              <strong className="text-xs text-neutral-900">
                {contractor.businessName || contractor.fullName}
              </strong>
              <span className="text-xs text-neutral-500 ml-1.5">({contractor.fullName})</span>
            </div>
            {contractor.licenseNumber && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-neutral-200 text-neutral-700">
                {contractor.licenseNumber}
              </span>
            )}
          </div>

          {/* Duration & Budget Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                Timeline (Weeks) *
              </label>
              <input
                type="number"
                required
                min={2}
                max={150}
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                Total Quoted Tender ({project.currency.symbol || '₹'})
              </label>
              <div className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-bold text-neutral-900 font-mono">
                {formatCurrencyAmount(calculatedTotal, project.currency.code || 'INR')}
              </div>
            </div>
          </div>

          {/* Scope of Work */}
          <div>
            <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
              Scope of Work *
            </label>
            <textarea
              required
              rows={2}
              value={scopeOfWork}
              onChange={(e) => setScopeOfWork(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          {/* Materials */}
          <div>
            <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
              Materials & Specifications *
            </label>
            <textarea
              required
              rows={2}
              value={materialsDescription}
              onChange={(e) => setMaterialsDescription(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          {/* Itemized Line Items Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-neutral-900">
                Itemized Schedule of Rates (BOQ) *
              </label>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {items.map((it, idx) => (
                <div
                  key={it.id || idx}
                  className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <input
                      type="text"
                      required
                      placeholder="Item description..."
                      value={it.description}
                      onChange={(e) => handleUpdateItem(idx, 'description', e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      placeholder="Qty"
                      value={it.quantity}
                      onChange={(e) => handleUpdateItem(idx, 'quantity', Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 font-mono text-right focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Unit"
                      value={it.unit}
                      onChange={(e) => handleUpdateItem(idx, 'unit', e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Rate"
                      value={it.unitRate}
                      onChange={(e) => handleUpdateItem(idx, 'unitRate', Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs text-neutral-900 font-mono text-right focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Terms & Exclusions */}
          <div>
            <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
              Terms & Exclusions
            </label>
            <textarea
              rows={2}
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
              disabled={isSubmitting || isSelfDealing || !isPublished || !isAuthenticated || isIdentityMismatch || items.length === 0 || calculatedTotal <= 0}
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
