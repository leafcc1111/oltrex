/**
 * OLTREX — Production Data Backup & Cleanup Service
 *
 * 1. Backs up existing localStorage state before performing any modifications.
 * 2. Purges preloaded fictional demo records (projects, profiles, contractors, quotations, transactions).
 * 3. Preserves all genuine user accounts, authenticated records, and custom user projects.
 * 4. Completely isolated from destructive SQL operations (never touches production database).
 */

const BACKUP_STORAGE_KEY = 'oltrex_backup_pre_cleanup_v1'
const CLEANUP_COMPLETED_KEY = 'oltrex_production_cleanup_done_v1'

const STORAGE_KEYS = {
  projects: 'oltrex_projects_store_v2',
  profiles: 'oltrex_profiles_v1',
  activeRole: 'oltrex_active_role',
  activeProfile: 'oltrex_active_profile_id',
  directory: 'oltrex_contractor_directory_v1',
  quotations: 'oltrex_quotations_v1',
  transactions: 'oltrex_finance_transactions_v1',
  allocations: 'oltrex_finance_allocations_v1',
  supplierOrders: 'oltrex_finance_supplier_orders_v1',
  labourPayments: 'oltrex_finance_labour_payments_v1',
}

export interface BackupPayload {
  timestamp: string
  records: Record<string, string | null>
}

/**
 * Creates an immutable backup of all local OLTREX storage items in localStorage.
 */
export function backupExistingData(): BackupPayload | null {
  if (typeof localStorage === 'undefined') return null

  try {
    const records: Record<string, string | null> = {}
    for (const [name, key] of Object.entries(STORAGE_KEYS)) {
      records[name] = localStorage.getItem(key)
    }

    const payload: BackupPayload = {
      timestamp: new Date().toISOString(),
      records,
    }

    // Only backup if no prior backup exists, or refresh if requested
    if (!localStorage.getItem(BACKUP_STORAGE_KEY)) {
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(payload))
      console.info('[OLTREX] Existing storage backed up successfully to:', BACKUP_STORAGE_KEY)
    }

    return payload
  } catch (err) {
    console.warn('[OLTREX] Failed to create localStorage backup:', err)
    return null
  }
}

/**
 * Removes sample and demo fixtures from localStorage while preserving real user records.
 */
export function cleanProductionStorage(): {
  cleaned: boolean
  projectsRemoved: number
  profilesRemoved: number
  quotationsRemoved: number
} {
  if (typeof localStorage === 'undefined') {
    return { cleaned: false, projectsRemoved: 0, profilesRemoved: 0, quotationsRemoved: 0 }
  }

  // Ensure backup is created first
  backupExistingData()

  let projectsRemoved = 0
  let profilesRemoved = 0
  let quotationsRemoved = 0

  try {
    // 1. Clean Projects Store
    const rawProjects = localStorage.getItem(STORAGE_KEYS.projects)
    if (rawProjects) {
      const parsed = JSON.parse(rawProjects)
      if (Array.isArray(parsed)) {
        const initialCount = parsed.length
        const realProjects = parsed.filter(
          (p) => !p.isSampleData && p.id !== 'demo-project-v1' && !p.id.startsWith('demo-')
        )
        projectsRemoved = initialCount - realProjects.length
        localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(realProjects))
      }
    }

    // 2. Clean Profiles Store
    const rawProfiles = localStorage.getItem(STORAGE_KEYS.profiles)
    if (rawProfiles) {
      const parsed = JSON.parse(rawProfiles)
      if (Array.isArray(parsed)) {
        const initialCount = parsed.length
        const realProfiles = parsed.filter(
          (p) =>
            !p.isSampleData &&
            p.id !== 'demo-homeowner-profile' &&
            p.id !== 'demo-contractor-profile' &&
            !p.id.startsWith('demo-')
        )
        profilesRemoved = initialCount - realProfiles.length
        localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(realProfiles))

        // If active profile was a demo profile, clear active pointer
        const activeProfileId = localStorage.getItem(STORAGE_KEYS.activeProfile)
        if (activeProfileId?.startsWith('demo-')) {
          localStorage.removeItem(STORAGE_KEYS.activeProfile)
        }
      }
    }

    // 3. Clean Contractor Directory
    const rawDirectory = localStorage.getItem(STORAGE_KEYS.directory)
    if (rawDirectory) {
      const parsed = JSON.parse(rawDirectory)
      if (Array.isArray(parsed)) {
        const realContractors = parsed.filter(
          (c) =>
            !c.isSampleData &&
            c.id !== 'demo-contractor-profile' &&
            !c.id.startsWith('contractor-profile-')
        )
        localStorage.setItem(STORAGE_KEYS.directory, JSON.stringify(realContractors))
      }
    }

    // 4. Clean Quotations Store
    const rawQuotes = localStorage.getItem(STORAGE_KEYS.quotations)
    if (rawQuotes) {
      const parsed = JSON.parse(rawQuotes)
      if (Array.isArray(parsed)) {
        const initialCount = parsed.length
        const realQuotes = parsed.filter(
          (q) => !q.isSampleData && !q.id.startsWith('quote-demo-')
        )
        quotationsRemoved = initialCount - realQuotes.length
        localStorage.setItem(STORAGE_KEYS.quotations, JSON.stringify(realQuotes))
      }
    }

    // 5. Clean Transactions Store
    const rawTxs = localStorage.getItem(STORAGE_KEYS.transactions)
    if (rawTxs) {
      const parsed = JSON.parse(rawTxs)
      if (Array.isArray(parsed)) {
        const realTxs = parsed.filter(
          (t) => !t.id.startsWith('tx-demo-') && t.projectId !== 'demo-project-v1'
        )
        localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(realTxs))
      }
    }

    // 6. Clean Allocations Store
    const rawAlloc = localStorage.getItem(STORAGE_KEYS.allocations)
    if (rawAlloc) {
      const parsed = JSON.parse(rawAlloc)
      if (Array.isArray(parsed)) {
        const realAlloc = parsed.filter(
          (a) => a.projectId !== 'demo-project-v1' && !a.id.startsWith('alloc-')
        )
        localStorage.setItem(STORAGE_KEYS.allocations, JSON.stringify(realAlloc))
      }
    }

    // 7. Clean Supplier Orders Store
    const rawOrders = localStorage.getItem(STORAGE_KEYS.supplierOrders)
    if (rawOrders) {
      const parsed = JSON.parse(rawOrders)
      if (Array.isArray(parsed)) {
        const realOrders = parsed.filter(
          (o) => o.projectId !== 'demo-project-v1' && !o.id.startsWith('ord-')
        )
        localStorage.setItem(STORAGE_KEYS.supplierOrders, JSON.stringify(realOrders))
      }
    }

    localStorage.setItem(CLEANUP_COMPLETED_KEY, new Date().toISOString())
    return {
      cleaned: true,
      projectsRemoved,
      profilesRemoved,
      quotationsRemoved,
    }
  } catch (err) {
    console.error('[OLTREX] Error during production storage cleanup:', err)
    return { cleaned: false, projectsRemoved, profilesRemoved, quotationsRemoved }
  }
}
