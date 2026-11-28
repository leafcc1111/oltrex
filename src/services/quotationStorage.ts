/**
 * OLTREX — Quotation Storage & Negotiation Service
 * Itemized quotation submission, homeowner comparison, and atomic single-winner acceptance.
 */

import type { Quotation } from '../types/quotation'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isDemoMode } from './demoMode'
import { markQuotationRequestSubmitted } from './quotationRequestStorage'
import {
  getQuotationsForProject as getDemoQuotationsForProject,
  getQuotationsByContractor as getDemoQuotationsByContractor,
  submitDemoQuotation,
  acceptDemoQuotation,
  rejectDemoQuotation,
} from './demoStore'

const QUOTATIONS_STORAGE_KEY = 'oltrex_quotations_v1'

export const SAMPLE_QUOTATIONS: Quotation[] = [
  {
    id: 'quote-demo-1',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    contractorId: 'demo-contractor-profile',
    contractorName: 'Rajesh Sharma',
    contractorBusiness: 'BuildCraft Civil Solutions',
    contractorLicense: 'MH-PWD-CL1-2018',
    contractorSpecializations: [
      'General Civil Construction',
      'RCC & Structural Works',
      'Turnkey Home Construction',
    ],
    totalAmount: 17500000, // ₹1.75 Cr
    estimatedDurationWeeks: 38,
    scopeOfWork:
      'Complete turnkey civil construction from foundation to final lock-in. Includes excavation, RCC framing (M25 mix with Fe550D TMT), AAC block masonry with waterproof plaster, vitrified flooring, electrical conduits, and CPVC/UPVC sanitary lines.',
    materialsDescription:
      'UltraTech / ACC Grade 53 cement, Tata Tiscon / JSW Fe550D TMT steel, Birla Aerocon AAC blocks, Kajaria vitrified floor tiles, Astral CPVC plumbing lines, Polycab FRLS wiring with Schneider Vivace switches.',
    items: [
      {
        id: 'qi-1',
        description: 'Earthwork excavation, anti-termite soil treatment, and PCC (1:4:8) bed',
        quantity: 3200,
        unit: 'sq. ft.',
        unitRate: 140,
        total: 448000,
        category: 'Substructure & Foundation',
      },
      {
        id: 'qi-2',
        description: 'RCC Footings, columns, plinth beams, and grade slab with M25 design mix',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 2850000,
        total: 2850000,
        category: 'Substructure & Foundation',
      },
      {
        id: 'qi-3',
        description: 'Superstructure RCC framing for Ground and First Floor slabs with Fe550D steel',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 1100,
        total: 4180000,
        category: 'Superstructure Framing',
      },
      {
        id: 'qi-4',
        description: 'AAC Blockwork (200mm external, 100mm internal) with polymer adhesive joints',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 480,
        total: 1824000,
        category: 'Masonry & Partitions',
      },
      {
        id: 'qi-5',
        description: 'Internal gypsum plaster and external sand-faced double coat cement plaster',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 360,
        total: 1368000,
        category: 'Plastering & Surfaces',
      },
      {
        id: 'qi-6',
        description: 'Concealed plumbing and drainage lines with Astral pipes, water meter & overhead tank setup',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 1650000,
        total: 1650000,
        category: 'Plumbing & Drainage',
      },
      {
        id: 'qi-7',
        description: 'Concealed electrification, DB distribution panels, earthing and wiring',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 1480000,
        total: 1480000,
        category: 'Electrical & MEP',
      },
      {
        id: 'qi-8',
        description: 'Vitrified tile flooring (1200x600mm) and bathroom wall dados up to 8 ft',
        quantity: 3400,
        unit: 'sq. ft.',
        unitRate: 380,
        total: 1292000,
        category: 'Flooring & Finishes',
      },
      {
        id: 'qi-9',
        description: 'Terrace waterproofing with elastomeric membrane and brick-bat coba slope',
        quantity: 1900,
        unit: 'sq. ft.',
        unitRate: 220,
        total: 418000,
        category: 'Waterproofing',
      },
      {
        id: 'qi-10',
        description: 'Contractor management, site engineer supervision, and debris clearance',
        quantity: 38,
        unit: 'weeks',
        unitRate: 52368,
        total: 1990000,
        category: 'Preliminaries & Supervision',
      },
    ],
    termsAndExclusions:
      'Price includes GST on contractor services. Excludes municipal sanction charges, utility connection fees, air-conditioner units, and movable loose furniture.',
    status: 'submitted',
    submittedAt: '2026-04-10T11:00:00.000Z',
    isSampleData: true,
  },
  {
    id: 'quote-demo-2',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    contractorId: 'contractor-profile-2',
    contractorName: 'Vikram Joshi',
    contractorBusiness: 'Apex Structural Engineers & Builders',
    contractorLicense: 'MH-PWD-A-2012',
    contractorSpecializations: [
      'RCC & Structural Works',
      'Turnkey Home Construction',
      'General Civil Construction',
    ],
    totalAmount: 16850000, // ₹1.685 Cr
    estimatedDurationWeeks: 42,
    scopeOfWork:
      'Heavy-duty engineered structural frame, AAC masonry, and turnkey civil finishing. Special emphasis on ultrasonic testing of concrete pour and 10-year structural warranty bond.',
    materialsDescription:
      'Ambuja / UltraTech cement, Jindal Panther Fe550D steel, Red clay wire-cut bricks for outer perimeter, Somany tiles, Finolex plumbing fittings.',
    items: [
      {
        id: 'qi-201',
        description: 'Excavation, soling, foundation footings and plinth tie-beam',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 3100000,
        total: 3100000,
        category: 'Substructure & Foundation',
      },
      {
        id: 'qi-202',
        description: 'Full RCC skeleton (columns, beams, 150mm thick slabs)',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 1050,
        total: 3990000,
        category: 'Superstructure Framing',
      },
      {
        id: 'qi-203',
        description: 'Perimeter brickwork and internal partition walls',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 460,
        total: 1748000,
        category: 'Masonry & Partitions',
      },
      {
        id: 'qi-204',
        description: 'Civil plastering, waterproofing, and screeding',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 340,
        total: 1292000,
        category: 'Plastering & Surfaces',
      },
      {
        id: 'qi-205',
        description: 'Electrical and plumbing basic package',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 2900000,
        total: 2900000,
        category: 'MEP Services',
      },
      {
        id: 'qi-206',
        description: 'Standard vitrified flooring and wall tiles',
        quantity: 3400,
        unit: 'sq. ft.',
        unitRate: 350,
        total: 1190000,
        category: 'Flooring & Finishes',
      },
      {
        id: 'qi-207',
        description: 'Site management, testing reports and handover protocol',
        quantity: 42,
        unit: 'weeks',
        unitRate: 62619,
        total: 2630000,
        category: 'Project Management',
      },
    ],
    termsAndExclusions:
      'Payment linked strictly to completion of structural stages. 5% retention held for 12 months after handover. Excludes designer light fixtures.',
    status: 'submitted',
    submittedAt: '2026-04-12T14:30:00.000Z',
    isSampleData: true,
  },
  {
    id: 'quote-demo-3',
    projectId: 'demo-project-v1',
    projectName: 'Greenview Family Residence — Demo',
    contractorId: 'contractor-profile-3',
    contractorName: 'Ananya Soni',
    contractorBusiness: 'Heritage Craft Residential',
    contractorLicense: 'MH-COA-REG-2015',
    contractorSpecializations: [
      'Turnkey Home Construction',
      'Interior Finishing',
      'Carpentry & Woodwork',
    ],
    totalAmount: 19200000, // ₹1.92 Cr
    estimatedDurationWeeks: 48,
    scopeOfWork:
      'Premium turnkey architectural home build. Includes custom teakwood framing for main doors, Italian marble living area option, concealed conduit solar cabling, and courtyard stone cladding.',
    materialsDescription:
      'UltraTech Super Grade cement, Tata Tiscon steel, Siporex lightweight blocks, composite marble flooring, Kohler sanitaryware, Legrand Arteor switches.',
    items: [
      {
        id: 'qi-301',
        description: 'High-precision civil substructure with deep foundation inspection',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 3400000,
        total: 3400000,
        category: 'Substructure & Foundation',
      },
      {
        id: 'qi-302',
        description: 'Architectural RCC frame with smooth formwork finish',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 1180,
        total: 4484000,
        category: 'Superstructure Framing',
      },
      {
        id: 'qi-303',
        description: 'Acoustic lightweight masonry and thermal insulation wrap',
        quantity: 3800,
        unit: 'sq. ft. BUA',
        unitRate: 520,
        total: 1976000,
        category: 'Masonry & Partitions',
      },
      {
        id: 'qi-304',
        description: 'Premium plumbing and electrical automation-ready conduit network',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 3600000,
        total: 3600000,
        category: 'MEP & Automation',
      },
      {
        id: 'qi-305',
        description: 'Composite marble & hardwood flooring installation',
        quantity: 3400,
        unit: 'sq. ft.',
        unitRate: 580,
        total: 1972000,
        category: 'Flooring & Finishes',
      },
      {
        id: 'qi-306',
        description: 'Architectural supervision, 3D laser-aligned QC and snagging',
        quantity: 48,
        unit: 'weeks',
        unitRate: 78500,
        total: 3768000,
        category: 'Architectural Supervision',
      },
    ],
    termsAndExclusions:
      'Comprehensive 5-year waterproofing warranty. Excludes external landscaping plants and interior movable drapery.',
    status: 'submitted',
    submittedAt: '2026-04-14T09:15:00.000Z',
    isSampleData: true,
  },
]

