import { useState, useMemo } from 'react'
import type { FC, FormEvent } from 'react'
import {
  CreditCard,
  Plus,
  Trash2,
  X,
  Building,
  HardHat,
  Truck,
} from 'lucide-react'
import type { Project } from '../../types/project'
import type {
  FinancialTransaction,
  BudgetAllocation,
  SupplierOrder,
  FinancialSummary,
} from '../../types/finance'
import {
  getStoredTransactions,
  getStoredAllocations,
  getStoredSupplierOrders,
  calculateProjectFinancialSummary,
  addTransaction,
  deleteTransaction,
  addSupplierOrder,
  deleteSupplierOrder,
} from '../../services/financeStorage'
import { formatCurrencyAmount } from '../../data/addressHelper'
import { ConfirmModal } from '../common/ConfirmModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface FinanceScreenProps {
  projects: Project[]
  selectedProjectId?: string | null
  onSelectProject?: (projectId: string) => void
}

type FinanceTab = 'overview' | 'transactions' | 'suppliers' | 'allocations'

export const FinanceScreen: FC<FinanceScreenProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
}) => {
  const [activeTab, setActiveTab] = useState<FinanceTab>('overview')
  const [currentProjectId, setCurrentProjectId] = useState<string>(() => {
    if (selectedProjectId) return selectedProjectId
    return projects[0]?.id || ''
  })

  // Selected Project
  const activeProject = useMemo(() => {
    return projects.find((p) => p.id === currentProjectId) || projects[0] || null
  }, [projects, currentProjectId])

  // Data States
  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() =>
    getStoredTransactions()
  )
  const [allocations, setAllocations] = useState<BudgetAllocation[]>(() =>
    getStoredAllocations()
  )
  const [supplierOrders, setSupplierOrders] = useState<SupplierOrder[]>(() =>
    getStoredSupplierOrders()
  )

  // Modals
  const [showAddTxModal, setShowAddTxModal] = useState(false)
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false)
  const [txToDelete, setTxToDelete] = useState<string | null>(null)
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null)

  useModalScrollLock(showAddTxModal || showAddSupplierModal || txToDelete !== null || orderToDelete !== null)

  // New Transaction Form State
  const txType: FinancialTransaction['transactionType'] = 'expense'
  const [txCategory, setTxCategory] = useState('Contractor')
  const [txAmount, setTxAmount] = useState<number>(0)
  const [txDate, setTxDate] = useState(() => new Date().toISOString().split('T')[0])
  const [txStatus, setTxStatus] = useState<FinancialTransaction['paymentStatus']>('Paid')
  const [txDesc, setTxDesc] = useState('')
  const txRecipientType: FinancialTransaction['recipientType'] = 'contractor'
  const [txRecipientName, setTxRecipientName] = useState('')
  const [txInvoiceRef, setTxInvoiceRef] = useState('')

  // New Supplier Order Form State
  const [supplierName, setSupplierName] = useState('')
  const [materialType, setMaterialType] = useState('Cement')
  const [quantity, setQuantity] = useState<number>(100)
  const [unit, setUnit] = useState('Bags')
  const [unitRate, setUnitRate] = useState<number>(450)
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0])
  const [deliveryStatus, setDeliveryStatus] = useState<SupplierOrder['deliveryStatus']>('Pending')
  const [orderPaymentStatus, setOrderPaymentStatus] = useState<SupplierOrder['paymentStatus']>('Pending')
  const [orderNotes, setOrderNotes] = useState('')

  const reloadData = () => {
    setTransactions(getStoredTransactions())
    setAllocations(getStoredAllocations())
    setSupplierOrders(getStoredSupplierOrders())
  }

  // Derived financial summary calculated purely from actual saved records
  const summary: FinancialSummary = useMemo(() => {
    if (!activeProject) {
      return {
        totalPlannedBudget: 0,
        totalAllocated: 0,
        totalActualExpenditure: 0,
        totalRemaining: 0,
        totalPendingPayments: 0,
        contractorExpenditure: 0,
        labourExpenditure: 0,
        materialExpenditure: 0,
        otherExpenditure: 0,
      }
    }
    return calculateProjectFinancialSummary(activeProject, transactions, allocations)
  }, [activeProject, transactions, allocations])

  // Filtered project records
  const projectTxs = useMemo(() => {
    if (!activeProject) return []
    return transactions.filter((t) => t.projectId === activeProject.id)
  }, [activeProject, transactions])

  const projectOrders = useMemo(() => {
    if (!activeProject) return []
    return supplierOrders.filter((o) => o.projectId === activeProject.id)
  }, [activeProject, supplierOrders])

  const projectAllocations = useMemo(() => {
    if (!activeProject) return []
    return allocations.filter((a) => a.projectId === activeProject.id)
  }, [activeProject, allocations])

  const handleCreateTransaction = (e: FormEvent) => {
    e.preventDefault()
    if (!activeProject || txAmount <= 0 || !txDesc.trim()) return

    addTransaction({
      projectId: activeProject.id,
      projectName: activeProject.name,
      transactionType: txType,
      category: txCategory,
      amount: txAmount,
      currency: activeProject.currency.code || 'INR',
      paymentDate: txDate,
      paymentStatus: txStatus,
      description: txDesc.trim(),
      recipientType: txRecipientType,
      recipientName: txRecipientName.trim() || undefined,
      invoiceRef: txInvoiceRef.trim() || undefined,
    })

    reloadData()
    setShowAddTxModal(false)
    setTxAmount(0)
    setTxDesc('')
    setTxRecipientName('')
    setTxInvoiceRef('')
  }

  const handleCreateSupplierOrder = (e: FormEvent) => {
    e.preventDefault()
    if (!activeProject || quantity <= 0 || unitRate <= 0 || !supplierName.trim()) return

    const totalCost = quantity * unitRate
    addSupplierOrder({
      projectId: activeProject.id,
      supplierName: supplierName.trim(),
      materialType,
      quantity,
      unit,
      unitRate,
      totalCost,
      orderDate,
      deliveryStatus,
      paymentStatus: orderPaymentStatus,
      notes: orderNotes.trim() || undefined,
    })

    // If order was paid, also record in transaction ledger for consistency
    if (orderPaymentStatus === 'Paid') {
      addTransaction({
        projectId: activeProject.id,
        projectName: activeProject.name,
        transactionType: 'expense',
        category: 'Materials & Suppliers',
        amount: totalCost,
        currency: activeProject.currency.code || 'INR',
        paymentDate: orderDate,
        paymentStatus: 'Paid',
        description: `Material Purchase: ${quantity} ${unit} of ${materialType} from ${supplierName}`,
        recipientType: 'supplier',
        recipientName: supplierName.trim(),
      })
    }

    reloadData()
    setShowAddSupplierModal(false)
    setSupplierName('')
    setOrderNotes('')
  }

  const handleDeleteTx = () => {
    if (txToDelete) {
      deleteTransaction(txToDelete)
      reloadData()
      setTxToDelete(null)
    }
  }

  const handleDeleteOrder = () => {
    if (orderToDelete) {
      deleteSupplierOrder(orderToDelete)
      reloadData()
      setOrderToDelete(null)
    }
  }

  const categories = [
    'Contractor',
    'Labour',
    'Materials & Suppliers',
    'Permits & Regulatory Fees',
    'Design & Architecture',
    'Equipment & Machinery',
    'Contingency',
    'Site Preliminaries',
  ]

  const materialTypes = [
    'Cement',
    'Steel / TMT Bars',
    'Sand & Aggregates',
    'Bricks & Blocks',
    'Tiles & Stones',
    'Plumbing Materials',
    'Electrical Wires & Fittings',
    'Paints & Primers',
    'Ready-Mix Concrete',
    'Wood & Timber',
    'Other Materials',
  ]

  return (
    <div className="space-y-6">
      {/* Under Development Status Notice */}
      <div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-2 h-2 rounded-full bg-neutral-400 mt-1.5 shrink-0" />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-neutral-900">Module Under Development</span>
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-700">Preview</span>
          </div>
          <p className="text-xs text-neutral-500 leading-relaxed max-w-3xl">
            The dedicated financial ledger and automated material procurement pipeline are under development for future release. Core MVP workflows (architectural brief creation, tender comparison, and milestone schedules) are active.
          </p>
        </div>
      </div>

      {/* Top Banner & Project Selector */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                Finance & Accounting
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                Calculated from Verified Records
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              Financial Management
            </h1>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl leading-relaxed">
              Track project budget envelopes, contractor milestones, labour wage disbursements, and material procurements.
            </p>
          </div>

          {/* Project Switcher Dropdown */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-neutral-500">Project:</span>
            <select
              value={currentProjectId}
              onChange={(e) => {
                setCurrentProjectId(e.target.value)
                if (onSelectProject) onSelectProject(e.target.value)
              }}
              className="px-3 py-1.5 bg-white border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isSampleData ? '(Demo)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 5 High-Level Calculated KPIs */}
        <div className="pt-6 grid grid-cols-2 md:grid-cols-5 gap-3">
          {/* Planned Budget */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block mb-1">
              Planned Budget
            </span>
            <span className="text-base font-bold text-neutral-900 font-mono">
              {formatCurrencyAmount(summary.totalPlannedBudget, activeProject?.currency.code || 'INR')}
            </span>
          </div>

          {/* Allocated Budget */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block mb-1">
              Allocated Budget
            </span>
            <span className="text-base font-bold text-neutral-900 font-mono">
              {formatCurrencyAmount(summary.totalAllocated, activeProject?.currency.code || 'INR')}
            </span>
          </div>

          {/* Actual Expenditure */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block mb-1">
              Actual Paid Out
            </span>
            <span className="text-base font-bold text-neutral-900 font-mono">
              {formatCurrencyAmount(summary.totalActualExpenditure, activeProject?.currency.code || 'INR')}
            </span>
          </div>

          {/* Remaining Budget */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block mb-1">
              Remaining Funds
            </span>
            <span className="text-base font-bold text-neutral-900 font-mono">
              {formatCurrencyAmount(summary.totalRemaining, activeProject?.currency.code || 'INR')}
            </span>
          </div>

          {/* Pending Commitments */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 col-span-2 md:col-span-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block mb-1">
              Pending Invoices
            </span>
            <span className="text-base font-bold text-neutral-700 font-mono">
              {formatCurrencyAmount(summary.totalPendingPayments, activeProject?.currency.code || 'INR')}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="pt-6 border-t border-neutral-200 mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'transactions'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Transactions ({projectTxs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('suppliers')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'suppliers'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Materials ({projectOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('allocations')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'allocations'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Allocations ({projectAllocations.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddSupplierModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5 text-neutral-500" />
              <span>Log Materials Order</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddTxModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Transaction</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: OVERVIEW & BREAKDOWN */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Expenditure Breakdown by Category */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8">
            <h3 className="text-base font-bold text-neutral-900 mb-4">
              Expenditure by Construction Stream
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Contractor</span>
                  <Building className="w-3.5 h-3.5 text-neutral-400" />
                </div>
                <span className="text-lg font-bold text-neutral-900 font-mono block">
                  {formatCurrencyAmount(summary.contractorExpenditure, activeProject?.currency.code || 'INR')}
                </span>
                <span className="text-[11px] text-neutral-500 mt-1 block">
                  Turnkey framing & civil works
                </span>
              </div>

              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Materials</span>
                  <Truck className="w-3.5 h-3.5 text-neutral-400" />
                </div>
                <span className="text-lg font-bold text-neutral-900 font-mono block">
                  {formatCurrencyAmount(summary.materialExpenditure, activeProject?.currency.code || 'INR')}
                </span>
                <span className="text-[11px] text-neutral-500 mt-1 block">
                  Steel, cement, bricks, plumbing
                </span>
              </div>

              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Labour</span>
                  <HardHat className="w-3.5 h-3.5 text-neutral-400" />
                </div>
                <span className="text-lg font-bold text-neutral-900 font-mono block">
                  {formatCurrencyAmount(summary.labourExpenditure, activeProject?.currency.code || 'INR')}
                </span>
                <span className="text-[11px] text-neutral-500 mt-1 block">
                  Trade wages & disbursements
                </span>
              </div>

              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Permits & Others</span>
                  <CreditCard className="w-3.5 h-3.5 text-neutral-400" />
                </div>
                <span className="text-lg font-bold text-neutral-900 font-mono block">
                  {formatCurrencyAmount(summary.otherExpenditure, activeProject?.currency.code || 'INR')}
                </span>
                <span className="text-[11px] text-neutral-500 mt-1 block">
                  Architecture, sanctions, contingency
                </span>
              </div>
            </div>
          </div>

          {/* Recent 5 Transactions Snapshot */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-neutral-900">Recent Transactions</h3>
              <button
                type="button"
                onClick={() => setActiveTab('transactions')}
                className="text-xs font-semibold text-neutral-900 hover:underline cursor-pointer"
              >
                View Complete Ledger &rarr;
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 font-medium">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3">Recipient</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-neutral-900">
                  {projectTxs.slice(0, 5).map((tx) => (
                    <tr key={tx.id} className="hover:bg-neutral-50/50">
                      <td className="py-2.5 px-3 font-mono text-neutral-500 whitespace-nowrap">{tx.paymentDate}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-[10px] font-medium">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium max-w-xs truncate">{tx.description}</td>
                      <td className="py-2.5 px-3 text-neutral-500">{tx.recipientName || '—'}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap">
                        {formatCurrencyAmount(tx.amount, activeProject?.currency.code || 'INR')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                            tx.paymentStatus === 'Paid'
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                          }`}
                        >
                          {tx.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSACTIONS LEDGER */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-neutral-900">Financial Transactions Ledger</h3>
              <p className="text-xs text-neutral-500">
                Complete audit trail of expenditures, milestones, and material invoices.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddTxModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Transaction</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-neutral-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 font-medium">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3">Recipient</th>
                  <th className="py-2.5 px-3">Invoice Ref</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-neutral-900">
                {projectTxs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-neutral-500">
                      No transactions recorded for this project yet.
                    </td>
                  </tr>
                ) : (
                  projectTxs.map((tx) => (
                    <tr key={tx.id} className="hover:bg-neutral-50/50">
                      <td className="py-2.5 px-3 font-mono text-neutral-500 whitespace-nowrap">{tx.paymentDate}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-[10px] font-medium">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium max-w-xs">{tx.description}</td>
                      <td className="py-2.5 px-3 text-neutral-500">{tx.recipientName || '—'}</td>
                      <td className="py-2.5 px-3 font-mono text-[10px] text-neutral-500">{tx.invoiceRef || '—'}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap">
                        {formatCurrencyAmount(tx.amount, activeProject?.currency.code || 'INR')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                            tx.paymentStatus === 'Paid'
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                          }`}
                        >
                          {tx.paymentStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setTxToDelete(tx.id)}
                          className="p-1 text-neutral-400 hover:text-red-600 rounded-lg cursor-pointer"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MATERIAL PURCHASES */}
      {activeTab === 'suppliers' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-neutral-900">Supplier Procurement</h3>
              <p className="text-xs text-neutral-500">
                Bulk material orders for cement, steel, masonry blocks, and fittings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSupplierModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Material Order</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-neutral-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 font-medium">
                <tr>
                  <th className="py-2.5 px-3">Order Date</th>
                  <th className="py-2.5 px-3">Material</th>
                  <th className="py-2.5 px-3">Supplier</th>
                  <th className="py-2.5 px-3 text-right">Quantity</th>
                  <th className="py-2.5 px-3 text-right">Unit Rate</th>
                  <th className="py-2.5 px-3 text-right">Total Cost</th>
                  <th className="py-2.5 px-3 text-center">Delivery</th>
                  <th className="py-2.5 px-3 text-center">Payment</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-neutral-900">
                {projectOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-neutral-500">
                      No supplier orders recorded for this project yet.
                    </td>
                  </tr>
                ) : (
                  projectOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-neutral-50/50">
                      <td className="py-2.5 px-3 font-mono text-neutral-500">{ord.orderDate}</td>
                      <td className="py-2.5 px-3 font-semibold">{ord.materialType}</td>
                      <td className="py-2.5 px-3 text-neutral-500">{ord.supplierName}</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {ord.quantity} {ord.unit}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatCurrencyAmount(ord.unitRate, activeProject?.currency.code || 'INR')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold">
                        {formatCurrencyAmount(ord.totalCost, activeProject?.currency.code || 'INR')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                            ord.deliveryStatus === 'Delivered'
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                          }`}
                        >
                          {ord.deliveryStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                            ord.paymentStatus === 'Paid'
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setOrderToDelete(ord.id)}
                          className="p-1 text-neutral-400 hover:text-red-600 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: BUDGET ALLOCATIONS */}
      {activeTab === 'allocations' && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
          <div>
            <h3 className="text-base font-bold text-neutral-900">Category-wise Budget Allocations</h3>
            <p className="text-xs text-neutral-500">
              Target financial envelopes configured for individual construction stages.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projectAllocations.map((alloc) => {
              // Calculate actual spent in this category
              const spent = projectTxs
                .filter((t) => t.category.toLowerCase().includes(alloc.categoryName.toLowerCase().slice(0, 5)))
                .reduce((acc, t) => acc + (t.paymentStatus === 'Paid' ? t.amount : 0), 0)
              const remaining = Math.max(0, alloc.allocatedAmount - spent)
              const percent = alloc.allocatedAmount > 0 ? Math.min(100, Math.round((spent / alloc.allocatedAmount) * 100)) : 0

              return (
                <div key={alloc.id} className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-neutral-900 text-xs">{alloc.categoryName}</h4>
                    <span className="text-[11px] font-mono font-bold text-neutral-900">{percent}% Spent</span>
                  </div>

                  <div className="w-full h-1.5 bg-neutral-200 rounded-full overflow-hidden">
                    <div className="h-full bg-neutral-900 rounded-full" style={{ width: `${percent}%` }} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-neutral-500 block text-[10px]">Allocated:</span>
                      <strong className="text-neutral-900 font-mono">
                        {formatCurrencyAmount(alloc.allocatedAmount, activeProject?.currency.code || 'INR')}
                      </strong>
                    </div>
                    <div className="text-right">
                      <span className="text-neutral-500 block text-[10px]">Remaining:</span>
                      <strong className="text-neutral-900 font-mono">
                        {formatCurrencyAmount(remaining, activeProject?.currency.code || 'INR')}
                      </strong>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Record Transaction Modal */}
      {showAddTxModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setShowAddTxModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full shadow-2xl overflow-hidden my-8"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-neutral-200">
              <h3 className="text-base font-bold text-neutral-900">Record Transaction</h3>
              <button
                type="button"
                onClick={() => setShowAddTxModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Amount ({activeProject?.currency.symbol || '₹'}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={txAmount}
                    onChange={(e) => setTxAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-bold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Milestone 2 column casting stage advance"
                  value={txDesc}
                  onChange={(e) => setTxDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Recipient / Payee
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BuildCraft Civil Solutions"
                    value={txRecipientName}
                    onChange={(e) => setTxRecipientName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Invoice Ref
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. INV-2026-99"
                    value={txInvoiceRef}
                    onChange={(e) => setTxInvoiceRef(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Status
                  </label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value as FinancialTransaction['paymentStatus'])}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending / Approved</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAddTxModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                >
                  Save Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Material Order Modal */}
      {showAddSupplierModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setShowAddSupplierModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full shadow-2xl overflow-hidden my-8"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-neutral-200">
              <h3 className="text-base font-bold text-neutral-900">Log Material Purchase</h3>
              <button
                type="button"
                onClick={() => setShowAddSupplierModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplierOrder} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Supplier / Vendor *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Steels & Alloys Ltd."
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Material Type *
                  </label>
                  <select
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    {materialTypes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 font-mono focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Unit Rate ({activeProject?.currency.symbol || '₹'}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={unitRate}
                    onChange={(e) => setUnitRate(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 font-mono focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 flex items-center justify-between text-xs">
                <span className="text-neutral-500">Total:</span>
                <span className="font-bold text-neutral-900 font-mono text-sm">
                  {formatCurrencyAmount(quantity * unitRate, activeProject?.currency.code || 'INR')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Order Date
                  </label>
                  <input
                    type="date"
                    required
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Delivery Status
                  </label>
                  <select
                    value={deliveryStatus}
                    onChange={(e) => setDeliveryStatus(e.target.value as SupplierOrder['deliveryStatus'])}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Payment Status
                  </label>
                  <select
                    value={orderPaymentStatus}
                    onChange={(e) => setOrderPaymentStatus(e.target.value as SupplierOrder['paymentStatus'])}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    <option value="Paid">Paid in Full</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAddSupplierModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                >
                  Record Procurement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Tx Confirmation */}
      <ConfirmModal
        isOpen={txToDelete !== null}
        title="Delete Transaction Record"
        message="Are you sure you want to delete this recorded transaction? Financial totals will re-calculate dynamically."
        confirmText="Delete Record"
        isDestructive
        onConfirm={handleDeleteTx}
        onCancel={() => setTxToDelete(null)}
      />

      {/* Delete Order Confirmation */}
      <ConfirmModal
        isOpen={orderToDelete !== null}
        title="Delete Material Order"
        message="Are you sure you want to delete this supplier procurement order?"
        confirmText="Delete Order"
        isDestructive
        onConfirm={handleDeleteOrder}
        onCancel={() => setOrderToDelete(null)}
      />
    </div>
  )
}
