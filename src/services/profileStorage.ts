/**
 * OLTREX — Profile Storage & Management Service
 * Manages client-side prototype persistence for Homeowners and Contractors.
 * Completely decoupled from project records ('oltrex_projects_v2').
 */

import type {
  UserProfile,
  HomeownerProfile,
  ContractorProfile,
  UserRole,
} from '../types/profile'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isDemoMode } from './demoMode'
import {
  getDemoStore,
  saveDemoStore,
  getDemoUserProfile,
  saveDemoUserProfile,
  generateStableId,
} from './demoStore'

const PROFILES_STORAGE_KEY = 'oltrex_profiles_v1'
const ACTIVE_PROFILE_KEY = 'oltrex_active_profile_id'
const ACTIVE_ROLE_KEY = 'oltrex_active_role'

export const DEMO_HOMEOWNER_PROFILE: HomeownerProfile = {
  id: 'demo-homeowner-profile',
  role: 'homeowner',
  fullName: 'Aditi Deshmukh',
  email: 'aditi.deshmukh@example.com',
  phone: '+91 98220 12345',
  city: 'Pune',
  state: 'Maharashtra',
  description: 'Planning a modern, sustainable 4BHK family villa with rainwater harvesting and open garden courtyards.',
  projectsCreated: ['demo-project-v1'],
  createdAt: '2026-04-01T10:00:00.000Z',
  updatedAt: '2026-04-01T10:00:00.000Z',
  isSampleData: true,
}

export const DEMO_CONTRACTOR_PROFILE: ContractorProfile = {
  id: 'demo-contractor-profile',
  role: 'contractor',
  fullName: 'Rajesh Sharma',
  businessName: 'BuildCraft Civil Solutions',
  email: 'rajesh@buildcraftcivil.com',
  phone: '+91 98901 67890',
  specializations: [
    'General Civil Construction',
    'RCC & Structural Works',
    'Turnkey Home Construction',
    'Masonry & Brickwork',
  ],
  yearsExperience: 14,
  serviceLocations: ['Pune', 'PCMC', 'Mumbai Suburban'],
  description: 'Specialists in high-quality residential bungalow construction, RCC structural framing, and turnkey home execution with strict timeline discipline.',
  portfolioHighlights: 'Delivered 22+ custom residential bungalows across Baner, Wakad, and Bavdhan. Known for structural grade certifications and transparent material procurement.',
  licenseNumber: 'MH-PWD-CL1-2018',
  createdAt: '2026-04-01T10:00:00.000Z',
  updatedAt: '2026-04-01T10:00:00.000Z',
  isSampleData: true,
}

const DEFAULT_PROFILES: UserProfile[] = [
  DEMO_HOMEOWNER_PROFILE,
  DEMO_CONTRACTOR_PROFILE,
]

// ─────────────────────────────────────────────────────────────────────────────
// Validation Helpers
// ─────────────────────────────────────────────────────────────────────────────

export interface ValidationResult {
  isValid: boolean
  errors: Record<string, string>
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateHomeownerProfile(data: Partial<HomeownerProfile>): ValidationResult {
  const errors: Record<string, string> = {}

  if (!data.fullName || !data.fullName.trim()) {
    errors.fullName = 'Full name is required.'
  }

  if (!data.email || !data.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Please enter a valid email address.'
  }

  if (data.phone && data.phone.trim().length > 0) {
    const cleaned = data.phone.replace(/[\s\-()+]/g, '')
    if (cleaned.length < 7 || cleaned.length > 15) {
      errors.phone = 'Please enter a valid contact phone number.'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateContractorProfile(data: Partial<ContractorProfile>): ValidationResult {
  const errors: Record<string, string> = {}

  if (!data.fullName || !data.fullName.trim()) {
    errors.fullName = 'Primary contact name is required.'
  }

  if (!data.email || !data.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Please enter a valid email address.'
  }

  if (data.phone && data.phone.trim().length > 0) {
    const cleaned = data.phone.replace(/[\s\-()+]/g, '')
    if (cleaned.length < 7 || cleaned.length > 15) {
      errors.phone = 'Please enter a valid contact phone number.'
    }
  }

  if (!data.specializations || !Array.isArray(data.specializations) || data.specializations.length === 0) {
    errors.specializations = 'Select at least one professional specialization.'
  }

  if (!data.serviceLocations || !Array.isArray(data.serviceLocations) || data.serviceLocations.length === 0) {
    errors.serviceLocations = 'Specify at least one service location or operating city.'
  }

  if (data.yearsExperience !== undefined && data.yearsExperience !== null) {
    if (isNaN(data.yearsExperience) || data.yearsExperience < 0 || data.yearsExperience > 70) {
      errors.yearsExperience = 'Years of experience must be a realistic number (0–70).'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Storage Operations
// ─────────────────────────────────────────────────────────────────────────────

export function getStoredProfiles(): UserProfile[] {
  if (isDemoMode) {
    return getDemoStore().profiles
  }

  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed
      }
    }

    // First time setup:
    // In Node test harness, provide DEFAULT_PROFILES so offline test suites have fixtures
    if (typeof window === 'undefined') {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(DEFAULT_PROFILES))
      return DEFAULT_PROFILES
    }

    // In production browser, start fresh with no demo profiles
    return []
  } catch (err) {
    console.error('Failed to load profiles from localStorage:', err)
    return typeof window === 'undefined' ? DEFAULT_PROFILES : []
  }
}

export function saveStoredProfiles(profiles: UserProfile[]): void {
  if (isDemoMode) {
    const store = getDemoStore()
    saveDemoStore({ ...store, profiles })
    return
  }

  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles))
  } catch (err) {
    console.error('Failed to save profiles to localStorage:', err)
  }
}