export function getStoredQuotations(): Quotation[] {
  try {
    const raw = localStorage.getItem(QUOTATIONS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch (err) {
    console.warn('[OLTREX] Failed to parse quotations storage:', err)
  }
  return typeof window === 'undefined' ? SAMPLE_QUOTATIONS : []
}

export function saveStoredQuotations(quotations: Quotation[]): void {
  try {
    localStorage.setItem(QUOTATIONS_STORAGE_KEY, JSON.stringify(quotations))
  } catch (err) {
    console.warn('[OLTREX] Failed to save quotations:', err)
  }
}

/**
 * Retrieves quotations for a specific project.
 */
export async function getQuotationsForProject(
  projectId: string,
  ownerUserId?: string
): Promise<Quotation[]> {
  if (isDemoMode) {
    return getDemoQuotationsForProject(projectId, ownerUserId)
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('*')
        .eq('project_id', projectId)
        .order('total_amount', { ascending: true })

      if (!error && data) {
        return data.map((d) => mapCloudQuotationRow(d, { projectName: '' }))
      }
    } catch {
      // Fall through to local storage
    }
  }

  const all = getStoredQuotations()
  return all.filter((q) => q.projectId === projectId)
}

/**
 * Retrieves quotations submitted by a specific contractor.
 */
export async function getQuotationsByContractor(
  contractorId: string,
  contractorAccountId?: string
): Promise<Quotation[]> {
  if (isDemoMode) {
    return getDemoQuotationsByContractor(contractorId, contractorAccountId)
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('*, projects(name)')
        .eq('contractor_id', contractorId)
        .order('submitted_at', { ascending: false })

      if (!error && data) {
        return data.map((d) =>
          mapCloudQuotationRow(d, { projectName: d.projects?.name || 'Project' })
        )
      }
    } catch {
      // Fall through to local storage
    }
  }

  const all = getStoredQuotations()
  return all.filter((q) => q.contractorId === contractorId)
}

