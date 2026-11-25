/**
 * OLTREX — Project Synchronization & Marketplace Lifecycle Service
 * Handles project publishing, contractor awarding, and Supabase / LocalStorage synchronization.
 */

import type { Project, ProjectVisibility } from '../types/project'
import { getStoredProjects, saveStoredProjects } from '../data/sampleProjects'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isDemoMode } from './demoMode'
import { syncLocalDocumentsToCloud } from './documentStorage'
import {
  saveDemoProject,
  getProjectsForHomeowner,
  setDemoProjectVisibility,
  awardDemoProject,
  getMarketplacePublishedProjects as getDemoMarketplaceProjects,
} from './demoStore'

export const PROJECT_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Checks whether a project ID is a valid RFC-4122 UUID string.
 */
export function isValidUuid(value: string | undefined | null): value is string {
  return Boolean(value && PROJECT_UUID_REGEX.test(value.trim()))
}

/**
 * Generates a permanent RFC-4122 v4 UUID for new projects.
 */
export function generateProjectUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16)
    crypto.getRandomValues(bytes)
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function mapCloudProjectRow(
  row: Record<string, any>,
  baseProject?: Partial<Project>,
  fallbackOwnerId?: string
): Project {
  const createdAtRaw = typeof row.created_at === 'string' ? row.created_at : baseProject?.createdAt || ''
  const updatedAtRaw = typeof row.updated_at === 'string' ? row.updated_at : baseProject?.updatedAt || ''

  return {
    ...(baseProject || {}),
    id: row.id,
    ownerId: row.owner_id || baseProject?.ownerId || fallbackOwnerId,
    name: row.name,
    clientName: row.client_name || '',
    description: row.description || '',
    address: row.address || baseProject?.address || {},
    status: row.status || baseProject?.status || 'In Planning',
    houseType: row.house_type || '',
    architecturalStyle: row.architectural_style || '',
    floorsConfig: row.floors || [],
    plotDetails: row.plot_details || baseProject?.plotDetails || {},
    targetBudget: Number(row.target_budget) || 0,
    currency: {
      code: row.currency_code || baseProject?.currency?.code || 'INR',
      symbol: row.currency_symbol || baseProject?.currency?.symbol || '₹',
      name: row.currency_name || baseProject?.currency?.name || 'Indian Rupee',
    },
    budgetCategories: baseProject?.budgetCategories || [],
    budgetLineItems: baseProject?.budgetLineItems || [],
    milestones: baseProject?.milestones || [],
    team: baseProject?.team || [],
    createdAt: createdAtRaw,
    updatedAt: updatedAtRaw,
    targetCompletionDate: row.target_completion_date || undefined,
    visibility: row.visibility || 'draft',
    publishedAt: row.published_at || undefined,
    awardedContractorId: row.awarded_contractor_id || undefined,
    isSampleData: false,
  } as Project
}

/**
 * Publishes a project brief to the contractor marketplace.
 * Only published projects can receive contractor bids and appear in the marketplace.
 */
export async function setProjectVisibility(
  projectId: string,
  visibility: ProjectVisibility,
  userId?: string
): Promise<Project | null> {
  if (isDemoMode) {
    return setDemoProjectVisibility(projectId, visibility, userId)
  }

  const now = new Date().toISOString()

  // Cloud sync if configured
  if (isSupabaseConfigured && supabase) {
    if (!isValidUuid(projectId)) {
      throw new Error(
        `Invalid project ID "${projectId || '(missing)'}": cannot update visibility without a valid permanent UUID.`
      )
    }

    let query = supabase
      .from('projects')
      .update({
        visibility,
        published_at: visibility === 'published' ? now : null,
        updated_at: now,
      })
      .eq('id', projectId)

    if (userId) {
      query = query.eq('owner_id', userId)
    }

    const { data, error } = await query.select().single()

    if (error) {
      throw new Error(`Failed to update project visibility: ${error.message}`)
    }

    if (data) {
      const projects = getStoredProjects()
      const idx = projects.findIndex((p) => p.id === projectId)
      const updatedProject = mapCloudProjectRow(
        data,
        idx >= 0 ? projects[idx] : undefined,
        userId
      )
      if (idx >= 0) {
        projects[idx] = updatedProject
        saveStoredProjects(projects)
      }
      return updatedProject
    }
  }

  // Local storage update
  const projects = getStoredProjects()
  const idx = projects.findIndex((p) => p.id === projectId)
  if (idx === -1) return null

  const updated: Project = {
    ...projects[idx],
    visibility,
    publishedAt: visibility === 'published' ? now : undefined,
    updatedAt: now.split('T')[0],
  }

  projects[idx] = updated
  saveStoredProjects(projects)
  return updated
}

