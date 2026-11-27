/**
 * OLTREX — Contractor Directory & Storage Service
 * Provides searchable directory of professional contractors with sanitized public profiles.
 * Preserves strict privacy: direct phone and email are never exposed publicly.
 */

import type {
  PublicContractorProfile,
  ContractorProfile,
} from '../types/profile'
import { toPublicContractorProfile } from '../types/profile'
import { DEMO_CONTRACTOR_PROFILE } from './profileStorage'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isDemoMode } from './demoMode'

const CONTRACTOR_DIRECTORY_STORAGE_KEY = 'oltrex_contractor_directory_v1'

export const SAMPLE_CONTRACTORS: ContractorProfile[] = [
  DEMO_CONTRACTOR_PROFILE,
  {
    id: 'contractor-profile-2',
    role: 'contractor',
    fullName: 'Vikram Joshi',
    businessName: 'Apex Structural Engineers & Builders',
    email: 'vikram@apexstructural.in',
    phone: '+91 98230 45678',
    specializations: [
      'RCC & Structural Works',
      'Turnkey Home Construction',
      'General Civil Construction',
      'Fabrication & Roofing',
    ],
    yearsExperience: 18,
    serviceLocations: ['Pune', 'PCMC', 'Thane'],
    description: 'Specialized in high-load structural execution, raft and pile foundations, and seismically compliant residential framing.',
    portfolioHighlights: 'Completed 35+ RCC frames across Pune and Mumbai suburbs with ultrasonic pulse velocity quality assurance.',
    licenseNumber: 'MH-PWD-A-2012',
    createdAt: '2026-03-10T10:00:00.000Z',
    updatedAt: '2026-03-10T10:00:00.000Z',
    isSampleData: true,
  },
  {
    id: 'contractor-profile-3',
    role: 'contractor',
    fullName: 'Ananya Soni',
    businessName: 'Heritage Craft Residential',
    email: 'ananya@heritagecraft.com',
    phone: '+91 97640 11223',
    specializations: [
      'Turnkey Home Construction',
      'Interior Finishing',
      'Flooring & Tiling',
      'Carpentry & Woodwork',
    ],
    yearsExperience: 11,
    serviceLocations: ['Pune', 'Navi Mumbai'],
    description: 'Boutique residential builders combining architectural woodwork, natural stone masonry, and high-precision modern interiors.',
    portfolioHighlights: 'Featured in regional architectural digests for contemporary courtyard residences in Baner and Bavdhan.',
    licenseNumber: 'MH-COA-REG-2015',
    createdAt: '2026-03-15T10:00:00.000Z',
    updatedAt: '2026-03-15T10:00:00.000Z',
    isSampleData: true,
  },
  {
    id: 'contractor-profile-4',
    role: 'contractor',
    fullName: 'Sunil Kulkarni',
    businessName: 'Sahyadri Infra & MEP Services',
    email: 'sunil@sahyadriinfra.com',
    phone: '+91 94220 98765',
    specializations: [
      'Electrical & MEP',
      'Plumbing & Sanitation',
      'Painting & Waterproofing',
    ],
    yearsExperience: 16,
    serviceLocations: ['Pune', 'PCMC', 'Nashik'],
    description: 'Comprehensive MEP contracting, concealed piping networks, stormwater harvesting, and heavy 3-phase domestic electrification.',
    portfolioHighlights: 'Zero-leakage warranty certification on 50+ residential villa installations.',
    licenseNumber: 'MH-ELECT-CL2-2010',
    createdAt: '2026-03-20T10:00:00.000Z',
    updatedAt: '2026-03-20T10:00:00.000Z',
    isSampleData: true,
  },
  {
    id: 'contractor-profile-5',
    role: 'contractor',
    fullName: 'Irfan Shaikh',
    businessName: 'Precision Masonry & Finishes',
    email: 'irfan@precisionmasonry.in',
    phone: '+91 99210 33445',
    specializations: [
      'Masonry & Brickwork',
      'Flooring & Tiling',
      'Painting & Waterproofing',
      'General Civil Construction',
    ],
    yearsExperience: 9,
    serviceLocations: ['Pune', 'PCMC'],
    description: 'Fast-track AAC blockwork, fly-ash brick masonry, waterproof plastering, and large-format porcelain tile installation.',
    portfolioHighlights: 'Consistent 4.9 rating on finish tolerances and laser-level screeding.',
    licenseNumber: 'MH-PWD-CL3-2019',
    createdAt: '2026-03-25T10:00:00.000Z',
    updatedAt: '2026-03-25T10:00:00.000Z',
    isSampleData: true,
  },
]

