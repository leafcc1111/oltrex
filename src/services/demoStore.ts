/**
 * OLTREX — Shared Browser-Local Demo Persistence Store
 *
 * Implements a unified, cross-account local persistence mechanism ('oltrex_demo_store_v1')
 * that preserves project briefs, quotations, and profiles across page reloads, client-side
 * navigations, and account sign-outs/sign-ins within the same browser origin.
 *
 * Designed for YIIC clickable prototype validation without requiring remote database tables.
 */

import type { Project, ProjectVisibility } from '../types/project'
import type { Quotation } from '../types/quotation'
import type { UserProfile, UserRole } from '../types/profile'

export const DEMO_STORE_KEY = 'oltrex_demo_store_v1'

export interface DemoStoreData {
  version: 1
  projects: Project[]
  quotations: Quotation[]
  profiles: UserProfile[]
}

const DEFAULT_STORE: DemoStoreData = {
  version: 1,
  projects: [],
  quotations: [],
  profiles: [],
}

/**
 * Generates a stable unique identifier compatible with UUID standards.
 */
export function generateStableId(prefix?: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return prefix ? `${prefix}-${crypto.randomUUID()}` : crypto.randomUUID()
  }
  const randomPart = Math.random().toString(36).substring(2, 10)
  const timestamp = Date.now().toString(36)
  return prefix ? `${prefix}-${timestamp}-${randomPart}` : `${timestamp}-${randomPart}`
}

/**
 * Validates that a real authenticated user ID is provided (never empty or a fabricated fallback).
 */
function assertAuthenticatedUserId(userId: string | undefined | null, operation: string): string {
  if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
    throw new Error(
      `Authentication required: cannot ${operation} without an authenticated user ID.`
    )
  }
  const trimmed = userId.trim()
  if (trimmed === 'demo-homeowner' || trimmed === 'demo-contractor-account') {
    throw new Error(
      `Invalid user identity: fabricated fallback ID "${trimmed}" is not permitted for ${operation}.`
    )
  }
  return trimmed
}

/**
 * Safely reads the shared demo store from localStorage.
 * Throws if storage is unavailable or stored JSON is malformed so valid data is never silently overwritten.
 */
export function getDemoStore(): DemoStoreData {
  if (typeof localStorage === 'undefined') {
    throw new Error('Browser local storage is unavailable in this environment.')
  }

  let raw: string | null = null
  try {
    raw = localStorage.getItem(DEMO_STORE_KEY)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown storage access error'
    throw new Error(`Unable to read from browser local storage: ${msg}`)
  }

  if (raw === null || raw === '') {
    return { ...DEFAULT_STORE }
  }

  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Stored demo data has an invalid root structure.')
    }
    if (parsed.version !== 1) {
      throw new Error(`Unsupported demo store version: ${String(parsed.version)}.`)
    }
    if (
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.quotations) ||
      !Array.isArray(parsed.profiles)
    ) {
      throw new Error(
        'Stored demo data is malformed and missing required project, quotation, or profile arrays.'
      )
    }
    return {
      version: 1,
      projects: parsed.projects,
      quotations: parsed.quotations,
      profiles: parsed.profiles,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON'
    throw new Error(
      `Stored demo data is corrupted (${msg}). Existing storage was preserved to prevent data loss.`
    )
  }
}

/**
 * Saves the shared demo store to localStorage immediately.
 * Propagates serialization, quota, and storage-unavailable errors to the caller.
 */