export function getActiveRole(): UserRole | null {
  try {
    const role = localStorage.getItem(ACTIVE_ROLE_KEY)
    if (role === 'homeowner' || role === 'contractor') {
      return role
    }
    return null
  } catch {
    return null
  }
}

export function setActiveRole(role: UserRole, accountId?: string): void {
  try {
    localStorage.setItem(ACTIVE_ROLE_KEY, role)
    if (!accountId) {
      localStorage.removeItem(ACTIVE_PROFILE_KEY)
      return
    }
    // Synchronize active profile with the role strictly scoped to accountId
    const currentActiveProfile = getActiveProfile(accountId)
    if (!currentActiveProfile || currentActiveProfile.role !== role) {
      const matchingProfiles = getProfilesByRole(role).filter(
        (p) => p.accountId === accountId
      )
      if (matchingProfiles.length > 0) {
        setActiveProfileId(matchingProfiles[0].id)
      } else {
        localStorage.removeItem(ACTIVE_PROFILE_KEY)
      }
    }
  } catch (err) {
    console.error('Failed to set active role in localStorage:', err)
  }
}

export function getActiveProfileId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROFILE_KEY)
  } catch {
    return null
  }
}

export function setActiveProfileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, id)
  } catch (err) {
    console.error('Failed to set active profile id in localStorage:', err)
  }
}

export function getProfilesByRole(role: UserRole): UserProfile[] {
  const all = getStoredProfiles()
  return all.filter((p) => p.role === role)
}

export function getActiveProfile(accountId?: string): UserProfile | null {
  if (!accountId) {
    return null
  }

  const profiles = getStoredProfiles().filter((p) => p.accountId === accountId)
  const activeId = getActiveProfileId()

  if (activeId) {
    const found = profiles.find((p) => p.id === activeId)
    if (found) return found
  }

  // Fallback to active role's profile strictly within the same authenticated account
  const role = getActiveRole()
  if (role) {
    const forRole = profiles.filter((p) => p.role === role)
    if (forRole.length > 0) {
      setActiveProfileId(forRole[0].id)
      return forRole[0]
    }
  }

  // Fallback to first profile strictly belonging to the same authenticated account
  if (profiles.length > 0) {
    setActiveProfileId(profiles[0].id)
    setActiveRole(profiles[0].role, accountId)
    return profiles[0]
  }

  return null
}

