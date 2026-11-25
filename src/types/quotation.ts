export type QuotationStatus =
  | 'submitted'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'

export interface QuotationItem {
  id: string
  description: string
  quantity: number
  unit: string
  unitRate: number
  total: number
  category: string
}

export interface Quotation {
  id: string
  projectId: string
  projectName: string
  contractorId: string
  contractorAccountId?: string
  contractorName: string
  contractorBusiness?: string
  contractorLicense?: string
  contractorSpecializations?: string[]
  totalAmount: number
  estimatedDurationWeeks: number
  scopeOfWork: string
  materialsDescription?: string
  items: QuotationItem[]
  termsAndExclusions?: string
  status: QuotationStatus
  submittedAt: string
  decidedAt?: string
  rejectionReason?: string
  isSampleData?: boolean
}