export function saveDemoStore(data: DemoStoreData): void {
  if (typeof localStorage === 'undefined') {
    throw new Error('Browser local storage is unavailable in this environment.')
  }

  const payload: DemoStoreData = {
    version: 1,
    projects: data.projects || [],
    quotations: data.quotations || [],
    profiles: data.profiles || [],
  }

  let serialized: string
  try {
    serialized = JSON.stringify(payload)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Serialization failed'
    throw new Error(`Failed to serialize demo data for storage: ${msg}`)
  }

  try {
    localStorage.setItem(DEMO_STORE_KEY, serialized)
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
    ) {
      throw new Error(
        'Browser local storage quota exceeded. Please free up space or remove unused projects before saving.'
      )
    }
    const msg = err instanceof Error ? err.message : 'Storage write failed'
    throw new Error(`Failed to persist demo data to local storage: ${msg}`)
  }

  // Broadcast update event within same tab for reactive listeners
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('oltrex_demo_store_updated', { detail: payload }))
    } catch {
      // Non-fatal event dispatch error
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Project Operations
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns all projects in the shared store.
 */
export function getDemoProjects(): Project[] {
  return getDemoStore().projects
}

/**
 * Returns projects owned by a specific authenticated homeowner account.
 */
export function getProjectsForHomeowner(userId?: string): Project[] {
  const authenticatedOwnerId = assertAuthenticatedUserId(
    userId,
    'list homeowner projects'
  )
  const all = getDemoProjects()
  return all.filter((p) => p.ownerId === authenticatedOwnerId)
}

/**
 * Returns a specific project by ID.
 */
export function getProjectById(projectId: string): Project | null {
  const all = getDemoProjects()
  return all.find((p) => p.id === projectId) || null
}

/**
 * Saves or updates a project in the shared store, maintaining authenticated ownership.
 */
export function saveDemoProject(project: Project, userId?: string): Project {
  const authenticatedOwnerId = assertAuthenticatedUserId(userId, 'save project')

  if (project.ownerId && project.ownerId !== authenticatedOwnerId) {
    throw new Error(
      'Permission denied: incoming project ownerId conflicts with the authenticated user.'
    )
  }

  const store = getDemoStore()
  const now = new Date().toISOString()

  const projectToSave: Project = {
    ...project,
    id: project.id || generateStableId('proj'),
    ownerId: authenticatedOwnerId,
    createdAt: project.createdAt || now,
    updatedAt: now,
    visibility: project.visibility || 'draft',
    isSampleData: false,
  }

  const existingIdx = store.projects.findIndex((p) => p.id === projectToSave.id)
  if (existingIdx >= 0) {
    const existingOwnerId = store.projects[existingIdx].ownerId
    if (existingOwnerId !== authenticatedOwnerId) {
      throw new Error('Permission denied: cannot overwrite a project owned by another user.')
    }
    store.projects[existingIdx] = {
      ...store.projects[existingIdx],
      ...projectToSave,
      ownerId: authenticatedOwnerId,
    }
  } else {
    store.projects = [projectToSave, ...store.projects]
  }

  saveDemoStore(store)
  return projectToSave
}

/**
 * Deletes a project and its associated quotations from the shared store.
 */
export function deleteDemoProject(projectId: string, userId?: string): void {
  const authenticatedUserId = assertAuthenticatedUserId(userId, 'delete project')
  const store = getDemoStore()
  const target = store.projects.find((p) => p.id === projectId)
  if (target && target.ownerId !== authenticatedUserId) {
    throw new Error('Permission denied: only the project owner can delete this project.')
  }
  store.projects = store.projects.filter((p) => p.id !== projectId)
  store.quotations = store.quotations.filter((q) => q.projectId !== projectId)
  saveDemoStore(store)
}

/**
 * Updates the visibility of a project (e.g. 'draft' -> 'published').
 */
export function setDemoProjectVisibility(
  projectId: string,
  visibility: ProjectVisibility,
  userId?: string
): Project | null {
  const authenticatedUserId = assertAuthenticatedUserId(
    userId,
    'update project visibility'
  )
  const store = getDemoStore()
  const idx = store.projects.findIndex((p) => p.id === projectId)
  if (idx === -1) return null

  if (store.projects[idx].ownerId !== authenticatedUserId) {
    throw new Error(
      'Permission denied: only the project owner can publish or unpublish this project.'
    )
  }

  const now = new Date().toISOString()
  const updated: Project = {
    ...store.projects[idx],
    visibility,
    publishedAt: visibility === 'published' ? now : undefined,
    updatedAt: now,
  }

  store.projects[idx] = updated
  saveDemoStore(store)
  return updated
}

/**
 * Records an award to a contractor following quotation acceptance.
 */
export function awardDemoProject(
  projectId: string,
  contractorId: string,
  contractorName: string
): Project | null {
  const store = getDemoStore()
  const idx = store.projects.findIndex((p) => p.id === projectId)
  if (idx === -1) return null

  const now = new Date().toISOString()
  const updated: Project = {
    ...store.projects[idx],
    status: 'Under Construction',
    awardedContractorId: contractorId,
    awardedContractorName: contractorName,
    updatedAt: now,
  }

  store.projects[idx] = updated
  saveDemoStore(store)
  return updated
}

/**
 * Returns all published projects discoverable in the marketplace by contractors.
 * Strictly excludes:
 *  - Unpublished/draft projects.
 *  - Projects owned by the requesting contractor user (anti-self-dealing).
 * Masks sensitive private homeowner details (street address, postal code).
 */
export function getMarketplacePublishedProjects(currentUserId?: string): Project[] {
  const authenticatedUserId = assertAuthenticatedUserId(
    currentUserId,
    'browse marketplace projects'
  )
  const all = getDemoProjects()

  return all
    .filter((p) => {
      // Must be published
      if (p.visibility !== 'published') return false
      // Exclude sample data
      if (p.isSampleData) return false
      // Anti-Self-Dealing: Contractor cannot browse their own project as an opportunity
      if (p.ownerId === authenticatedUserId) return false
      return true
    })
    .map((p) => ({
      ...p,
      // Mask exact street address and postal code for contractor evaluation
      address: {
        ...p.address,
        streetAddress: undefined,
        postalCode: '******',
      },
      // Remove sensitive site attachments / internal deeds
      plotDetails: {
        ...p.plotDetails,
        attachments: [],
        soilNotes: undefined,
      },
    }))
}

// ─────────────────────────────────────────────────────────────────────────────
// Quotation Operations
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns all quotations submitted for a specific project.
 * Enforces that only the authenticated project owner can retrieve quotations for their project.
 */
export function getQuotationsForProject(projectId: string, ownerUserId?: string): Quotation[] {
  const authenticatedOwnerId = assertAuthenticatedUserId(
    ownerUserId,
    'view project quotations'
  )
  const store = getDemoStore()
  const project = store.projects.find((p) => p.id === projectId)
  if (!project) {
    return []
  }
  if (project.ownerId !== authenticatedOwnerId) {
    throw new Error(
      'Permission denied: only the project owner can view quotations for this project.'
    )
  }
  return store.quotations.filter((q) => q.projectId === projectId)
}

/**
 * Returns all quotations submitted by a contractor.
 * Strictly requires both contractor profile ID and authenticated contractor account ID.
 */
export function getQuotationsByContractor(
  contractorId: string,
  contractorAccountId?: string
): Quotation[] {
  const authenticatedAccountId = assertAuthenticatedUserId(
    contractorAccountId,
    'list contractor quotations'
  )
  if (!contractorId || !contractorId.trim()) {
    return []
  }
  const store = getDemoStore()
  return store.quotations.filter(
    (q) =>
      q.contractorId === contractorId &&
      q.contractorAccountId === authenticatedAccountId
  )
}

/**
 * Submits a new quotation against a published project brief.
 * Enforces authentication, project existence, published visibility, and anti-self-dealing.
 */
export function submitDemoQuotation(
  data: Omit<Quotation, 'id' | 'status' | 'submittedAt' | 'decidedAt' | 'rejectionReason'>,
  contractorAccountId?: string,
  contractorProfileAccountId?: string
): Quotation {
  const authenticatedContractorId = assertAuthenticatedUserId(
    contractorAccountId,
    'submit quotation'
  )

  const profileOwnerId = assertAuthenticatedUserId(
    contractorProfileAccountId,
    'verify contractor profile ownership'
  )
  if (authenticatedContractorId !== profileOwnerId) {
    throw new Error(
      'Account identity mismatch: authenticated user ID does not match the active contractor profile account ID.'
    )
  }

  if (!data.projectId || !data.projectId.trim()) {
    throw new Error('Invalid quotation: target project ID is required.')
  }
  if (!data.contractorId || !data.contractorId.trim()) {
    throw new Error('Invalid quotation: contractor profile ID is required.')
  }

  const store = getDemoStore()
  const storedContractorProfile = store.profiles.find(
    (p) => p.id === data.contractorId && p.role === 'contractor'
  )
  if (
    storedContractorProfile &&
    storedContractorProfile.accountId !== authenticatedContractorId
  ) {
    throw new Error(
      'Account identity mismatch: contractor profile does not belong to the authenticated account.'
    )
  }

  const project = store.projects.find((p) => p.id === data.projectId)

  // 1. Project must exist
  if (!project) {
    throw new Error('Cannot submit quotation: the target project does not exist.')
  }

  // 2. Project must be published and not sample data
  if (project.isSampleData) {
    throw new Error('Cannot submit quotation: sample fixture projects cannot receive quotations.')
  }
  if (project.visibility !== 'published') {
    throw new Error(
      `Cannot submit quotation: project "${project.name}" is currently "${project.visibility || 'draft'}" and must be published to the marketplace first.`
    )
  }

  // 3. Anti-self-dealing check
  if (project.ownerId === authenticatedContractorId) {
    throw new Error(
      'Self-dealing prohibited: Homeowners cannot submit quotations for their own project.'
    )
  }

  const newQuotation: Quotation = {
    ...data,
    id: generateStableId('quote'),
    contractorAccountId: authenticatedContractorId,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
    isSampleData: false,
  }

  const existingIdx = store.quotations.findIndex(
    (q) => q.projectId === data.projectId && q.contractorId === data.contractorId
  )

  if (existingIdx >= 0) {
    store.quotations[existingIdx] = {
      ...store.quotations[existingIdx],
      ...newQuotation,
      id: store.quotations[existingIdx].id, // preserve stable ID
    }
  } else {
    store.quotations = [newQuotation, ...store.quotations]
  }

  saveDemoStore(store)
  return newQuotation
}

/**
 * Accepts a quotation and enforces the single-winner constraint.
 */
export function acceptDemoQuotation(
  quotationId: string,
  projectId: string
): { success: boolean; awardedContractorId: string; awardedContractorName: string } {
  const store = getDemoStore()
  let winningContractorId = ''
  let winningContractorName = ''
  const now = new Date().toISOString()

  store.quotations = store.quotations.map((q) => {
    if (q.projectId !== projectId) return q

    if (q.id === quotationId) {
      winningContractorId = q.contractorId
      winningContractorName = q.contractorBusiness || q.contractorName
      return {
        ...q,
        status: 'accepted' as const,
        decidedAt: now,
      }
    }

    // Atomically reject other open bids for this project
    if (q.status === 'submitted' || q.status === 'under_review') {
      return {
        ...q,
        status: 'rejected' as const,
        decidedAt: now,
        rejectionReason: 'Another contractor quotation was selected.',
      }
    }

    return q
  })

  // Award the project
  const pIdx = store.projects.findIndex((p) => p.id === projectId)
  if (pIdx >= 0) {
    store.projects[pIdx] = {
      ...store.projects[pIdx],
      awardedContractorId: winningContractorId,
      awardedContractorName: winningContractorName,
      status: 'Under Construction',
      updatedAt: now,
    }
  }

  saveDemoStore(store)

  return {
    success: true,
    awardedContractorId: winningContractorId,
    awardedContractorName: winningContractorName,
  }
}

/**
 * Rejects an individual quotation.
 */
export function rejectDemoQuotation(
  quotationId: string,
  _projectId?: string,
  reason = 'Homeowner declined quotation terms.'
): void {
  const store = getDemoStore()
  const now = new Date().toISOString()

  store.quotations = store.quotations.map((q) => {
    if (q.id === quotationId) {
      return {
        ...q,
        status: 'rejected' as const,
        decidedAt: now,
        rejectionReason: reason,
      }
    }
    return q
  })

  saveDemoStore(store)
}

// ─────────────────────────────────────────────────────────────────────────────
// Profile Operations
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Retrieves a user profile for a given account ID and optional role.
 */
export function getDemoUserProfile(accountId: string, role?: UserRole): UserProfile | null {
  const store = getDemoStore()
  if (role) {
    return store.profiles.find((p) => p.accountId === accountId && p.role === role) || null
  }
  return store.profiles.find((p) => p.accountId === accountId) || null
}

/**
 * Saves a user profile to the demo store. Requires a valid authenticated account ID.
 */
export function saveDemoUserProfile(profile: UserProfile, accountId: string): UserProfile {
  const authenticatedAccountId = assertAuthenticatedUserId(accountId, 'save user profile')

  const store = getDemoStore()
  const now = new Date().toISOString()

  const profileToSave: UserProfile = {
    ...profile,
    id: profile.id || generateStableId('profile'),
    accountId: authenticatedAccountId,
    createdAt: profile.createdAt || now,
    updatedAt: now,
    isSampleData: false,
  }

  const existingIdx = store.profiles.findIndex(
    (p) => p.accountId === authenticatedAccountId && p.role === profile.role
  )

  if (existingIdx >= 0) {
    store.profiles[existingIdx] = {
      ...store.profiles[existingIdx],
      ...profileToSave,
      id: store.profiles[existingIdx].id,
    }
  } else {
    store.profiles.push(profileToSave)
  }

  saveDemoStore(store)
  return profileToSave
}