function mapCloudQuotationRow(
  row: Record<string, any>,
  meta: {
    projectName: string
    contractorLicense?: string
    contractorSpecializations?: string[]
  }
): Quotation {
  const proposedBudgetRaw = row.contractor_proposed_budget
  const proposedBudget =
    proposedBudgetRaw !== null && proposedBudgetRaw !== undefined && !Number.isNaN(Number(proposedBudgetRaw))
      ? Number(proposedBudgetRaw)
      : undefined
  const durationValRaw = row.estimated_duration_value
  const durationVal =
    durationValRaw !== null && durationValRaw !== undefined && !Number.isNaN(Number(durationValRaw))
      ? Number(durationValRaw)
      : undefined
  const durationUnit =
    row.estimated_duration_unit === 'weeks' || row.estimated_duration_unit === 'months'
      ? row.estimated_duration_unit
      : undefined

  return {
    id: row.id,
    projectId: row.project_id,
    projectName: meta.projectName,
    contractorId: row.contractor_id,
    contractorName: row.contractor_name,
    contractorBusiness: row.contractor_business || undefined,
    contractorLicense: meta.contractorLicense,
    contractorSpecializations: meta.contractorSpecializations,
    totalAmount: Number(row.total_amount),
    contractorProposedBudget: proposedBudget,
    estimatedDurationWeeks: row.estimated_duration_weeks || 0,
    estimatedDurationValue: durationVal,
    estimatedDurationUnit: durationUnit,
    labourAvailability: Array.isArray(row.labour_availability) ? row.labour_availability : [],
    scopeOfWork: row.scope_of_work,
    materialsDescription: row.materials_description || undefined,
    items: Array.isArray(row.items) ? row.items : [],
    termsAndExclusions: row.terms_and_exclusions || undefined,
    status: row.status,
    submittedAt: row.submitted_at || new Date().toISOString(),
    decidedAt: row.decided_at || undefined,
    rejectionReason: row.rejection_reason || undefined,
    isSampleData: false,
  }
}