export function getLocalContractors(): ContractorProfile[] {
  try {
    const raw = localStorage.getItem(CONTRACTOR_DIRECTORY_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse contractor directory storage:', err)
  }
  return typeof window === 'undefined' ? SAMPLE_CONTRACTORS : []
}

export function saveLocalContractors(contractors: ContractorProfile[]): void {
  try {
    localStorage.setItem(CONTRACTOR_DIRECTORY_STORAGE_KEY, JSON.stringify(contractors))
  } catch (err) {
    console.warn('[OLTREX] Failed to save contractor directory:', err)
  }
}

export interface ContractorFilters {
  searchQuery?: string
  specialization?: string
  location?: string
  minExperience?: number
}

/**
 * Searches contractors, preferring live Supabase directory if configured,
 * with fallback to local sanitized directory.
 */
export async function searchContractors(
  filters: ContractorFilters = {}
): Promise<PublicContractorProfile[]> {
  // If Supabase is configured (and not in demo mode), try querying the sanitized contractor_directory view
  if (!isDemoMode && isSupabaseConfigured && supabase) {
    try {
      let query = supabase.from('contractor_directory').select('*')

      if (filters.searchQuery?.trim()) {
        const s = filters.searchQuery.trim()
        query = query.or(`display_name.ilike.%${s}%,business_name.ilike.%${s}%,description.ilike.%${s}%`)
      }

      if (filters.specialization && filters.specialization !== 'All') {
        query = query.contains('specializations', [filters.specialization])
      }

      if (filters.location && filters.location !== 'All') {
        query = query.contains('service_locations', [filters.location])
      }

      if (filters.minExperience && filters.minExperience > 0) {
        query = query.gte('years_experience', filters.minExperience)
      }

      const { data, error } = await query
      if (!error && data && data.length > 0) {
        return data.map((d) => ({
          id: d.id,
          role: 'contractor',
          displayName: d.display_name,
          businessName: d.business_name,
          specializations: d.specializations || [],
          yearsExperience: d.years_experience || 0,
          serviceLocations: d.service_locations || [],
          description: d.description,
          portfolioHighlights: d.portfolio_highlights,
          licenseNumber: d.license_number,
          hasDirectContactAvailable: false,
          isSampleData: false,
        }))
      }
    } catch {
      // Fall through to local directory
    }
  }

  // Local sanitized directory fallback
  const all = getLocalContractors().map(toPublicContractorProfile)

  return all.filter((c) => {
    if (filters.searchQuery?.trim()) {
      const q = filters.searchQuery.toLowerCase()
      const matchesSearch =
        c.displayName.toLowerCase().includes(q) ||
        (c.businessName && c.businessName.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
      if (!matchesSearch) return false
    }

    if (filters.specialization && filters.specialization !== 'All') {
      if (!c.specializations.includes(filters.specialization)) return false
    }

    if (filters.location && filters.location !== 'All') {
      if (!c.serviceLocations.some((loc) => loc.toLowerCase() === filters.location?.toLowerCase())) {
        return false
      }
    }

    if (filters.minExperience && filters.minExperience > 0) {
      if ((c.yearsExperience || 0) < filters.minExperience) return false
    }

    return true
  })
}

/**
 * Retrieves a single contractor's public profile by ID.
 */
export async function getContractorProfileById(
  id: string
): Promise<PublicContractorProfile | null> {
  const all = await searchContractors()
  return all.find((c) => c.id === id) || null
}