/**
 * Assigns / awards a project to a selected contractor following accepted quotation.
 */
export async function awardProjectContract(
  projectId: string,
  contractorId: string,
  contractorName: string
): Promise<Project | null> {
  if (isDemoMode) {
    return awardDemoProject(projectId, contractorId, contractorName)
  }

  const now = new Date().toISOString()

  // Cloud sync if configured
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('projects')
        .update({
          awarded_contractor_id: contractorId,
          status: 'Under Construction',
          updated_at: now,
        })
        .eq('id', projectId)
    } catch (err) {
      console.warn('[OLTREX] Supabase project contract award error:', err)
    }
  }

  const projects = getStoredProjects()
  const idx = projects.findIndex((p) => p.id === projectId)
  if (idx === -1) return null

  const updated: Project = {
    ...projects[idx],
    status: 'Under Construction',
    awardedContractorId: contractorId,
    awardedContractorName: contractorName,
    updatedAt: now.split('T')[0],
  }

  projects[idx] = updated
  saveStoredProjects(projects)
  return updated
}

/**
 * Saves or updates a project to Supabase PostgreSQL cloud storage.
 */
export async function saveProjectToCloud(
  project: Project,
  userId: string
): Promise<Project | null> {
  if (isDemoMode) {
    return saveDemoProject(project, userId)
  }

  if (!isSupabaseConfigured || !supabase || !userId) {
    return null
  }

  if (!isValidUuid(project.id)) {
    throw new Error(
      `Invalid project ID "${project.id || '(missing)'}": cloud persistence requires a permanent UUID.`
    )
  }

  if (project.ownerId && project.ownerId !== userId) {
    throw new Error('Permission denied: project owner ID does not match the authenticated account.')
  }

  const ownerId = project.ownerId || userId
  const now = new Date().toISOString()

  try {
    const payload: Record<string, unknown> = {
      id: project.id,
      owner_id: ownerId,
      name: project.name,
      client_name: project.clientName || null,
      description: project.description || null,
      status: project.status,
      target_completion_date: project.targetCompletionDate || null,
      house_type: project.houseType || null,
      architectural_style: project.architecturalStyle || null,
      target_budget: project.targetBudget || 0,
      currency_code: project.currency?.code || 'INR',
      currency_symbol: project.currency?.symbol || '₹',
      currency_name: project.currency?.name || 'Indian Rupee',
      address: project.address || {},
      plot_details: project.plotDetails || {},
      floors: project.floorsConfig || [],
      visibility: project.visibility || 'draft',
      published_at: project.publishedAt || null,
      awarded_contractor_id: project.awardedContractorId || null,
      updated_at: now,
    }

    const { data, error } = await supabase
      .from('projects')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single()

    if (error || !data) {
      throw new Error(
        `Failed to save project to cloud: ${error?.message || 'No project record was returned.'}`
      )
    }

    let finalRow = data
    let syncedPlotDetails = project.plotDetails || {}
    const rawAttachments = syncedPlotDetails.attachments || []

    if (rawAttachments.some((a) => !a.storagePath)) {
      const syncedAttachments = await syncLocalDocumentsToCloud(data.id, rawAttachments)
      syncedPlotDetails = {
        ...syncedPlotDetails,
        attachments: syncedAttachments,
      }

      const { data: updatedData, error: updateError } = await supabase
        .from('projects')
        .update({
          plot_details: syncedPlotDetails,
          updated_at: new Date().toISOString(),
        })
        .eq('id', data.id)
        .eq('owner_id', ownerId)
        .select()
        .single()

      if (updateError || !updatedData) {
        throw new Error(
          `Failed to save synchronized attachment metadata: ${updateError?.message || 'No updated project record was returned.'}`
        )
      }

      finalRow = updatedData
    }

    return mapCloudProjectRow(
      finalRow,
      {
        ...project,
        plotDetails: syncedPlotDetails,
      },
      ownerId
    )
  } catch (err) {
    throw err instanceof Error ? err : new Error('Failed to save project to cloud.')
  }
}