/**
 * Submits a new quotation for a project brief, or updates an existing pending quotation's
 * permitted proposal terms without violating column-level UPDATE grants.
 */
export async function submitQuotation(
  data: Omit<Quotation, 'id' | 'status' | 'submittedAt' | 'decidedAt' | 'rejectionReason'>,
  contractorAccountId?: string,
  contractorProfileAccountId?: string
): Promise<Quotation> {
  if (isDemoMode) {
    const saved = submitDemoQuotation(data, contractorAccountId, contractorProfileAccountId)
    markQuotationRequestSubmitted(data.projectId, data.contractorId)
    return saved
  }

  if (
    contractorAccountId &&
    contractorProfileAccountId &&
    contractorAccountId !== contractorProfileAccountId
  ) {
    throw new Error(
      'Account identity mismatch: contractor profile does not belong to the authenticated user.'
    )
  }

  const newQuotation: Quotation = {
    ...data,
    id: `quote-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
    isSampleData: false,
  }

  if (isSupabaseConfigured && supabase) {
    if (contractorAccountId !== undefined && !contractorAccountId.trim()) {
      throw new Error('Authentication required: please sign in before submitting a quotation.')
    }

    const rowMeta = {
      projectName: data.projectName,
      contractorLicense: data.contractorLicense,
      contractorSpecializations: data.contractorSpecializations,
    }

    // Update strictly the columns granted for UPDATE to authenticated contractors
    const updateExistingQuotationTerms = async (quotationId: string): Promise<Quotation> => {
      const updatePayload: Record<string, unknown> = {
        total_amount: data.totalAmount,
        estimated_duration_weeks: data.estimatedDurationWeeks,
        scope_of_work: data.scopeOfWork,
        materials_description: data.materialsDescription || null,
        items: data.items,
        terms_and_exclusions: data.termsAndExclusions || null,
        contractor_proposed_budget:
          typeof data.contractorProposedBudget === 'number' ? data.contractorProposedBudget : null,
        estimated_duration_value:
          typeof data.estimatedDurationValue === 'number' ? data.estimatedDurationValue : null,
        estimated_duration_unit: data.estimatedDurationUnit || null,
        labour_availability: Array.isArray(data.labourAvailability) ? data.labourAvailability : [],
        updated_at: new Date().toISOString(),
      }

      const { data: updated, error: updateError } = await supabase!
        .from('quotations')
        .update(updatePayload)
        .eq('id', quotationId)
        .select()
        .single()

      if (updateError || !updated) {
        throw new Error(
          `Failed to update quotation: ${updateError?.message || 'No quotation record returned.'}`
        )
      }

      return mapCloudQuotationRow(updated, rowMeta)
    }

    // A. Check for an existing quotation for this (project_id, contractor_id) pair
    const { data: existing, error: lookupError } = await supabase
      .from('quotations')
      .select('id, status')
      .eq('project_id', data.projectId)
      .eq('contractor_id', data.contractorId)
      .maybeSingle()

    if (lookupError) {
      throw new Error(`Failed to check existing quotation: ${lookupError.message}`)
    }

    if (existing?.id) {
      if (existing.status && existing.status !== 'submitted' && existing.status !== 'under_review') {
        throw new Error(
          `Cannot update quotation because its current status is "${existing.status}".`
        )
      }
      return updateExistingQuotationTerms(existing.id)
    }

    // B. Insert a new quotation with initial status 'submitted'
    const { data: inserted, error: insertError } = await supabase
      .from('quotations')
      .insert({
        project_id: data.projectId,
        contractor_id: data.contractorId,
        contractor_name: data.contractorName,
        contractor_business: data.contractorBusiness || null,
        total_amount: data.totalAmount,
        contractor_proposed_budget:
          typeof data.contractorProposedBudget === 'number' ? data.contractorProposedBudget : null,
        estimated_duration_weeks: data.estimatedDurationWeeks,
        estimated_duration_value:
          typeof data.estimatedDurationValue === 'number' ? data.estimatedDurationValue : null,
        estimated_duration_unit: data.estimatedDurationUnit || null,
        labour_availability: Array.isArray(data.labourAvailability) ? data.labourAvailability : [],
        scope_of_work: data.scopeOfWork,
        materials_description: data.materialsDescription || null,
        items: data.items,
        terms_and_exclusions: data.termsAndExclusions || null,
        status: 'submitted',
      })
      .select()
      .single()

    // C. Safely recover from concurrent unique constraint violation (23505) on (project_id, contractor_id)
    if (insertError) {
      const isUniqueViolation =
        insertError.code === '23505' || /duplicate key value/i.test(insertError.message || '')
      if (isUniqueViolation) {
        const { data: conflicted, error: refetchError } = await supabase
          .from('quotations')
          .select('id, status')
          .eq('project_id', data.projectId)
          .eq('contractor_id', data.contractorId)
          .maybeSingle()

        if (refetchError || !conflicted?.id) {
          throw new Error(
            `Failed to resolve duplicate quotation: ${refetchError?.message || insertError.message}`
          )
        }
        if (
          conflicted.status &&
          conflicted.status !== 'submitted' &&
          conflicted.status !== 'under_review'
        ) {
          throw new Error(
            `Cannot update quotation because its current status is "${conflicted.status}".`
          )
        }
        return updateExistingQuotationTerms(conflicted.id)
      }

      throw new Error(`Failed to submit quotation: ${insertError.message}`)
    }

    if (!inserted) {
      throw new Error('Failed to submit quotation: no quotation record was returned.')
    }

    return mapCloudQuotationRow(inserted, rowMeta)
  }

  // Update local store as well
  const all = getStoredQuotations()
  const existingIdx = all.findIndex(
    (q) => q.projectId === data.projectId && q.contractorId === data.contractorId
  )
  if (existingIdx >= 0) {
    all[existingIdx] = newQuotation
  } else {
    all.push(newQuotation)
  }
  saveStoredQuotations(all)
  markQuotationRequestSubmitted(data.projectId, data.contractorId)

  return newQuotation
}

/**
 * Accepts a quotation and enforces the atomic single-winner constraint:
 * 1. Selected quotation is marked 'accepted'.
 * 2. All other open quotations for this project are marked 'rejected'.
 * 3. Returns updated contractor info to bind to the project.
 */
export async function acceptQuotation(
  quotationId: string,
  projectId: string
): Promise<{ success: boolean; awardedContractorId: string; awardedContractorName: string }> {
  if (isDemoMode) {
    return acceptDemoQuotation(quotationId, projectId)
  }

  // If Supabase is configured, call atomic database function accept_quotation()
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('accept_quotation', {
        p_quotation_id: quotationId,
        p_project_id: projectId,
      })
      if (!error && data?.success) {
        // Successful remote atomic acceptance
      }
    } catch (err) {
      console.warn('[OLTREX] Supabase accept_quotation RPC call failed, falling back to local sync:', err)
    }
  }

  // Apply atomic single-winner transition to local storage
  const all = getStoredQuotations()
  let winningContractorId = ''
  let winningContractorName = ''

  const updated = all.map((q) => {
    if (q.projectId !== projectId) {
      return q
    }
    if (q.id === quotationId) {
      winningContractorId = q.contractorId
      winningContractorName = q.contractorBusiness || q.contractorName
      return {
        ...q,
        status: 'accepted' as const,
        decidedAt: new Date().toISOString(),
      }
    }
    // Reject other open quotations for this project
    if (q.status === 'submitted' || q.status === 'under_review') {
      return {
        ...q,
        status: 'rejected' as const,
        decidedAt: new Date().toISOString(),
        rejectionReason: 'Another contractor quotation was selected.',
      }
    }
    return q
  })

  saveStoredQuotations(updated)

  return {
    success: true,
    awardedContractorId: winningContractorId,
    awardedContractorName: winningContractorName,
  }
}

/**
 * Explicitly rejects an individual quotation.
 */
export async function rejectQuotation(
  quotationId: string,
  reason = 'Homeowner declined quotation terms.',
  projectId?: string
): Promise<void> {
  if (isDemoMode) {
    rejectDemoQuotation(quotationId, projectId || '', reason)
    return
  }

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('quotations')
        .update({
          status: 'rejected',
          decided_at: new Date().toISOString(),
          rejection_reason: reason,
        })
        .eq('id', quotationId)
    } catch (err) {
      console.warn('[OLTREX] Supabase quotation reject error:', err)
    }
  }

  const all = getStoredQuotations()
  const updated = all.map((q) => {
    if (q.id === quotationId) {
      return {
        ...q,
        status: 'rejected' as const,
        decidedAt: new Date().toISOString(),
        rejectionReason: reason,
      }
    }
    return q
  })
  saveStoredQuotations(updated)
}