export function createHomeownerProfile(
  data: Omit<HomeownerProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
): HomeownerProfile {
  const now = new Date().toISOString()
  const newProfile: HomeownerProfile = {
    id: `profile-homeowner-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'homeowner',
    accountId: data.accountId,
    fullName: data.fullName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone?.trim() || undefined,
    city: data.city?.trim() || undefined,
    state: data.state?.trim() || undefined,
    description: data.description?.trim() || undefined,
    projectsCreated: data.projectsCreated || [],
    createdAt: now,
    updatedAt: now,
    isSampleData: false,
  }

  const profiles = getStoredProfiles()
  const filtered = data.accountId
    ? profiles.filter((p) => !(p.accountId === data.accountId && p.role === 'homeowner'))
    : profiles
  const updated = [...filtered, newProfile]
  saveStoredProfiles(updated)
  setActiveProfileId(newProfile.id)
  setActiveRole('homeowner', data.accountId)
  return newProfile
}

export function createContractorProfile(
  data: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
): ContractorProfile {
  const now = new Date().toISOString()
  const newProfile: ContractorProfile = {
    id: `profile-contractor-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'contractor',
    accountId: data.accountId,
    fullName: data.fullName.trim(),
    businessName: data.businessName?.trim() || undefined,
    email: data.email.trim().toLowerCase(),
    phone: data.phone?.trim() || undefined,
    specializations: [...data.specializations],
    yearsExperience: data.yearsExperience !== undefined && !isNaN(data.yearsExperience) ? Number(data.yearsExperience) : undefined,
    serviceLocations: [...data.serviceLocations],
    description: data.description?.trim() || undefined,
    portfolioHighlights: data.portfolioHighlights?.trim() || undefined,
    licenseNumber: data.licenseNumber?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
    isSampleData: false,
  }

  const profiles = getStoredProfiles()
  const filtered = data.accountId
    ? profiles.filter((p) => !(p.accountId === data.accountId && p.role === 'contractor'))
    : profiles
  const updated = [...filtered, newProfile]
  saveStoredProfiles(updated)
  setActiveProfileId(newProfile.id)
  setActiveRole('contractor', data.accountId)
  return newProfile
}

export function updateProfile(id: string, updates: Partial<UserProfile>): UserProfile {
  const profiles = getStoredProfiles()
  const index = profiles.findIndex((p) => p.id === id)
  if (index === -1) {
    throw new Error(`Profile not found: ${id}`)
  }

  const existing = profiles[index]
  const now = new Date().toISOString()

  const updatedProfile = {
    ...existing,
    ...updates,
    id: existing.id,
    role: existing.role,
    createdAt: existing.createdAt,
    updatedAt: now,
  } as UserProfile

  profiles[index] = updatedProfile
  saveStoredProfiles(profiles)
  return updatedProfile
}

export function resetProfilesToDemo(): void {
  saveStoredProfiles(DEFAULT_PROFILES)
  setActiveRole('homeowner')
  setActiveProfileId(DEMO_HOMEOWNER_PROFILE.id)
}

// ─────────────────────────────────────────────────────────────────────────────
// Cloud Profile Synchronization (Supabase PostgreSQL Integration)
// ─────────────────────────────────────────────────────────────────────────────

