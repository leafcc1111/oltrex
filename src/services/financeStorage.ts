/**
 * OLTREX — Dedicated Financial Management Service
 * Manages project-specific budget allocations, contractor expenditures, labour wages,
 * supplier/material procurement, and verified financial transactions ledger.
 * All totals are calculated dynamically from actual records.
 */

import type {
  BudgetAllocation,
  FinancialTransaction,
  SupplierOrder,
  FinancialSummary,
} from '../types/finance'
import type { Project, LabourPayment } from '../types/project'

const TRANSACTIONS_STORAGE_KEY = 'oltrex_finance_transactions_v1'
const ALLOCATIONS_STORAGE_KEY = 'oltrex_finance_allocations_v1'
const SUPPLIER_ORDERS_STORAGE_KEY = 'oltrex_finance_supplier_orders_v1'
const LABOUR_PAYMENTS_STORAGE_KEY = 'oltrex_finance_labour_payments_v1'

// Pre-seeded verified transactions for Demo Project
export const SAMPLE_TRANSACTIONS: FinancialTransaction[] = [
  {
    id: 'tx-demo-1',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    transactionType: 'expense',
    category: 'Contractor',
    amount: 1750000,
    currency: 'INR',
    paymentDate: '2026-04-18',
    paymentStatus: 'Paid',
    description: 'Contractor initial mobilization advance (10% of accepted contract)',
    recipientType: 'contractor',
    recipientName: 'BuildCraft Civil Solutions',
    linkedContractorId: 'demo-contractor-profile',
    invoiceRef: 'INV-BC-2026-01',
    createdAt: '2026-04-18T10:00:00.000Z',
  },
  {
    id: 'tx-demo-2',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    transactionType: 'expense',
    category: 'Materials & Suppliers',
    amount: 840000,
    currency: 'INR',
    paymentDate: '2026-05-02',
    paymentStatus: 'Paid',
    description: 'Tata Tiscon Fe550D TMT Rebar (14 Tonnes consignment)',
    recipientType: 'supplier',
    recipientName: 'Apex Steels & Alloys Ltd.',
    invoiceRef: 'STEEL-APX-8821',
    createdAt: '2026-05-02T11:30:00.000Z',
  },
  {
    id: 'tx-demo-3',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    transactionType: 'expense',
    category: 'Materials & Suppliers',
    amount: 420000,
    currency: 'INR',
    paymentDate: '2026-05-15',
    paymentStatus: 'Paid',
    description: 'UltraTech OPC 53 Grade Cement (800 Bags batch delivery)',
    recipientType: 'supplier',
    recipientName: 'Deccan Building Materials',
    invoiceRef: 'CEM-DEC-4019',
    createdAt: '2026-05-15T09:00:00.000Z',
  },
  {
    id: 'tx-demo-4',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    transactionType: 'expense',
    category: 'Contractor',
    amount: 2850000,
    currency: 'INR',
    paymentDate: '2026-06-10',
    paymentStatus: 'Paid',
    description: 'Milestone 1 Payment: Substructure footings, column necks & plinth tie-beam certified by structural engineer',
    recipientType: 'contractor',
    recipientName: 'BuildCraft Civil Solutions',
    linkedContractorId: 'demo-contractor-profile',
    invoiceRef: 'INV-BC-2026-02',
    createdAt: '2026-06-10T14:00:00.000Z',
  },
  {
    id: 'tx-demo-5',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    transactionType: 'expense',
    category: 'Labour',
    amount: 245000,
    currency: 'INR',
    paymentDate: '2026-06-25',
    paymentStatus: 'Paid',
    description: 'Shuttering carpentry and bar-bending workforce fortnightly wage disbursement',
    recipientType: 'labour',
    recipientName: 'Master Carpenter Ramesh & Crew',
    invoiceRef: 'LAB-PAY-01',
    createdAt: '2026-06-25T17:00:00.000Z',
  },
  {
    id: 'tx-demo-6',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    transactionType: 'expense',
    category: 'Contractor',
    amount: 1500000,
    currency: 'INR',
    paymentDate: '2026-07-20',
    paymentStatus: 'Pending',
    description: 'Milestone 2 Stage: Ground Floor RCC column casting and slab formwork inspection pending',
    recipientType: 'contractor',
    recipientName: 'BuildCraft Civil Solutions',
    linkedContractorId: 'demo-contractor-profile',
    invoiceRef: 'INV-BC-2026-03',
    createdAt: '2026-07-20T10:00:00.000Z',
  },
]

