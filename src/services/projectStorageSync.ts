/**
 * OLTREX — Project Synchronization & Marketplace Lifecycle Service
 * Handles project publishing, contractor awarding, and Supabase / LocalStorage synchronization.
 */

import type { Project, ProjectVisibility } from '../types/project'
import { getStoredProjects, saveStoredProjects } from '../data/sampleProjects'
import { supabase, isSupabaseConfigured } from './supabaseClient'

/**
 * Publishes a project brief to the contractor marketplace.
 * Only published projects can receive contractor bids and appear in the marketplace.
 */
export async function setProjectVisibility(
  projectId: string,
  visibility: ProjectVisibility
): Promise<Project | null> {
  const now = new Date().toISOString()

  // Cloud sync if configured
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('projects')
        .update({
          visibility,
          published_at: visibility === 'published' ? now : null,
          updated_at: now,
        })
        .eq('id', projectId)
    } catch (err) {
      console.warn('[OLTREX] Supabase project visibility update error:', err)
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
  if (!isSupabaseConfigured || !supabase || !userId) {
    return null
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(project.id)
    const payload: Record<string, unknown> = {
      owner_id: userId,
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
      updated_at: new Date().toISOString(),
    }

    if (isUuid) {
      payload.id = project.id
    }

    const { data, error } = await supabase
      .from('projects')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single()

    if (!error && data) {
      return {
        ...project,
        id: data.id,
        isSampleData: false,
      }
    }
  } catch (err) {
    console.warn('[OLTREX] Supabase project upsert error, falling back locally:', err)
  }
  return null
}

/**
 * Loads all projects owned by the authenticated user from Supabase.
 */
export async function loadUserProjectsFromCloud(userId: string): Promise<Project[]> {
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
export async function getMarketplacePublishedProjects(): Promise<Project[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('visibility', 'published')
        .order('published_at', { ascending: false })

      if (!error && data && data.length > 0) {
        // Return mapped projects from cloud
        return data.map((d) => ({
          id: d.id,
          name: d.name,
          clientName: d.client_name || 'Homeowner',
          description: d.description || '',
          address: d.address || {},
          status: d.status,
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
          visibility: d.visibility,
          publishedAt: d.published_at,
          awardedContractorId: d.awarded_contractor_id,
          isSampleData: false,
        }))
      }
    } catch {
      // Fallback to local published projects
    }
  }

  const all = getStoredProjects()
  return all.filter((p) => p.visibility === 'published' && !p.isSampleData)
}