/**
 * Loads all projects owned by the authenticated user from Supabase.
 */
export async function loadUserProjectsFromCloud(userId: string): Promise<Project[]> {
  if (isDemoMode) {
    return getProjectsForHomeowner(userId)
  }

  if (!isSupabaseConfigured || !supabase || !userId) {
    return []
  }

  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('owner_id', userId)
      .order('updated_at', { ascending: false })

    if (!error && data) {
      return data.map((d) => ({
        id: d.id,
        ownerId: d.owner_id || userId,
        name: d.name,
        clientName: d.client_name || '',
        description: d.description || '',
        address: d.address || {},
        status: d.status || 'In Planning',
        houseType: d.house_type || '',
        architecturalStyle: d.architectural_style || '',
        floorsConfig: d.floors || [],
        plotDetails: d.plot_details || {},
        targetBudget: Number(d.target_budget) || 0,
        currency: {
          code: d.currency_code || 'INR',
          symbol: d.currency_symbol || '₹',
          name: d.currency_name || 'Indian Rupee',
        },
        budgetCategories: [],
        budgetLineItems: [],
        milestones: [],
        team: [],
        createdAt: d.created_at,
        updatedAt: d.updated_at,
        targetCompletionDate: d.target_completion_date,
        visibility: d.visibility || 'draft',
        publishedAt: d.published_at,
        awardedContractorId: d.awarded_contractor_id,
        isSampleData: false,
      }))
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to load projects from cloud:', err)
  }
  return []
}

/**
 * Returns all published projects discoverable by contractors in the marketplace.
 */
export async function getMarketplacePublishedProjects(currentUserId?: string): Promise<Project[]> {
  if (isDemoMode) {
    return getDemoMarketplaceProjects(currentUserId)
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const [{ data, error }, ownRes] = await Promise.all([
        supabase
          .from('marketplace_projects')
          .select('*')
          .order('published_at', { ascending: false }),
        currentUserId
          ? supabase.from('projects').select('id').eq('owner_id', currentUserId)
          : Promise.resolve({ data: [], error: null }),
      ])

      const ownProjectIds = new Set(
        (ownRes.data || []).map((row: { id: string }) => row.id)
      )

      if (!error && data) {
        // Return mapped projects from sanitized marketplace_projects view
        return data
          .filter((d) => !ownProjectIds.has(d.id))
          .map((d) => ({
            id: d.id,
            name: d.name,
            clientName: 'Homeowner',
            description: d.description || '',
            address: d.address || d.general_location || {},
            status: d.status || 'In Planning',
            houseType: d.house_type || '',
            architecturalStyle: d.architectural_style || '',
            floorsConfig: d.floors || d.floors_schedule || [],
            plotDetails: d.plot_details || d.construction_plot_specs || {},
            targetBudget: Number(d.target_budget) || 0,
            currency: {
              code: d.currency_code || 'INR',
              symbol: d.currency_symbol || '₹',
              name: d.currency_name || 'Indian Rupee',
            },
            budgetCategories: [],
            budgetLineItems: [],
            milestones: [],
            team: [],
            createdAt: d.published_at || new Date().toISOString(),
            updatedAt: d.published_at || new Date().toISOString(),
            targetCompletionDate: d.target_completion_date,
            visibility: 'published' as const,
            publishedAt: d.published_at,
            isSampleData: false,
          }))
      }
    } catch (err) {
      console.warn('[OLTREX] Failed to load marketplace projects:', err)
    }
    return []
  }

  const all = getStoredProjects()
  return all.filter((p) => p.visibility === 'published' && !p.isSampleData)
}