export async function syncUserProfileWithCloud(
  userId: string,
  userEmail?: string
): Promise<{
  homeowner: HomeownerProfile | null
  contractor: ContractorProfile | null
  activeRole: UserRole
}> {
  let activeRole: UserRole = getActiveRole() || 'homeowner'
  let homeowner: HomeownerProfile | null = null
  let contractor: ContractorProfile | null = null

  if (isDemoMode && userId) {
    const ho = getDemoUserProfile(userId, 'homeowner') as HomeownerProfile | null
    const co = getDemoUserProfile(userId, 'contractor') as ContractorProfile | null

    homeowner = ho
    contractor = co

    if (!getActiveRole()) {
      if (contractor && !homeowner) activeRole = 'contractor'
      else activeRole = 'homeowner'
      setActiveRole(activeRole, userId)
    }

    if (activeRole === 'homeowner' && homeowner) {
      setActiveProfileId(homeowner.id)
    } else if (activeRole === 'contractor' && contractor) {
      setActiveProfileId(contractor.id)
    }

    return { homeowner, contractor, activeRole }
  }

  if (!isSupabaseConfigured || !supabase || !userId) {
    if (userId) {
      const existingAll = getStoredProfiles()
      homeowner =
        (existingAll.find(
          (p) => p.accountId === userId && p.role === 'homeowner' && !p.isSampleData
        ) as HomeownerProfile | undefined) || null
      contractor =
        (existingAll.find(
          (p) => p.accountId === userId && p.role === 'contractor' && !p.isSampleData
        ) as ContractorProfile | undefined) || null

      if (!getActiveRole()) {
        if (contractor && !homeowner) activeRole = 'contractor'
        else activeRole = 'homeowner'
        setActiveRole(activeRole, userId)
      }
      if (activeRole === 'homeowner' && homeowner) {
        setActiveProfileId(homeowner.id)
      } else if (activeRole === 'contractor' && contractor) {
        setActiveProfileId(contractor.id)
      }
    }
    return { homeowner, contractor, activeRole }
  }

  try {
    // 1. Fetch account record for active role
    const { data: accountData } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (accountData?.active_role) {
      activeRole = accountData.active_role as UserRole
    } else if (userEmail) {
      await supabase.from('accounts').insert({
        id: userId,
        email: userEmail,
        active_role: activeRole,
      })
    }

    // 2. Fetch homeowner profile
    const { data: hoData } = await supabase
      .from('homeowner_profiles')
      .select('*')
      .eq('account_id', userId)
      .maybeSingle()

    if (hoData) {
      homeowner = {
        id: hoData.id,
        role: 'homeowner',
        accountId: userId,
        fullName: hoData.full_name,
        email: hoData.email,
        phone: hoData.phone || undefined,
        city: hoData.city || undefined,
        state: hoData.state || undefined,
        description: hoData.description || undefined,
        createdAt: hoData.created_at,
        updatedAt: hoData.updated_at,
        isSampleData: false,
      }
    }

    // 3. Fetch contractor profile
    const { data: coData } = await supabase
      .from('contractor_profiles')
      .select('*')
      .eq('account_id', userId)
      .maybeSingle()

    if (coData) {
      contractor = {
        id: coData.id,
        role: 'contractor',
        accountId: userId,
        fullName: coData.full_name,
        businessName: coData.business_name || undefined,
        email: coData.email,
        phone: coData.phone || undefined,
        specializations: coData.specializations || [],
        yearsExperience: coData.years_experience || 0,
        serviceLocations: coData.service_locations || [],
        description: coData.description || undefined,
        portfolioHighlights: coData.portfolio_highlights || undefined,
        licenseNumber: coData.license_number || undefined,
        createdAt: coData.created_at,
        updatedAt: coData.updated_at,
        isSampleData: false,
      }
    }

    // Update local cache while preserving existing local profiles if cloud returned null
    const existingAll = getStoredProfiles()
    if (!homeowner) {
      homeowner =
        (existingAll.find(
          (p) => p.accountId === userId && p.role === 'homeowner' && !p.isSampleData
        ) as HomeownerProfile | undefined) || null
    }
    if (!contractor) {
      contractor =
        (existingAll.find(
          (p) => p.accountId === userId && p.role === 'contractor' && !p.isSampleData
        ) as ContractorProfile | undefined) || null
    }

    const localProfiles = existingAll.filter((p) => p.isSampleData || p.accountId !== userId)
    if (homeowner) localProfiles.push(homeowner)
    if (contractor) localProfiles.push(contractor)
    saveStoredProfiles(localProfiles)

    if (activeRole === 'homeowner' && homeowner) {
      setActiveProfileId(homeowner.id)
    } else if (activeRole === 'contractor' && contractor) {
      setActiveProfileId(contractor.id)
    }
  } catch (err) {
    console.warn('[OLTREX] Cloud profile sync error (operating in local fallback):', err)
  }

  return { homeowner, contractor, activeRole }
}

export async function saveHomeownerProfileToCloud(
  userId: string,
  data: Omit<HomeownerProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
): Promise<HomeownerProfile> {
  if (isDemoMode) {
    if (!userId || !userId.trim()) {
      throw new Error('Authentication required: cannot save homeowner profile without an authenticated user ID.')
    }
    const profile = saveDemoUserProfile(
      {
        id: generateStableId('ho'),
        role: 'homeowner',
        accountId: userId,
        fullName: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone?.trim() || undefined,
        city: data.city?.trim() || undefined,
        state: data.state?.trim() || undefined,
        description: data.description?.trim() || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isSampleData: false,
      },
      userId
    ) as HomeownerProfile

    setActiveProfileId(profile.id)
    return profile
  }

  if (isSupabaseConfigured && supabase && userId) {
    try {
      await supabase.from('accounts').upsert(
        { id: userId, email: data.email.trim().toLowerCase(), active_role: 'homeowner' },
        { onConflict: 'id' }
      )

      const { data: upserted, error } = await supabase
        .from('homeowner_profiles')
        .upsert(
          {
            account_id: userId,
            full_name: data.fullName.trim(),
            email: data.email.trim().toLowerCase(),
            phone: data.phone?.trim() || null,
            city: data.city?.trim() || null,
            state: data.state?.trim() || null,
            description: data.description?.trim() || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'account_id' }
        )
        .select()
        .single()

      if (error) {
        throw new Error(`Failed to save homeowner profile: ${error.message}`)
      }

      if (upserted) {
        const profile: HomeownerProfile = {
          id: upserted.id,
          role: 'homeowner',
          accountId: userId,
          fullName: upserted.full_name,
          email: upserted.email,
          phone: upserted.phone || undefined,
          city: upserted.city || undefined,
          state: upserted.state || undefined,
          description: upserted.description || undefined,
          createdAt: upserted.created_at,
          updatedAt: upserted.updated_at,
          isSampleData: false,
        }
        const all = getStoredProfiles().filter(
          (p) => p.id !== profile.id && !(p.accountId === userId && p.role === 'homeowner')
        )
        all.push(profile)
        saveStoredProfiles(all)
        setActiveProfileId(profile.id)
        return profile
      }
    } catch (err) {
      throw err instanceof Error ? err : new Error('Failed to save homeowner profile to cloud.')
    }
  }
  return createHomeownerProfile({ ...data, accountId: userId })
}

