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
import { ConfirmModal } from '../common/ConfirmModal'
import { InfoButton } from '../common/InfoButton'
import { PLANNING_GUIDANCE } from '../../data/planningGuidance'
import { useModalScrollLock } from '../../utils/modalScrollLock'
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
  const [targetBudget, setTargetBudget] = useState<number | ''>(
    typeof project.targetBudget === 'number' && project.targetBudget > 0
      ? project.targetBudget
      : ''
  )
  const [isEditingTarget, setIsEditingTarget] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('All')

  // Modals
  const [showAddLineModal, setShowAddLineModal] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<BudgetCategory | null>(null)
  const [categoryNameInput, setCategoryNameInput] = useState('')
  const [editingItem, setEditingItem] = useState<BudgetLineItem | null>(null)

  // Confirmation Modals State
  const [showLineDiscardConfirm, setShowLineDiscardConfirm] = useState(false)
  const [showCategoryDiscardConfirm, setShowCategoryDiscardConfirm] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<string | null>(null)
  const [categoryToDelete, setCategoryToDelete] = useState<BudgetCategory | null>(null)

  // Modal scroll lock
  useModalScrollLock(showAddLineModal || showCategoryModal)

  // New/Edit Line Item Form State
  const categories = project.budgetCategories || []
  const lineItems = project.budgetLineItems || []

  const [lineItemCategory, setLineItemCategory] = useState(
    categories[0]?.id || ''
  )
  const [lineItemName, setLineItemName] = useState('')
  const [lineItemPlanned, setLineItemPlanned] = useState<number | ''>('')
  const [lineItemEstimated, setLineItemEstimated] = useState<number | ''>('')
  const [lineItemActual, setLineItemActual] = useState<number | ''>('')
  const [lineItemStatus, setLineItemStatus] = useState<BudgetLineItem['status']>('Pending')
  const [lineItemNotes, setLineItemNotes] = useState('')

  // Calculated Metrics
  const hasTargetBudget = typeof targetBudget === 'number' && targetBudget > 0
  const numericTargetBudget = hasTargetBudget ? Number(targetBudget) : 0
  const totalPlanned = lineItems.reduce((acc, i) => acc + (i.plannedAllocation || 0), 0)
  const totalEstimated = lineItems.reduce((acc, i) => acc + (i.estimatedCost || 0), 0)
  const totalActual = lineItems.reduce((acc, i) => acc + (i.actualExpense || 0), 0)
  const remainingBudget = hasTargetBudget ? numericTargetBudget - totalActual : 0
  const unallocatedBudget = hasTargetBudget ? numericTargetBudget - totalPlanned : 0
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
    const updatedVal = targetBudget !== '' && Number(targetBudget) > 0 ? Number(targetBudget) : undefined
    onUpdateProject({
      ...project,
      targetBudget: updatedVal,
      updatedAt: new Date().toISOString().split('T')[0],
    })
    setIsEditingTarget(false)
  }

  // -------------------------------------------------------------
  // Category Handlers
  // -------------------------------------------------------------
  const openAddCategory = () => {
    setEditingCategory(null)
    setCategoryNameInput('')
    setShowCategoryModal(true)
  }

  const openEditCategory = (cat: BudgetCategory) => {
    setEditingCategory(cat)
    setCategoryNameInput(cat.name)
    setShowCategoryModal(true)
  }

  const isCategoryDirty = () => {
    if (!editingCategory) {
      return Boolean(categoryNameInput.trim())
    }
    return categoryNameInput.trim() !== editingCategory.name
  }

  const handleCloseCategoryModal = () => {
    if (isCategoryDirty()) {
      setShowCategoryDiscardConfirm(true)
    } else {
      setShowCategoryModal(false)
      setEditingCategory(null)
    }
  }

  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault()
    if (!categoryNameInput.trim()) return

    if (editingCategory) {
      const updatedCategories = categories.map((c) =>
        c.id === editingCategory.id ? { ...c, name: categoryNameInput.trim() } : c
      )
      const updatedLineItems = lineItems.map((item) =>
        item.categoryId === editingCategory.id
          ? { ...item, categoryName: categoryNameInput.trim() }
          : item
      )
      onUpdateProject({
        ...project,
        budgetCategories: updatedCategories,
        budgetLineItems: updatedLineItems,
        updatedAt: new Date().toISOString().split('T')[0],
      })
    } else {
      const newCat: BudgetCategory = {
        id: `cat-custom-${Date.now()}`,
        name: categoryNameInput.trim(),
        isCustom: true,
      }
      onUpdateProject({
        ...project,
        budgetCategories: [...categories, newCat],
        updatedAt: new Date().toISOString().split('T')[0],
      })
    }

    setCategoryNameInput('')
    setShowCategoryModal(false)
    setEditingCategory(null)
  }

  const handleConfirmDeleteCategory = () => {
    if (!categoryToDelete) return
    const catId = categoryToDelete.id
    const updatedCategories = categories.filter((c) => c.id !== catId)
    const updatedLineItems = lineItems.filter((i) => i.categoryId !== catId)

    if (filterCategory === catId) {
      setFilterCategory('All')
    }

    onUpdateProject({
      ...project,
      budgetCategories: updatedCategories,
      budgetLineItems: updatedLineItems,
      spentBudget: updatedLineItems.reduce((acc, i) => acc + (i.actualExpense || 0), 0),
      updatedAt: new Date().toISOString().split('T')[0],
    })
    setCategoryToDelete(null)
  }

  // -------------------------------------------------------------
  // Line Item Handlers
  // -------------------------------------------------------------
  const openAddLineItem = () => {
    setEditingItem(null)
    setLineItemCategory(categories[0]?.id || '')
    setLineItemName('')
    setLineItemPlanned('')
    setLineItemEstimated('')
    setLineItemActual('')
    setLineItemStatus('Pending')
    setLineItemNotes('')
    setShowAddLineModal(true)
  }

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

  const isLineItemDirty = () => {
    if (!editingItem) {
      return Boolean(
        lineItemName.trim() ||
        lineItemPlanned !== '' ||
        lineItemEstimated !== '' ||
        lineItemActual !== '' ||
        lineItemNotes.trim()
      )
    }
    return (
      lineItemName.trim() !== editingItem.name ||
      lineItemCategory !== editingItem.categoryId ||
      lineItemPlanned !== editingItem.plannedAllocation ||
      lineItemEstimated !== editingItem.estimatedCost ||
      lineItemActual !== editingItem.actualExpense ||
      lineItemStatus !== editingItem.status ||
      lineItemNotes.trim() !== (editingItem.notes || '')
    )
  }

  const handleCloseLineItemModal = () => {
    if (isLineItemDirty()) {
      setShowLineDiscardConfirm(true)
    } else {
      setShowAddLineModal(false)
      setEditingItem(null)
    }
  }

  const handleSaveLineItem = (e: FormEvent) => {
    e.preventDefault()
    if (!lineItemName.trim()) return

    const selectedCat = categories.find((c) => c.id === lineItemCategory)
    const categoryName = selectedCat ? selectedCat.name : 'General'

    if (editingItem) {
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

    setEditingItem(null)
    setLineItemName('')
    setLineItemPlanned('')
    setLineItemEstimated('')
    setLineItemActual('')
    setLineItemNotes('')
    setShowAddLineModal(false)
  }

  const handleConfirmDeleteLineItem = () => {
    if (!itemToDelete) return
    const updated = lineItems.filter((i) => i.id !== itemToDelete)
    onUpdateProject({
      ...project,
      budgetLineItems: updated,
      spentBudget: updated.reduce((acc, i) => acc + i.actualExpense, 0),
      updatedAt: new Date().toISOString().split('T')[0],
    })
    setItemToDelete(null)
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
  const selectedCategoryObj = categories.find((c) => c.id === filterCategory)

  return (
    <div className="space-y-7">
      {/* Top Controls: Currency & Target Budget */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
            Capital Governance & Project Treasury
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#24211F]">
            Budget Architecture & Expense Ledger
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Selector */}
          <div className="flex items-center gap-2 text-xs sm:text-[13px]">
            <span className="text-[#716A64] font-semibold">Currency:</span>
            <select
              value={selectedCurrency.code}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="px-3 py-2 text-xs sm:text-[13px] font-bold bg-[#F6F3EE] border border-[#E5DDD5] rounded-xl text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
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
            onClick={openAddLineItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-[13px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Line Item</span>
          </button>

          <button
            type="button"
            onClick={openAddCategory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-[#24211F] bg-white hover:bg-[#F6F3EE] border border-[#E5DDD5] rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C65D36]" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Currency Switch Warning Notice */}
      {showCurrencyWarning && (
        <div className="p-4 rounded-xl bg-[#F6E7DF]/70 border border-[#F6E7DF] flex items-start justify-between gap-3 text-xs sm:text-[13px] text-[#A94A2B]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#C65D36] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Currency Notice:</strong> Changing the display currency formats existing values using{' '}
              <strong>{selectedCurrency.code} ({selectedCurrency.symbol})</strong>.
              Numerical amounts are not converted with live foreign-exchange rates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCurrencyWarning(false)}
            className="text-[#A94A2B] hover:text-[#24211F] cursor-pointer"
          >
            <Check className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Budget KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Target Budget */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-xs">
          <div className="flex items-center justify-between text-neutral-400">
            <div className="flex items-center gap-1.5">
              <span className="text-xs uppercase tracking-wider font-bold text-[#716A64]">Target Budget</span>
              <InfoButton guidance={PLANNING_GUIDANCE.targetBudget} />
            </div>
            <button
              type="button"
              onClick={() => setIsEditingTarget(!isEditingTarget)}
              className="text-[#C65D36] hover:text-[#A94A2B] text-xs font-bold cursor-pointer"
            >
              {isEditingTarget ? 'Close' : hasTargetBudget ? 'Adjust' : 'Set Budget'}
            </button>
          </div>

          {isEditingTarget ? (
            <div className="mt-2.5 flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                step={50000}
                placeholder="Enter target budget"
                value={targetBudget}
                onChange={(e) => setTargetBudget(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#F6F3EE] border border-[#E5DDD5] rounded-lg"
              />
              <button
                type="button"
                onClick={handleSaveTargetBudget}
                className="px-3 py-1.5 text-xs bg-[#C65D36] text-white rounded-lg font-bold cursor-pointer"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`text-xl sm:text-2xl font-extrabold ${hasTargetBudget ? 'text-[#24211F]' : 'text-[#716A64]'}`}>
                {hasTargetBudget ? fmt(numericTargetBudget) : 'Not set'}
              </span>
              <span className="text-xs text-[#716A64] font-mono font-medium">
                {hasTargetBudget ? '100% Target' : 'Optional'}
              </span>
            </div>
          )}
        </div>

        {/* Card 2: Planned Allocation */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-xs">
          <span className="text-xs uppercase tracking-wider font-bold text-[#716A64] block">
            Planned Allocations
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-extrabold text-[#24211F]">{fmt(totalPlanned)}</span>
            <span className="text-xs text-[#C65D36] font-mono font-bold">
              {hasTargetBudget && numericTargetBudget > 0
                ? `${Math.round((totalPlanned / numericTargetBudget) * 100)}% of Cap`
                : 'No target set'}
            </span>
          </div>
          <span className="text-xs text-[#716A64] block mt-1.5">
            Unallocated: <strong className="text-[#24211F] font-mono">{hasTargetBudget ? fmt(unallocatedBudget) : '—'}</strong>
          </span>
        </div>

        {/* Card 3: Estimated Expenses */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-xs">
          <span className="text-xs uppercase tracking-wider font-bold text-[#716A64] block">
            Contractor Estimates
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-extrabold text-[#24211F]">{fmt(totalEstimated)}</span>
            <span className={`text-xs font-mono font-bold ${budgetVariance > 0 ? 'text-amber-700' : 'text-[#C65D36]'}`}>
              {budgetVariance > 0 ? `+${fmt(budgetVariance)}` : fmt(budgetVariance)}
            </span>
          </div>
          <span className="text-xs text-[#716A64] block mt-1.5">
            Variance vs Planned Allocation
          </span>
        </div>

        {/* Card 4: Actual Disbursed / Remaining */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5DDD5] shadow-xs">
          <span className="text-xs uppercase tracking-wider font-bold text-[#716A64] block">
            Actual Paid / Disbursed
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl sm:text-2xl font-extrabold text-[#C65D36]">{fmt(totalActual)}</span>
            <span className="text-xs text-[#C65D36] bg-[#F6E7DF] px-2 py-0.5 rounded-full font-bold border border-[#F6E7DF]">
              {hasTargetBudget && numericTargetBudget > 0
                ? `${Math.round((totalActual / numericTargetBudget) * 100)}% Settled`
                : 'Ledger active'}
            </span>
          </div>
          <span className="text-xs text-[#716A64] block mt-1.5">
            Remaining Funds: <strong className="text-[#24211F] font-mono">{hasTargetBudget ? fmt(remainingBudget) : '—'}</strong>
          </span>
        </div>
      </div>

      {/* Toolbar: Category Filter, Category Actions & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search line items, categories, or notes..."
            className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs sm:text-[13px] font-semibold text-[#716A64] shrink-0">Filter Category:</span>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-medium"
          >
            <option value="All">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Category Actions when a specific category is selected */}
          {filterCategory !== 'All' && selectedCategoryObj && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openEditCategory(selectedCategoryObj)}
                className="px-2.5 py-2 text-xs font-semibold text-[#24211F] hover:bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] transition-colors flex items-center gap-1 cursor-pointer"
                title="Rename category"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#C65D36]" />
                <span className="hidden sm:inline">Rename</span>
              </button>
              <button
                type="button"
                onClick={() => setCategoryToDelete(selectedCategoryObj)}
                className="p-2 text-xs text-red-600 hover:bg-red-50 rounded-xl border border-red-200 transition-colors cursor-pointer"
                title="Delete category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Budget Items Table */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] flex items-center justify-between">
          <span className="text-sm font-bold text-[#24211F]">
            Line Items ({filteredLineItems.length})
          </span>
          <span className="text-xs text-[#716A64] font-semibold">
            Total Line Program: <span className="font-mono text-[#24211F]">{fmt(totalPlanned)}</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-[13px]">
            <thead className="bg-[#F6F3EE]/60 border-b border-[#E5DDD5] text-xs uppercase font-bold text-[#716A64] tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Line Item & Category</th>
                <th className="py-3.5 px-5 text-right">Planned ({selectedCurrency.symbol})</th>
                <th className="py-3.5 px-5 text-right">Estimated ({selectedCurrency.symbol})</th>
                <th className="py-3.5 px-5 text-right">Actual Paid ({selectedCurrency.symbol})</th>
                <th className="py-3.5 px-5 text-center">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DDD5]/70">
              {filteredLineItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-neutral-400">
                    No budget line items match your criteria. Click &quot;Add Line Item&quot; to record planned or actual construction expenses.
                  </td>
                </tr>
              ) : (
                filteredLineItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F6F3EE]/50 transition-colors group">
                    <td className="py-4 px-5">
                      <span className="font-bold text-[#24211F] block text-sm">{item.name}</span>
                      <span className="text-xs text-[#716A64] block mt-0.5">{item.categoryName}</span>
                      {item.notes && (
                        <p className="text-xs text-neutral-400 italic mt-0.5">{item.notes}</p>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-semibold text-[#24211F]">
                      {fmt(item.plannedAllocation)}
                    </td>
                    <td className="py-4 px-5 text-right font-mono text-[#716A64]">
                      {fmt(item.estimatedCost)}
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-bold text-[#C65D36]">
                      {fmt(item.actualExpense)}
                    </td>
                    <td className="py-4 px-5 text-center">
                      <span
                        className={`inline-block text-xs px-2.5 py-1 rounded-full font-bold border ${
                          item.status === 'Paid'
                            ? 'bg-[#F6E7DF] text-[#C65D36] border-[#F6E7DF]'
                            : item.status === 'Committed'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-[#716A64] hover:text-[#C65D36] rounded-lg hover:bg-[#F6E7DF] transition-colors cursor-pointer"
                          title="Edit line item"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemToDelete(item.id)}
                          className="p-1.5 text-neutral-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete line item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-[#F6F3EE] font-bold border-t border-[#E5DDD5]">
              <tr>
                <td className="py-4 px-5 text-[#24211F]">Total Programmed Ledger</td>
                <td className="py-4 px-5 text-right font-mono text-[#24211F]">{fmt(totalPlanned)}</td>
                <td className="py-4 px-5 text-right font-mono text-[#716A64]">{fmt(totalEstimated)}</td>
                <td className="py-4 px-5 text-right font-mono text-[#C65D36] font-extrabold">{fmt(totalActual)}</td>
                <td className="py-4 px-5"></td>
                <td className="py-4 px-5"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Add / Edit Line Item Modal */}
      {showAddLineModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain"
          onClick={handleCloseLineItemModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-md w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0">
              <h4 className="text-lg font-bold text-[#24211F]">
                {editingItem ? 'Edit Budget Line Item' : 'Add Budget Line Item'}
              </h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                Record planned allocations, contractor quotes, or actual payments.
              </p>
            </div>

            <form onSubmit={handleSaveLineItem} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs overscroll-contain">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Category <span className="text-[#C65D36]">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.budgetCategory} />
                </div>
                <select
                  value={lineItemCategory}
                  onChange={(e) => setLineItemCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Item / Scope Description <span className="text-[#C65D36]">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.budgetLineItem} />
                </div>
                <input
                  type="text"
                  required
                  value={lineItemName}
                  onChange={(e) => setLineItemName(e.target.value)}
                  placeholder="e.g. Raft Foundation RCC & Plinth Masonry"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#716A64] font-semibold mb-1">
                    Planned ({selectedCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={lineItemPlanned}
                    onChange={(e) => setLineItemPlanned(e.target.value ? Number(e.target.value) : '')}
                    placeholder="0"
                    className="w-full px-3 py-2 font-mono bg-white border border-[#E5DDD5] rounded-lg text-xs sm:text-sm text-[#24211F]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#716A64] font-semibold mb-1">
                    Estimated ({selectedCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={lineItemEstimated}
                    onChange={(e) => setLineItemEstimated(e.target.value ? Number(e.target.value) : '')}
                    placeholder="0"
                    className="w-full px-3 py-2 font-mono bg-white border border-[#E5DDD5] rounded-lg text-xs sm:text-sm text-[#24211F]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#716A64] font-semibold mb-1">
                    Actual ({selectedCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={lineItemActual}
                    onChange={(e) => setLineItemActual(e.target.value ? Number(e.target.value) : '')}
                    placeholder="0"
                    className="w-full px-3 py-2 font-mono bg-white border border-[#E5DDD5] rounded-lg text-xs sm:text-sm text-[#24211F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">Payment Status</label>
                <select
                  value={lineItemStatus}
                  onChange={(e) => setLineItemStatus(e.target.value as BudgetLineItem['status'])}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                >
                  <option value="Pending">Pending (Uncommitted allocation)</option>
                  <option value="Committed">Committed (Contract / Purchase Order Signed)</option>
                  <option value="Paid">Paid / Settled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">Notes / Trade Remarks</label>
                <textarea
                  rows={2}
                  value={lineItemNotes}
                  onChange={(e) => setLineItemNotes(e.target.value)}
                  placeholder="e.g. Quotation includes RMC Grade M25 and testing reports."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseLineItemModal}
                  className="px-4 py-2 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {editingItem ? 'Save Changes' : 'Save Line Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {showCategoryModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain"
          onClick={handleCloseCategoryModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] p-6 max-w-sm w-full shadow-2xl space-y-4 overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <h4 className="text-lg font-bold text-[#24211F]">
              {editingCategory ? 'Rename Budget Category' : 'Add Budget Category'}
            </h4>
            <p className="text-xs text-[#716A64]">
              {editingCategory
                ? 'Update the title of this budget division.'
                : 'Create a custom budget division for specialized architectural trades or materials.'}
            </p>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Category Title <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.budgetCategory} />
                </div>
                <input
                  type="text"
                  required
                  value={categoryNameInput}
                  onChange={(e) => setCategoryNameInput(e.target.value)}
                  placeholder="e.g. Solar PV & Battery Storage"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseCategoryModal}
                  className="px-4 py-2 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {editingCategory ? 'Save Name' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Warning for Line Item */}
      <ConfirmModal
        isOpen={showLineDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified budget line item details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={() => {
          setShowLineDiscardConfirm(false)
          setShowAddLineModal(false)
          setEditingItem(null)
        }}
        onCancel={() => setShowLineDiscardConfirm(false)}
      />

      {/* Discard Warning for Category */}
      <ConfirmModal
        isOpen={showCategoryDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have entered category details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={() => {
          setShowCategoryDiscardConfirm(false)
          setShowCategoryModal(false)
          setEditingCategory(null)
        }}
        onCancel={() => setShowCategoryDiscardConfirm(false)}
      />

      {/* Delete Confirmation for Line Item */}
      <ConfirmModal
        isOpen={itemToDelete !== null}
        title="Delete Line Item?"
        message="Are you sure you want to remove this budget line item from the ledger? This action cannot be undone."
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteLineItem}
        onCancel={() => setItemToDelete(null)}
      />

      {/* Delete Confirmation for Category */}
      <ConfirmModal
        isOpen={categoryToDelete !== null}
        title="Delete Category?"
        message={`Are you sure you want to delete "${categoryToDelete?.name || 'this category'}" and all line items associated with it? This action cannot be undone.`}
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => setCategoryToDelete(null)}
      />
    </div>
  )
}
