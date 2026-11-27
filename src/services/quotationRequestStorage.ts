/**
 * OLTREX — Persistent Homeowner-to-Contractor Quotation Request Service
 * Manages quotation requests with Supabase PostgreSQL RLS/RPC and local/demo fallback.
 */

import type { QuotationRequest } from '../types/quotation'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isDemoMode } from './demoMode'
import { getDemoStore, getProjectsForHomeowner } from './demoStore'
import { getStoredProjects } from '../data/sampleProjects'

const REQUESTS_STORAGE_KEY = 'oltrex_quotation_requests_v1'

export function getStoredQuotationRequests(): QuotationRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse quotation requests:', err)
  }
  return []
}

export function saveStoredQuotationRequests(requests: QuotationRequest[]): void {
  try {
    localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests))
  } catch (err) {
    console.warn('[OLTREX] Failed to save quotation requests:', err)
  }
}

export interface RequestQuotationResult {
  createdProjectIds: string[]
  alreadyRequestedProjectIds: string[]
}

/**
 * Creates persistent quotation requests for one or more published homeowner projects
 * addressed to a specific contractor profile.
 */
export async function requestContractorQuotations(
  contractorId: string,
  projectIds: string[],
  homeownerUserId: string
): Promise<RequestQuotationResult> {
  if (!homeownerUserId || !homeownerUserId.trim()) {
    throw new Error('Authentication required: please sign in to request quotations.')
  }
  if (!contractorId || !contractorId.trim()) {
    throw new Error('Invalid contractor profile ID.')
  }
  if (!Array.isArray(projectIds) || projectIds.length === 0) {
    throw new Error('Please select at least one eligible published project.')
  }

  if (!isDemoMode && isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('request_contractor_quotations', {
      p_contractor_id: contractorId,
      p_project_ids: projectIds,
    })

    if (error) {
      throw new Error(`Failed to send quotation request: ${error.message}`)
    }

    return {
      createdProjectIds: Array.isArray(data?.createdProjectIds) ? data.createdProjectIds : [],
      alreadyRequestedProjectIds: Array.isArray(data?.alreadyRequestedProjectIds)
        ? data.alreadyRequestedProjectIds
        : [],
    }
  }

  // Demo Mode / Local Fallback with strict ownership, eligibility, and anti-self-dealing checks
  const ownedProjects = isDemoMode
    ? getProjectsForHomeowner(homeownerUserId)
    : getStoredProjects().filter((p) => p.ownerId === homeownerUserId)

  if (isDemoMode) {
    const store = getDemoStore()
    const targetProfile = store.profiles.find(
      (p) => p.id === contractorId && p.role === 'contractor'
    )
    if (targetProfile && targetProfile.accountId === homeownerUserId) {
      throw new Error(
        'Self-dealing prohibited: you cannot request a quotation from your own contractor profile.'
      )
    }
  }

  const allRequests = getStoredQuotationRequests()
  const now = new Date().toISOString()
  const createdProjectIds: string[] = []
  const alreadyRequestedProjectIds: string[] = []

  for (const pid of projectIds) {
    const proj = ownedProjects.find((p) => p.id === pid)
    if (!proj) {
      throw new Error(`Permission denied: project "${pid}" does not belong to your account.`)
    }
    if (
      proj.visibility !== 'published' ||
      proj.isSampleData ||
      (proj.status !== 'In Planning' && proj.status !== 'Permitting') ||
      Boolean(proj.awardedContractorId)
    ) {
      throw new Error(
        `Project "${proj.name}" must be published and open for bidding before requesting a quotation.`
      )
    }

    const exists = allRequests.find(
      (r) => r.projectId === pid && r.contractorId === contractorId
    )
    if (exists) {
      alreadyRequestedProjectIds.push(pid)
    } else {
      allRequests.unshift({
        id: `qr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        projectId: pid,
        homeownerId: homeownerUserId,
        contractorId,
        status: 'requested',
        requestedAt: now,
        createdAt: now,
        updatedAt: now,
      })
      createdProjectIds.push(pid)
    }
  }

  saveStoredQuotationRequests(allRequests)
  return { createdProjectIds, alreadyRequestedProjectIds }
}

function mapCloudRequestRow(row: Record<string, any>): QuotationRequest {
  return {
    id: row.id,
    projectId: row.project_id,
    homeownerId: row.homeowner_id,
    contractorId: row.contractor_id,
    status: row.status,
    requestedAt: row.requested_at || row.created_at || new Date().toISOString(),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/**
 * Fetches quotation requests addressed to the currently authenticated contractor profile.
 */
export async function getRequestsForContractor(
  contractorId: string,
  contractorAccountId?: string
): Promise<QuotationRequest[]> {
  if (!contractorId) return []

  if (!isDemoMode && isSupabaseConfigured && supabase) {
    if (!contractorAccountId) return []
    const { data, error } = await supabase
      .from('quotation_requests')
      .select('*')
      .eq('contractor_id', contractorId)
      .order('requested_at', { ascending: false })

    if (error) {
      console.warn('[OLTREX] Failed to load contractor quotation requests:', error.message)
      return []
    }
    return (data || []).map(mapCloudRequestRow)
  }

  return getStoredQuotationRequests().filter((r) => r.contractorId === contractorId)
}

/**
 * Fetches quotation requests initiated by the currently authenticated homeowner.
 */
export async function getRequestsForHomeowner(
  homeownerUserId: string
): Promise<QuotationRequest[]> {
  if (!homeownerUserId) return []

  if (!isDemoMode && isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('quotation_requests')
      .select('*')
      .eq('homeowner_id', homeownerUserId)
      .order('requested_at', { ascending: false })

    if (error) {
      console.warn('[OLTREX] Failed to load homeowner quotation requests:', error.message)
      return []
    }
    return (data || []).map(mapCloudRequestRow)
  }

  return getStoredQuotationRequests().filter((r) => r.homeownerId === homeownerUserId)
}

/**
 * Marks any matching pending request as quotation_submitted in local/demo store
 * (Supabase handles this automatically via database trigger as well).
 */
export function markQuotationRequestSubmitted(projectId: string, contractorId: string): void {
  const all = getStoredQuotationRequests()
  let changed = false
  const now = new Date().toISOString()
  const updated = all.map((r) => {
    if (r.projectId === projectId && r.contractorId === contractorId && r.status === 'requested') {
      changed = true
      return { ...r, status: 'quotation_submitted' as const, updatedAt: now }
    }
    return r
  })
  if (changed) {
    saveStoredQuotationRequests(updated)
  }
}