export async function saveContractorProfileToCloud(
  userId: string,
  data: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
): Promise<ContractorProfile> {
  if (isDemoMode) {
    if (!userId || !userId.trim()) {
      throw new Error('Authentication required: cannot save contractor profile without an authenticated user ID.')
    }
    const profile = saveDemoUserProfile(
      {
        id: generateStableId('co'),
        role: 'contractor',
        accountId: userId,
        fullName: data.fullName.trim(),
        businessName: data.businessName?.trim() || undefined,
        email: data.email.trim().toLowerCase(),
        phone: data.phone?.trim() || undefined,
        specializations: data.specializations,
        yearsExperience: data.yearsExperience || 0,
        serviceLocations: data.serviceLocations,
        description: data.description?.trim() || undefined,
        portfolioHighlights: data.portfolioHighlights?.trim() || undefined,
        licenseNumber: data.licenseNumber?.trim() || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isSampleData: false,
      },
      userId
    ) as ContractorProfile

    setActiveProfileId(profile.id)
    return profile
  }

  if (isSupabaseConfigured && supabase && userId) {
    try {
      await supabase.from('accounts').upsert(
        { id: userId, email: data.email.trim().toLowerCase(), active_role: 'contractor' },
        { onConflict: 'id' }
      )

      const { data: upserted, error } = await supabase
        .from('contractor_profiles')
        .upsert(
          {
            account_id: userId,
            full_name: data.fullName.trim(),
            business_name: data.businessName?.trim() || null,
            email: data.email.trim().toLowerCase(),
            phone: data.phone?.trim() || null,
            specializations: data.specializations,
            years_experience: data.yearsExperience || 0,
            service_locations: data.serviceLocations,
            description: data.description?.trim() || null,
            portfolio_highlights: data.portfolioHighlights?.trim() || null,
            license_number: data.licenseNumber?.trim() || null,
            is_public: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'account_id' }
        )
        .select()
        .single()

      if (error) {
        throw new Error(`Failed to save contractor profile: ${error.message}`)
      }

      if (upserted) {
        const profile: ContractorProfile = {
          id: upserted.id,
          role: 'contractor',
          accountId: userId,
          fullName: upserted.full_name,
          businessName: upserted.business_name || undefined,
          email: upserted.email,
          phone: upserted.phone || undefined,
          specializations: upserted.specializations || [],
          yearsExperience: upserted.years_experience || 0,
          serviceLocations: upserted.service_locations || [],
          description: upserted.description || undefined,
          portfolioHighlights: upserted.portfolio_highlights || undefined,
          licenseNumber: upserted.license_number || undefined,
          createdAt: upserted.created_at,
          updatedAt: upserted.updated_at,
          isSampleData: false,
        }
        const all = getStoredProfiles().filter(
          (p) => p.id !== profile.id && !(p.accountId === userId && p.role === 'contractor')
        )
        all.push(profile)
        saveStoredProfiles(all)
        setActiveProfileId(profile.id)
        return profile
      }
    } catch (err) {
      throw err instanceof Error ? err : new Error('Failed to save contractor profile to cloud.')
    }
  }
  return createContractorProfile({ ...data, accountId: userId })
}

