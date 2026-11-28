export interface BudgetAllocation {
  id: string
  projectId: string
  categoryName: string
  allocatedAmount: number
  notes?: string
}

export type TransactionType = 'expense' | 'budget_inflow'
export type PaymentStatus = 'Paid' | 'Pending' | 'Approved'
export type RecipientType = 'contractor' | 'labour' | 'supplier' | 'other'

export interface FinancialTransaction {
  id: string
  projectId: string
  projectName?: string
  transactionType: TransactionType
  category: string
  amount: number
  currency: string
  paymentDate: string
  paymentStatus: PaymentStatus
  description: string
  recipientType?: RecipientType
  recipientName?: string
  linkedContractorId?: string
  linkedMemberId?: string
  invoiceRef?: string
  createdAt: string
}

export interface SupplierOrder {
  id: string
  projectId: string
  supplierName: string
  materialType: string
  quantity: number
  unit: string
  unitRate: number
  totalCost: number
  orderDate: string
  deliveryStatus: 'Pending' | 'Dispatched' | 'Delivered' | 'Cancelled'
  paymentStatus: 'Paid' | 'Partially Paid' | 'Pending'
  notes?: string
  createdAt: string
}

export interface FinancialSummary {
  totalPlannedBudget: number
  totalAllocated: number
  totalActualExpenditure: number
  totalRemaining: number
  totalPendingPayments: number
  contractorExpenditure: number
  labourExpenditure: number
  materialExpenditure: number
  otherExpenditure: number
}