export const SAMPLE_ALLOCATIONS: BudgetAllocation[] = [
  { id: 'alloc-1', projectId: 'demo-project-v1', categoryName: 'Substructure & Foundation', allocatedAmount: 3500000 },
  { id: 'alloc-2', projectId: 'demo-project-v1', categoryName: 'Superstructure Framing', allocatedAmount: 4500000 },
  { id: 'alloc-3', projectId: 'demo-project-v1', categoryName: 'Masonry & Plastering', allocatedAmount: 2500000 },
  { id: 'alloc-4', projectId: 'demo-project-v1', categoryName: 'Plumbing & Electrical (MEP)', allocatedAmount: 3000000 },
  { id: 'alloc-5', projectId: 'demo-project-v1', categoryName: 'Flooring & Finishes', allocatedAmount: 2500000 },
  { id: 'alloc-6', projectId: 'demo-project-v1', categoryName: 'Contingency & Site Preliminaries', allocatedAmount: 2000000 },
]

export const SAMPLE_SUPPLIER_ORDERS: SupplierOrder[] = [
  {
    id: 'ord-1',
    projectId: 'demo-project-v1',
    supplierName: 'Apex Steels & Alloys Ltd.',
    materialType: 'Steel / TMT Bars',
    quantity: 14,
    unit: 'Tonnes',
    unitRate: 60000,
    totalCost: 840000,
    orderDate: '2026-04-28',
    deliveryStatus: 'Delivered',
    paymentStatus: 'Paid',
    notes: 'Grade Fe550D test certificate stamped',
    createdAt: '2026-04-28T10:00:00.000Z',
  },
  {
    id: 'ord-2',
    projectId: 'demo-project-v1',
    supplierName: 'Deccan Building Materials',
    materialType: 'Cement',
    quantity: 800,
    unit: 'Bags',
    unitRate: 525,
    totalCost: 420000,
    orderDate: '2026-05-10',
    deliveryStatus: 'Delivered',
    paymentStatus: 'Paid',
    notes: 'Fresh lot manufactured within 15 days',
    createdAt: '2026-05-10T10:00:00.000Z',
  },
  {
    id: 'ord-3',
    projectId: 'demo-project-v1',
    supplierName: 'Birla Aerocon Blocks',
    materialType: 'Bricks & Blocks',
    quantity: 1200,
    unit: 'Blocks',
    unitRate: 75,
    totalCost: 90000,
    orderDate: '2026-07-01',
    deliveryStatus: 'Dispatched',
    paymentStatus: 'Partially Paid',
    notes: '200mm external wall blocks consignment',
    createdAt: '2026-07-01T10:00:00.000Z',
  },
]

export const SAMPLE_LABOUR_PAYMENTS: LabourPayment[] = [
  {
    id: 'lp-1',
    projectId: 'demo-project-v1',
    teamMemberId: 'mem-lab-1',
    teamMemberName: 'Ramesh Pawar (Master Shuttering Carpenter)',
    amount: 145000,
    paymentDate: '2026-06-25',
    daysWorked: 14,
    paymentStatus: 'Paid',
    paymentMethod: 'UPI / Direct Transfer',
    referenceNotes: 'Plinth beam formwork & staircase landing',
    createdAt: '2026-06-25T10:00:00.000Z',
  },
  {
    id: 'lp-2',
    projectId: 'demo-project-v1',
    teamMemberId: 'mem-lab-2',
    teamMemberName: 'Santosh Yadav (Lead Bar Bender)',
    amount: 100000,
    paymentDate: '2026-06-25',
    daysWorked: 12,
    paymentStatus: 'Paid',
    paymentMethod: 'Bank Transfer',
    referenceNotes: 'Column reinforcement tie-in and lap length verification',
    createdAt: '2026-06-25T11:00:00.000Z',
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Storage Accessors
// ─────────────────────────────────────────────────────────────────────────────

export function getStoredTransactions(): FinancialTransaction[] {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse financial transactions:', err)
  }
  return typeof window === 'undefined' ? SAMPLE_TRANSACTIONS : []
}

export function saveStoredTransactions(txs: FinancialTransaction[]): void {
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(txs))
  } catch (err) {
    console.warn('[OLTREX] Failed to save transactions:', err)
  }
}

export function getStoredAllocations(): BudgetAllocation[] {
  try {
    const raw = localStorage.getItem(ALLOCATIONS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse budget allocations:', err)
  }
  return typeof window === 'undefined' ? SAMPLE_ALLOCATIONS : []
}

export function saveStoredAllocations(allocations: BudgetAllocation[]): void {
  try {
    localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(allocations))
  } catch (err) {
    console.warn('[OLTREX] Failed to save budget allocations:', err)
  }
}

