import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { 
  Plus, 
  Trash2, 
  Edit3, 
  AlertCircle, 
  Check, 
  Search
} from 'lucide-react'
import type { 
  Project, 
  BudgetCategory, 
  BudgetLineItem, 
  CurrencyConfig 
} from '../../types/project'
import { 
  SUPPORTED_CURRENCIES, 
  formatCurrencyAmount 
} from '../../data/addressHelper'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'

interface BudgetTabProps {
  project: Project
  onUpdateProject: (updated: Project) => void
}

export const BudgetTab: FC<BudgetTabProps> = ({
  project,
  onUpdateProject,
}) => {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyConfig>(
    project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }
  )
  const [showCurrencyWarning, setShowCurrencyWarning] = useState(false)
  const [targetBudget, setTargetBudget] = useState<number>(project.targetBudget || 25000000)
  const [isEditingTarget, setIsEditingTarget] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('All')

  // Modals
  const [showAddLineModal, setShowAddLineModal] = useState(false)
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false)
  const [editingItem, setEditingItem] = useState<BudgetLineItem | null>(null)

  // New Category Form State
  const [newCategoryName, setNewCategoryName] = useState('')

  // New/Edit Line Item Form State
  const [lineItemCategory, setLineItemCategory] = useState(
    project.budgetCategories?.[0]?.id || 'cat-04'
  )
  const [lineItemName, setLineItemName] = useState('')
  const [lineItemPlanned, setLineItemPlanned] = useState<number>(500000)
  const [lineItemEstimated, setLineItemEstimated] = useState<number>(500000)
  const [lineItemActual, setLineItemActual] = useState<number>(0)
  const [lineItemStatus, setLineItemStatus] = useState<BudgetLineItem['status']>('Pending')
  const [lineItemNotes, setLineItemNotes] = useState('')

  const categories = project.budgetCategories || []
  const lineItems = project.budgetLineItems || []

  // Calculated Metrics
  const totalPlanned = lineItems.reduce((acc, i) => acc + (i.plannedAllocation || 0), 0)
  const totalEstimated = lineItems.reduce((acc, i) => acc + (i.estimatedCost || 0), 0)
  const totalActual = lineItems.reduce((acc, i) => acc + (i.actualExpense || 0), 0)
  const remainingBudget = targetBudget - totalActual
  const unallocatedBudget = targetBudget - totalPlanned
  const budgetVariance = totalEstimated - totalPlanned

  // Currency change handler with warning
  const handleCurrencyChange = (newCode: string) => {
    const found = SUPPORTED_CURRENCIES.find((c) => c.code === newCode)
    if (!found) return

    if (lineItems.length > 0 && newCode !== selectedCurrency.code) {
      setShowCurrencyWarning(true)
    }

    setSelectedCurrency(found)
    onUpdateProject({
      ...project,
      currency: found,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // Update target budget
  const handleSaveTargetBudget = () => {
    onUpdateProject({
      ...project,
      targetBudget,
      updatedAt: new Date().toISOString().split('T')[0],
    })
    setIsEditingTarget(false)
  }

  // Add Category
  const handleAddCategory = (e: FormEvent) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return

    const newCat: BudgetCategory = {
      id: `cat-custom-${Date.now()}`,
      name: newCategoryName.trim(),
      isCustom: true,
    }

    onUpdateProject({
      ...project,
      budgetCategories: [...categories, newCat],
      updatedAt: new Date().toISOString().split('T')[0],
    })

    setNewCategoryName('')
    setShowAddCategoryModal(false)
  }

  // Delete Category
  const handleDeleteCategory = (catId: string) => {
    const updatedCategories = categories.filter((c) => c.id !== catId)
    const updatedLineItems = lineItems.filter((i) => i.categoryId !== catId)
    onUpdateProject({
      ...project,
      budgetCategories: updatedCategories,
      budgetLineItems: updatedLineItems,
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // Add or Edit Line Item
  const handleSaveLineItem = (e: FormEvent) => {
    e.preventDefault()
    if (!lineItemName.trim()) return

    const selectedCat = categories.find((c) => c.id === lineItemCategory)
    const categoryName = selectedCat ? selectedCat.name : 'General'

    if (editingItem) {
      // Edit existing
      const updatedList = lineItems.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              categoryId: lineItemCategory,
              categoryName,
              name: lineItemName.trim(),
              plannedAllocation: Number(lineItemPlanned) || 0,
              estimatedCost: Number(lineItemEstimated) || 0,
              actualExpense: Number(lineItemActual) || 0,
              status: lineItemStatus,
              notes: lineItemNotes.trim(),
            }
          : item
      )

      onUpdateProject({
        ...project,
        budgetLineItems: updatedList,
        spentBudget: updatedList.reduce((acc, i) => acc + i.actualExpense, 0),
        updatedAt: new Date().toISOString().split('T')[0],
      })
    } else {
      // Add new
      const newItem: BudgetLineItem = {
        id: `bli-${Date.now()}`,
        categoryId: lineItemCategory,
        categoryName,
        name: lineItemName.trim(),
        plannedAllocation: Number(lineItemPlanned) || 0,
        estimatedCost: Number(lineItemEstimated) || 0,
        actualExpense: Number(lineItemActual) || 0,
        status: lineItemStatus,
        notes: lineItemNotes.trim(),
      }

      const updatedList = [...lineItems, newItem]
      onUpdateProject({
        ...project,
        budgetLineItems: updatedList,
        spentBudget: updatedList.reduce((acc, i) => acc + i.actualExpense, 0),
        updatedAt: new Date().toISOString().split('T')[0],
      })
    }

    // Reset
    setEditingItem(null)
    setLineItemName('')
    setLineItemPlanned(500000)
    setLineItemEstimated(500000)
    setLineItemActual(0)
    setLineItemNotes('')
    setShowAddLineModal(false)
  }

  // Open Edit Modal for a Line Item
  const handleOpenEdit = (item: BudgetLineItem) => {
    setEditingItem(item)
    setLineItemCategory(item.categoryId)
    setLineItemName(item.name)
    setLineItemPlanned(item.plannedAllocation)
    setLineItemEstimated(item.estimatedCost)
    setLineItemActual(item.actualExpense)
    setLineItemStatus(item.status)
    setLineItemNotes(item.notes || '')
    setShowAddLineModal(true)
  }

  // Delete Line Item
  const handleDeleteLineItem = (itemId: string) => {
    const updated = lineItems.filter((i) => i.id !== itemId)
    onUpdateProject({
      ...project,
      budgetLineItems: updated,
      spentBudget: updated.reduce((acc, i) => acc + i.actualExpense, 0),
      updatedAt: new Date().toISOString().split('T')[0],
    })
  }

  // Filter items
  const filteredLineItems = lineItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesCategory = filterCategory === 'All' || item.categoryId === filterCategory

    return matchesSearch && matchesCategory
  })

  // Format helper
  const fmt = (amount: number) => formatCurrencyAmount(amount, selectedCurrency)

  return (
    <div className="space-y-6">
      {/* Top Controls: Currency & Target Budget */}
      <div className="bg-white rounded-xl border border-[#E5DED2] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Capital Governance & Project Treasury
          </span>
          <h2 className="text-lg font-serif font-semibold text-[#262B27]">
            Budget Architecture & Expense Ledger
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Selector */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#576059]">Currency:</span>
            <select
              value={selectedCurrency.code}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#FAF8F5] border border-[#E5DED2] rounded-lg text-[#29483D] focus:outline-none focus:ring-1 focus:ring-[#29483D]"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingItem(null)
              setLineItemName('')
              setLineItemPlanned(500000)
              setLineItemEstimated(500000)
              setLineItemActual(0)
              setLineItemNotes('')
              setShowAddLineModal(true)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Line Item</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddCategoryModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#262B27] bg-[#FAF8F5] hover:bg-[#DCE5DC]/50 border border-[#E5DED2] rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Currency Switch Warning Notice */}
      {showCurrencyWarning && (
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#AD8B5E]/50 flex items-start justify-between gap-3 text-xs text-[#262B27]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#AD8B5E] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Currency Notice:</strong> Changing the display currency formats existing values using{' '}
              <strong>{selectedCurrency.code} ({selectedCurrency.symbol})</strong>. 
              Numerical amounts are not converted with live foreign-exchange rates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCurrencyWarning(false)}
            className="text-neutral-400 hover:text-neutral-700"
          >
            <Check className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Budget KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Target Budget */}
        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E]">Target Budget</span>
            <button
              type="button"
              onClick={() => setIsEditingTarget(!isEditingTarget)}
              className="text-[#29483D] hover:underline text-[11px] font-medium"
            >
              {isEditingTarget ? 'Close' : 'Adjust'}
            </button>
          </div>

          {isEditingTarget ? (
            <div className="mt-2 flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                step={50000}
                value={targetBudget}
                onChange={(e) => setTargetBudget(Number(e.target.value))}
                className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#E5DED2] rounded"
              />
              <button
                type="button"
                onClick={handleSaveTargetBudget}
                className="px-2.5 py-1 text-xs bg-[#29483D] text-[#F5F2EA] rounded font-semibold"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-serif font-bold text-[#262B27]">{fmt(targetBudget)}</span>
              <span className="text-[11px] text-neutral-400 font-mono">100% Target</span>
            </div>
          )}
        </div>

        {/* Card 2: Planned Allocation */}
        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Planned Allocations
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-serif font-bold text-[#262B27]">{fmt(totalPlanned)}</span>
            <span className="text-[11px] text-[#29483D] font-mono">
              {targetBudget > 0 ? Math.round((totalPlanned / targetBudget) * 100) : 0}% of Cap
            </span>
          </div>
          <span className="text-[10px] text-neutral-400 block mt-1">
            Unallocated: {fmt(unallocatedBudget)}
          </span>
        </div>

        {/* Card 3: Estimated Expenses */}
        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Contractor Estimates
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-serif font-bold text-[#262B27]">{fmt(totalEstimated)}</span>
            <span className={`text-[11px] font-mono ${budgetVariance > 0 ? 'text-amber-700' : 'text-[#29483D]'}`}>
              {budgetVariance > 0 ? `+${fmt(budgetVariance)}` : fmt(budgetVariance)}
            </span>
          </div>
          <span className="text-[10px] text-neutral-400 block mt-1">
            Variance vs Planned Allocation
          </span>
        </div>

        {/* Card 4: Actual Disbursed / Remaining */}
        <div className="bg-white p-5 rounded-xl border border-[#E5DED2] shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Actual Paid / Disbursed
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-serif font-bold text-[#29483D]">{fmt(totalActual)}</span>
            <span className="text-[11px] text-[#29483D] bg-[#DCE5DC] px-1.5 py-0.2 rounded font-medium">
              {targetBudget > 0 ? Math.round((totalActual / targetBudget) * 100) : 0}% Settled
            </span>
          </div>
          <span className="text-[10px] text-neutral-400 block mt-1">
            Remaining Funds: <strong className="text-[#262B27] font-mono">{fmt(remainingBudget)}</strong>
          </span>
        </div>
      </div>

      {/* Toolbar: Category Filter & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search line items, categories, or notes..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-[#576059] shrink-0">Filter Category:</span>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-lg text-[#262B27]"
          >
            <option value="All">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {filterCategory !== 'All' && categories.find((c) => c.id === filterCategory)?.isCustom && (
            <button
              type="button"
              onClick={() => {
                handleDeleteCategory(filterCategory)
                setFilterCategory('All')
              }}
              className="p-1.5 text-xs text-red-600 hover:bg-red-50 rounded border border-red-200 transition-colors"
              title="Delete custom category"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Budget Items Table */}
      <div className="bg-white rounded-xl border border-[#E5DED2] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E5DED2] bg-[#FAF8F5] flex items-center justify-between">
          <span className="text-xs font-semibold text-[#262B27]">
            Line Items ({filteredLineItems.length})
          </span>
          <span className="text-[11px] text-[#576059]">
            Total Line Program: {fmt(totalPlanned)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5]/50 border-b border-[#E5DED2] text-[10px] uppercase font-semibold text-[#838E85] tracking-wider">
              <tr>
                <th className="py-3 px-4">Line Item & Category</th>
                <th className="py-3 px-4 text-right">Planned ({selectedCurrency.symbol})</th>
                <th className="py-3 px-4 text-right">Estimated ({selectedCurrency.symbol})</th>
                <th className="py-3 px-4 text-right">Actual Paid ({selectedCurrency.symbol})</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DED2]/60">
              {filteredLineItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-neutral-400">
                    No budget line items match your criteria. Click "Add Line Item" to record planned or actual construction expenses.
                  </td>
                </tr>
              ) : (
                filteredLineItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-[#262B27] block">{item.name}</span>
                      <span className="text-[10px] text-[#576059] block">{item.categoryName}</span>
                      {item.notes && (
                        <p className="text-[10px] text-neutral-400 italic mt-0.5">{item.notes}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-[#262B27]">
                      {fmt(item.plannedAllocation)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#576059]">
                      {fmt(item.estimatedCost)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#29483D]">
                      {fmt(item.actualExpense)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-medium border ${
                          item.status === 'Paid'
                            ? 'bg-[#DCE5DC] text-[#29483D] border-[#DCE5DC]'
                            : item.status === 'Committed'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1 text-[#576059] hover:text-[#29483D] rounded transition-colors"
                          title="Edit line item"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLineItem(item.id)}
                          className="p-1 text-neutral-400 hover:text-red-600 rounded transition-colors"
                          title="Delete line item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-[#FAF8F5] font-semibold border-t border-[#E5DED2]">
              <tr>
                <td className="py-3 px-4 text-[#262B27]">Total Programmed Ledger</td>
                <td className="py-3 px-4 text-right font-mono text-[#262B27]">{fmt(totalPlanned)}</td>
                <td className="py-3 px-4 text-right font-mono text-[#576059]">{fmt(totalEstimated)}</td>
                <td className="py-3 px-4 text-right font-mono text-[#29483D]">{fmt(totalActual)}</td>
                <td className="py-3 px-4"></td>
                <td className="py-3 px-4"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Add / Edit Line Item Modal */}
      {showAddLineModal && (
        <div className="fixed inset-0 z-50 bg-[#262B27]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div 
            className="bg-white rounded-2xl border border-[#E5DED2] p-6 max-w-md w-full shadow-xl space-y-4"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="border-b border-[#E5DED2] pb-3">
              <h4 className="text-base font-serif font-semibold text-[#262B27]">
                {editingItem ? 'Edit Budget Line Item' : 'Add Budget Line Item'}
              </h4>
              <p className="text-xs text-[#576059] mt-0.5">
                Record planned allocations, contractor quotes, or actual payments.
              </p>
            </div>

            <form onSubmit={handleSaveLineItem} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">
                  Category <span className="text-red-600">*</span>
                </label>
                <select
                  value={lineItemCategory}
                  onChange={(e) => setLineItemCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg text-[#262B27]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">
                  Item / Scope Description <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={lineItemName}
                  onChange={(e) => setLineItemName(e.target.value)}
                  placeholder="e.g. Raft Foundation RCC & Plinth Masonry"
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">
                    Planned ({selectedCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={lineItemPlanned}
                    onChange={(e) => setLineItemPlanned(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">
                    Estimated ({selectedCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={lineItemEstimated}
                    onChange={(e) => setLineItemEstimated(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">
                    Actual ({selectedCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={lineItemActual}
                    onChange={(e) => setLineItemActual(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Payment Status</label>
                <select
                  value={lineItemStatus}
                  onChange={(e) => setLineItemStatus(e.target.value as BudgetLineItem['status'])}
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg text-[#262B27]"
                >
                  <option value="Pending">Pending (Uncommitted allocation)</option>
                  <option value="Committed">Committed (Contract / Purchase Order Signed)</option>
                  <option value="Paid">Paid / Settled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Notes / Trade Remarks</label>
                <textarea
                  rows={2}
                  value={lineItemNotes}
                  onChange={(e) => setLineItemNotes(e.target.value)}
                  placeholder="e.g. Quotation includes RMC Grade M25 and testing reports."
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5DED2]">
                <button
                  type="button"
                  onClick={() => setShowAddLineModal(false)}
                  className="px-3 py-1.5 text-xs text-[#576059] hover:bg-[#FAF8F5] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
                >
                  Save Line Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Custom Category Modal */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 z-50 bg-[#262B27]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DED2] p-6 max-w-sm w-full shadow-xl space-y-4">
            <h4 className="text-base font-serif font-semibold text-[#262B27]">Add Budget Category</h4>
            <p className="text-xs text-[#576059]">
              Create a custom budget division for specialized architectural trades or materials.
            </p>

            <form onSubmit={handleAddCategory} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Category Title</label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Solar PV & Battery Storage"
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5DED2]">
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
                  className="px-3 py-1.5 text-xs text-[#576059] hover:bg-[#FAF8F5] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
                >
                  Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
