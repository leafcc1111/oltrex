export type ProjectStatus = 'In Planning' | 'Permitting' | 'Under Construction' | 'Completed'

export type HouseType =
  | 'Detached single-family house'
  | 'Semi-detached house'
  | 'Townhouse / row house'
  | 'Duplex'
  | 'Bungalow'
  | 'Multi-generational house'
  | 'Courtyard house'
  | 'Compact home'
  | ''

export type ArchitecturalStyle =
  | 'Modern minimalist'
  | 'Contemporary'
  | 'Scandinavian'
  | 'Traditional'
  | 'Industrial'
  | 'Mediterranean'
  | ''

export interface ProjectAddress {
  countryCode: string
  countryName: string
  stateCode: string
  stateName: string
  city: string
  locality?: string
  streetAddress?: string
  postalCode: string
  postalLabel?: string
}

export type RoomType =
  | 'Bedroom'
  | 'Attached bathroom'
  | 'Common bathroom'
  | 'Living room'
  | 'Kitchen'
  | 'Dining room'
  | 'Study / home office'
  | 'Family lounge'
  | 'Storage room'
  | 'Utility / laundry room'
  | 'Balcony'
  | 'Terrace'
  | 'Parking'
  | 'Other / custom room'

export interface RoomItem {
  id: string
  type: RoomType
  customName: string
  quantity: number
  lengthFt?: number
  widthFt?: number
  notes?: string
}

export interface FloorConfig {
  id: string
  floorKey: string
  name: string
  rooms: RoomItem[]
}

export interface SiteAttachment {
  id: string
  name: string
  size: string
  type: string
  mimeType?: string
  uploadedAt: string
  hasLocalBlob?: boolean
  storagePath?: string
}

export interface PlotDetails {
  area?: number
  unit?: 'sq. ft.' | 'sq. m.'
  length?: number
  width?: number
  shape?: 'Rectangular' | 'Square' | 'Irregular' | 'Corner Plot' | 'Other' | ''
  facing?: 'North' | 'South' | 'East' | 'West' | 'North-East' | 'North-West' | 'South-East' | 'South-West' | ''
  roadFacingSide?: string
  roadAccessType?: string
  landType?: 'Residential' | 'Agricultural' | 'Mixed-Use' | 'Commercial' | 'Other' | 'Unknown' | ''
  ownershipStatus?: 'Owned' | 'Leased' | 'In Process of Purchase' | 'Not Acquired Yet' | ''
  terrain?: 'Flat / Level' | 'Gently Sloped' | 'Steep Hillside' | 'Uneven / Contoured' | 'Unknown' | ''
  soilInfo?: 'Known' | 'Unknown' | 'Assessment Report Available' | ''
  soilNotes?: string
  drainage?: 'Well-drained' | 'Moderate' | 'Prone to Waterlogging' | 'Unknown' | ''
  waterAvailability?: 'Municipal Connection Available' | 'Borewell on Site' | 'Water Tanker Required' | 'Connection Pending' | ''
  electricityAvailability?: '3-Phase Grid Connected' | 'Single-Phase Grid Connected' | 'Nearby Transformer / Pole' | 'Off-Grid / Solar Required' | 'Pending Connection' | ''
  attachments?: SiteAttachment[]
  // Legacy compatibility fields
  dimensions?: string
  areaSqFt?: number
  frontSetback?: string
  rearSetback?: string
  sideSetbacks?: string
  maxGroundCoverage?: string
  zoningCode?: string
  fsiFar?: string
  topography?: string
  soilType?: string
  utilities?: {
    waterMains: boolean
    threePhasePower: boolean
    sewerGrid: boolean
    fiberInternet: boolean
    stormwaterDrain: boolean
  }
}

export interface BudgetCategory {
  id: string
  name: string
  isCustom?: boolean
}

export interface BudgetLineItem {
  id: string
  categoryId: string
  categoryName: string
  name: string
  plannedAllocation: number
  estimatedCost: number
  actualExpense: number
  status: 'Pending' | 'Committed' | 'Paid'
  notes?: string
}

export interface CurrencyConfig {
  code: string
  symbol: string
  name: string
}

export interface Milestone {
  id: string
  title: string
  phase: string
  status: 'Completed' | 'In Progress' | 'Upcoming'
  targetDate: string
  actualCompletionDate?: string
  progressPercent?: number
  notes?: string
}

export interface TeamMember {
  id: string
  name: string
  role: string
  company: string
  email: string
  phone: string
  status: 'Active' | 'Consulting'
  category?: 'professional' | 'contractor' | 'labour'
  dailyWageRate?: number
  trade?: string
  notes?: string
}

export interface LabourPayment {
  id: string
  projectId: string
  teamMemberId: string
  teamMemberName: string
  amount: number
  paymentDate: string
  periodStart?: string
  periodEnd?: string
  daysWorked?: number
  paymentStatus: 'Paid' | 'Pending' | 'Approved'
  paymentMethod: string
  referenceNotes?: string
  createdAt?: string
}

export type ProjectVisibility = 'draft' | 'published' | 'archived'

export interface Project {
  id: string
  name: string
  clientName: string
  description: string
  address: ProjectAddress
  status: ProjectStatus
  houseType: HouseType
  architecturalStyle: ArchitecturalStyle
  floorsConfig: FloorConfig[]
  plotDetails: PlotDetails
  targetBudget?: number
  currency: CurrencyConfig
  budgetCategories: BudgetCategory[]
  budgetLineItems: BudgetLineItem[]
  milestones: Milestone[]
  team: TeamMember[]
  createdAt: string
  updatedAt: string
  targetCompletionDate?: string
  isSampleData?: boolean
  visibility?: ProjectVisibility
  publishedAt?: string
  awardedContractorId?: string
  awardedContractorName?: string
  ownerId?: string

  // Legacy fallback fields for backwards compatibility with prior prototypes
  referenceCode?: string
  location?: string
  plotAreaSqFt?: number
  floors?: string
  budget?: number
  spentBudget?: number
  budgetItems?: {
    id: string
    category: string
    name: string
    allocated: number
    spent: number
    status: 'Pending' | 'Committed' | 'Paid'
  }[]
  houseDesign?: {
    architecturalStyle: string
    conceptSummary: string
    totalBuiltUpAreaSqFt: number
    floorsCount: number
    floorLabel: string
    bedrooms: number
    bathrooms: number
    carParks: number
    spatialFeatures: string[]
    materials: {
      cladding: string
      glazing: string
      flooring: string
      roofing: string
    }
    floorSpecs: {
      level: string
      name: string
      areaSqFt: number
      rooms: string[]
    }[]
  }
}