export function getStoredSupplierOrders(): SupplierOrder[] {
  try {
    const raw = localStorage.getItem(SUPPLIER_ORDERS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse supplier orders:', err)
  }
  return typeof window === 'undefined' ? SAMPLE_SUPPLIER_ORDERS : []
}

export function saveStoredSupplierOrders(orders: SupplierOrder[]): void {
  try {
    localStorage.setItem(SUPPLIER_ORDERS_STORAGE_KEY, JSON.stringify(orders))
  } catch (err) {
    console.warn('[OLTREX] Failed to save supplier orders:', err)
  }
}

export function getStoredLabourPayments(): LabourPayment[] {
  try {
    const raw = localStorage.getItem(LABOUR_PAYMENTS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse labour payments:', err)
  }
  return typeof window === 'undefined' ? SAMPLE_LABOUR_PAYMENTS : []
}

export function saveStoredLabourPayments(payments: LabourPayment[]): void {
  try {
    localStorage.setItem(LABOUR_PAYMENTS_STORAGE_KEY, JSON.stringify(payments))
  } catch (err) {
    console.warn('[OLTREX] Failed to save labour payments:', err)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic Calculations & Summaries (100% Data-Driven)
// ─────────────────────────────────────────────────────────────────────────────

export function calculateProjectFinancialSummary(
  project: Project,
  transactions: FinancialTransaction[],
  allocations: BudgetAllocation[]
): FinancialSummary {
  const projectTxs = transactions.filter((t) => t.projectId === project.id)
  const projectAllocations = allocations.filter((a) => a.projectId === project.id)

  const totalPlannedBudget = project.targetBudget || project.budget || 0
  const totalAllocated = projectAllocations.reduce((acc, a) => acc + (a.allocatedAmount || 0), 0)

  let contractorExpenditure = 0
  let labourExpenditure = 0
  let materialExpenditure = 0
  let otherExpenditure = 0
  let totalActualExpenditure = 0
  let totalPendingPayments = 0

  for (const tx of projectTxs) {
    if (tx.transactionType === 'expense') {
      if (tx.paymentStatus === 'Paid') {
        totalActualExpenditure += tx.amount

        if (tx.category === 'Contractor') {
          contractorExpenditure += tx.amount
        } else if (tx.category === 'Labour') {
          labourExpenditure += tx.amount
        } else if (tx.category === 'Materials & Suppliers') {
          materialExpenditure += tx.amount
        } else {
          otherExpenditure += tx.amount
        }
      } else if (tx.paymentStatus === 'Pending') {
        totalPendingPayments += tx.amount
      }
    }
  }

  const totalRemaining = Math.max(0, totalPlannedBudget - totalActualExpenditure)

  return {
    totalPlannedBudget,
    totalAllocated,
    totalActualExpenditure,
    totalRemaining,
    totalPendingPayments,
    contractorExpenditure,
    labourExpenditure,
    materialExpenditure,
    otherExpenditure,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CRUD Operations
// ─────────────────────────────────────────────────────────────────────────────

export function addTransaction(
  data: Omit<FinancialTransaction, 'id' | 'createdAt'>
): FinancialTransaction {
  const newTx: FinancialTransaction = {
    ...data,
    id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    createdAt: new Date().toISOString(),
  }
  const all = getStoredTransactions()
  all.unshift(newTx)
  saveStoredTransactions(all)
  return newTx
}

export function updateTransaction(
  id: string,
  updates: Partial<FinancialTransaction>
): FinancialTransaction | null {
  const all = getStoredTransactions()
  const idx = all.findIndex((t) => t.id === id)
  if (idx === -1) return null
  const updated = { ...all[idx], ...updates }
  all[idx] = updated
  saveStoredTransactions(all)
  return updated
}

export function deleteTransaction(id: string): void {
  const all = getStoredTransactions().filter((t) => t.id !== id)
  saveStoredTransactions(all)
}

export function addSupplierOrder(
  data: Omit<SupplierOrder, 'id' | 'createdAt'>
): SupplierOrder {
  const newOrder: SupplierOrder = {
    ...data,
    id: `ord-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    createdAt: new Date().toISOString(),
  }
  const all = getStoredSupplierOrders()
  all.unshift(newOrder)
  saveStoredSupplierOrders(all)
  return newOrder
}

export function updateSupplierOrder(
  id: string,
  updates: Partial<SupplierOrder>
): SupplierOrder | null {
  const all = getStoredSupplierOrders()
  const idx = all.findIndex((o) => o.id === id)
  if (idx === -1) return null
  const updated = { ...all[idx], ...updates }
  all[idx] = updated
  saveStoredSupplierOrders(all)
  return updated
}

export function deleteSupplierOrder(id: string): void {
  const all = getStoredSupplierOrders().filter((o) => o.id !== id)
  saveStoredSupplierOrders(all)
}

export function addLabourPayment(
  data: Omit<LabourPayment, 'id' | 'createdAt'>
): LabourPayment {
  const newPayment: LabourPayment = {
    ...data,
    id: `lp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    createdAt: new Date().toISOString(),
  }
  const all = getStoredLabourPayments()
  all.unshift(newPayment)
  saveStoredLabourPayments(all)
  return newPayment
}

export function updateBudgetAllocations(
  projectId: string,
  allocations: BudgetAllocation[]
): void {
  const all = getStoredAllocations().filter((a) => a.projectId !== projectId)
  const combined = [...all, ...allocations]
  saveStoredAllocations(combined)
}
