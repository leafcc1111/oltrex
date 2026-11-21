/**
 * OLTREX — Marketplace User Roles & Profiles
 * Defines models and privacy boundaries for Homeowner and Contractor personas.
 */

export type UserRole = 'homeowner' | 'contractor'

export interface BaseProfile {
  id: string
  role: UserRole
  fullName: string
  email: string
  phone?: string
  createdAt: string
  updatedAt: string
  isSampleData?: boolean
  accountId?: string
}

export interface HomeownerProfile extends BaseProfile {
  role: 'homeowner'
  city?: string
  state?: string
  description?: string
  projectsCreated?: string[]
}

export interface ContractorProfile extends BaseProfile {
  role: 'contractor'
  businessName?: string
  specializations: string[]
  yearsExperience?: number
  serviceLocations: string[]
  description?: string
  portfolioHighlights?: string
  licenseNumber?: string
}

export type UserProfile = HomeownerProfile | ContractorProfile

/**
 * Publicly visible contractor profile.
 * Direct personal phone and email are stripped to enforce privacy by default.
 */
export interface PublicContractorProfile {
  id: string
  role: 'contractor'
  displayName: string
  businessName?: string
  specializations: string[]
  yearsExperience?: number
  serviceLocations: string[]
  description?: string
  portfolioHighlights?: string
  licenseNumber?: string
  hasDirectContactAvailable: boolean
  isSampleData?: boolean
}

/**
 * Publicly visible homeowner profile.
 * Personal phone and email are stripped to enforce privacy by default.
 */
export interface PublicHomeownerProfile {
  id: string
  role: 'homeowner'
  displayName: string
  city?: string
  state?: string
  description?: string
  isSampleData?: boolean
}

/**
 * Standard list of contractor specializations in residential construction.
 */
export const CONTRACTOR_SPECIALIZATIONS: readonly string[] = [
  'General Civil Construction',
  'RCC & Structural Works',
  'Turnkey Home Construction',
  'Masonry & Brickwork',
  'Plumbing & Sanitation',
  'Electrical & MEP',
  'Flooring & Tiling',
  'Painting & Waterproofing',
  'Carpentry & Woodwork',
  'Fabrication & Roofing',
  'Interior Finishing',
] as const

/**
 * Suggested service locations for quick selection.
 */
export const COMMON_SERVICE_LOCATIONS: readonly string[] = [
  'Pune',
  'PCMC',
  'Mumbai Suburban',
  'Navi Mumbai',
  'Thane',
  'Nagpur',
  'Nashik',
  'Bengaluru',
  'Hyderabad',
] as const

/**
 * Helper to produce a sanitized public view of a contractor profile.
 */
export function toPublicContractorProfile(profile: ContractorProfile): PublicContractorProfile {
  return {
    id: profile.id,
    role: 'contractor',
    displayName: profile.fullName,
    businessName: profile.businessName?.trim() || undefined,
    specializations: [...profile.specializations],
    yearsExperience: profile.yearsExperience,
    serviceLocations: [...profile.serviceLocations],
    description: profile.description?.trim() || undefined,
    portfolioHighlights: profile.portfolioHighlights?.trim() || undefined,
    licenseNumber: profile.licenseNumber?.trim() || undefined,
    hasDirectContactAvailable: Boolean(profile.phone || profile.email),
    isSampleData: profile.isSampleData,
  }
}

/**
 * Helper to produce a sanitized public view of a homeowner profile.
 */
export function toPublicHomeownerProfile(profile: HomeownerProfile): PublicHomeownerProfile {
  return {
    id: profile.id,
    role: 'homeowner',
    displayName: profile.fullName,
    city: profile.city?.trim() || undefined,
    state: profile.state?.trim() || undefined,
    description: profile.description?.trim() || undefined,
    isSampleData: profile.isSampleData,
  }
}
