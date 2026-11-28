export type QuotationStatus =
  | 'submitted'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'

export type QuotationDurationUnit = 'weeks' | 'months'

export interface LabourAvailabilityEntry {
  id: string
  category: string
  count: number
}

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
  /** BOQ Total (sum of itemized quantities * unit rates) */
  totalAmount: number
  /** Independent overall proposed budget entered manually by contractor */
  contractorProposedBudget?: number
  estimatedDurationWeeks: number
  estimatedDurationValue?: number
  estimatedDurationUnit?: QuotationDurationUnit
  labourAvailability?: LabourAvailabilityEntry[]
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

export type QuotationRequestStatus = 'requested' | 'quotation_submitted' | 'cancelled'

export interface QuotationRequest {
  id: string
  projectId: string
  homeownerId: string
  contractorId: string
  status: QuotationRequestStatus
  requestedAt: string
  createdAt?: string
  updatedAt?: string
}
