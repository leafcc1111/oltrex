/**
 * Master Offline Verification Suite for OLTREX MVP (Phases A through L)
 * 
 * STRICT ISOLATION SPECIFICATION:
 * - 100% Offline / Local execution.
 * - Credential sanitization & network guards execute synchronously BEFORE any production imports.
 * - Production services are imported dynamically (`await import(...)`) to prevent ESM hoisting.
 * - isSupabaseConfigured is forced to FALSE; supabase client is forced to NULL.
 * - Global Network Guard actively intercepts and aborts any fetch/HTTP/HTTPS attempt.
 * - Tests requiring live database/cloud infrastructure are explicitly marked EXCLUDED.
 */

import http from 'node:http'
import https from 'node:https'

// =============================================================================
// 1. SYNCHRONOUS CREDENTIAL WIPING (Executes before any module loading)
// =============================================================================
delete process.env.VITE_SUPABASE_URL
delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY
delete process.env.VITE_SUPABASE_ANON_KEY
delete process.env.SUPABASE_URL
delete process.env.SUPABASE_ANON_KEY
delete process.env.SUPABASE_SERVICE_ROLE_KEY

// =============================================================================
// 2. SYNCHRONOUS ACTIVE NETWORK GUARD (Fail-Closed Zero-Network Guarantee)
// =============================================================================
const networkGuard = (protocol: string, target: string) => {
  const errMsg = `[SECURITY ALERT] BLOCKED_BY_NETWORK_GUARD: Unauthorized ${protocol} request attempted to "${target}". Test suite is strictly offline.`
  console.error(errMsg)
  throw new Error(errMsg)
}

// Intercept global fetch
globalThis.fetch = ((input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  networkGuard('fetch', url)
}) as typeof fetch

// Intercept node:http and node:https
const origHttpRequest = http.request
const origHttpsRequest = https.request
http.request = ((...args: unknown[]) => {
  const target = typeof args[0] === 'string' ? args[0] : (args[0] as { host?: string })?.host || 'unknown'
  networkGuard('http.request', target)
}) as unknown as typeof origHttpRequest

https.request = ((...args: unknown[]) => {
  const target = typeof args[0] === 'string' ? args[0] : (args[0] as { host?: string })?.host || 'unknown'
  networkGuard('https.request', target)
}) as unknown as typeof origHttpsRequest

// =============================================================================
// 3. SYNCHRONOUS IN-MEMORY LOCAL STORAGE MOCK
// =============================================================================
class LocalStorageMock {
  private store: Record<string, string> = {}

  getItem(key: string): string | null {
    return this.store[key] || null
  }

  setItem(key: string, value: string): void {
    this.store[key] = String(value)
  }

  removeItem(key: string): void {
    delete this.store[key]
  }

  clear(): void {
    this.store = {}
  }
}

// @ts-expect-error polyfill global localStorage
globalThis.localStorage = new LocalStorageMock()

// =============================================================================
// 4. TEST RUNNER WITH DYNAMIC IMPORT ISOLATION
// =============================================================================
async function runMasterMvpVerification() {
  console.log('=================================================================')
  console.log('OLTREX: MASTER MVP OFFLINE ISOLATED VERIFICATION')
  console.log('Mode: Strict Zero-Network / Hard Mock Dynamic Isolation')
  console.log('=================================================================\n')

  let passed = 0
  let failed = 0
  let excluded = 0

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✓ [PASS] ${testName}`)
      passed++
    } else {
      console.error(`  ❌ [FAIL] ${testName}${detail ? ` -> ${detail}` : ''}`)
      failed++
    }
  }

  function markExcluded(featureName: string, reason: string) {
    console.log(`  ⊘ [EXCLUDED - REQUIRES REAL DATABASE] ${featureName}`)
    console.log(`      Reason: ${reason}`)
    excluded++
  }

  // DYNAMIC IMPORTS: Evaluated only after credentials and guards are set
  const { isSupabaseConfigured, supabase } = await import('../src/services/supabaseClient')
  const { getStoredProfiles, getActiveProfile, setActiveRole } = await import('../src/services/profileStorage')
  const { getStoredProjects, saveStoredProjects, DEMO_PROJECT } = await import('../src/data/sampleProjects')
  const {
    setProjectVisibility,
    awardProjectContract,
    getMarketplacePublishedProjects,
  } = await import('../src/services/projectStorageSync')
  const {
    submitQuotation,
    getQuotationsForProject,
    acceptQuotation,
  } = await import('../src/services/quotationStorage')
  const { searchContractors, getContractorProfileById } = await import('../src/services/contractorStorage')
  const {
    getStoredTransactions,
    getStoredAllocations,
    getStoredLabourPayments,
    calculateProjectFinancialSummary,
    addTransaction,
    addLabourPayment,
    addSupplierOrder,
  } = await import('../src/services/financeStorage')

  type ProjectType = import('../src/types/project').Project
  type QuotationItemType = import('../src/types/quotation').QuotationItem

  // -------------------------------------------------------------
  // Test 0: Verify Supabase Hard Mock & Zero Credentials
  // -------------------------------------------------------------
  console.log('Test Group 0: Security & Dynamic Network Guard Verification')
  assert(
    isSupabaseConfigured === false,
    'Hard Mock Verification: isSupabaseConfigured evaluates strictly to FALSE'
  )
  assert(
    supabase === null,
    'Hard Mock Verification: supabase client instance is strictly NULL'
  )

  // Verify Network Guard triggers if fetch is attempted
  let fetchBlocked = false
  try {
    await fetch('https://example-supabase-target.com')
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('BLOCKED_BY_NETWORK_GUARD')) {
      fetchBlocked = true
    }
  }
  assert(fetchBlocked, 'Network Guard actively blocks and throws on fetch requests')

  // -------------------------------------------------------------
  // Test 1: Account & Multi-Profile Architecture (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 1: One Account -> Multiple Profiles Architecture (Offline)')
  const initialProfiles = getStoredProfiles()
  assert(initialProfiles.length >= 2, 'Initial default demo profiles exist for Homeowner and Contractor')

  const homeowner = initialProfiles.find((p) => p.role === 'homeowner')
  const contractor = initialProfiles.find((p) => p.role === 'contractor')
  assert(Boolean(homeowner), 'Homeowner profile is initialized and typed')
  assert(Boolean(contractor), 'Contractor profile is initialized and typed')

  // Role switching does not delete counterpart profile
  setActiveRole('contractor')
  const activeContractor = getActiveProfile()
  assert(activeContractor?.role === 'contractor', 'Active role switches cleanly to contractor')

  setActiveRole('homeowner')
  const activeHomeowner = getActiveProfile()
  assert(activeHomeowner?.role === 'homeowner', 'Active role switches cleanly back to homeowner')

  // -------------------------------------------------------------
  // Test 2: Project Creation, Visibility & Marketplace Briefs (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 2: Project Lifecycle & Marketplace Publishing (Offline)')
  const testProjectId = `test-proj-${Date.now()}`
  const newProject: ProjectType = {
    ...DEMO_PROJECT,
    id: testProjectId,
    name: 'Modern Eco-Villa Panchgani',
    status: 'In Planning',
    visibility: 'draft',
    isSampleData: false,
    targetBudget: 15000000,
    currency: { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    location: 'Panchgani, Maharashtra',
    address: {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      city: 'Panchgani',
      postalCode: '412805',
    },
    plotAreaSqFt: 5400,
    houseType: 'Bungalow',
    milestones: [
      {
        id: 'ms-1',
        title: 'Foundation & Earthwork',
        phase: 'Substructure & Foundation',
        status: 'Completed',
        targetDate: '2026-03-15',
        progressPercent: 100,
      },
      {
        id: 'ms-2',
        title: 'RCC Framing Superstructure',
        phase: 'Superstructure Framing',
        status: 'In Progress',
        targetDate: '2026-06-30',
        progressPercent: 50,
      },
      {
        id: 'ms-3',
        title: 'Finishes & Enclosure',
        phase: 'Finishes & Flooring',
        status: 'Upcoming',
        targetDate: '2026-09-30',
        progressPercent: 0,
      },
    ],
    team: [
      {
        id: 'tm-1',
        name: 'Ar. Vikram Joshi',
        role: 'Principal Architect',
        category: 'professional',
        company: 'Studio Deccan',
        email: 'vikram@studiodeccan.com',
        phone: '+91 98220 11223',
        status: 'Active',
      },
      {
        id: 'tm-2',
        name: 'Santosh Yadav',
        role: 'Masonry Lead',
        category: 'labour',
        company: '—',
        email: '',
        phone: '',
        dailyWageRate: 1100,
        trade: 'Masonry & Brickwork',
        status: 'Active',
      },
    ],
  }

  saveStoredProjects([...getStoredProjects(), newProject])
  let marketplaceProjects = await getMarketplacePublishedProjects()
  assert(
    !marketplaceProjects.some((p) => p.id === testProjectId),
    'Draft project is NOT visible in marketplace briefs'
  )

  await setProjectVisibility(testProjectId, 'published')
  marketplaceProjects = await getMarketplacePublishedProjects()
  assert(
    marketplaceProjects.some((p) => p.id === testProjectId),
    'Project published successfully and is discoverable in marketplace briefs'
  )

  // -------------------------------------------------------------
  // Test 3: Contractor Quotation Submission with Itemized BOQ (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 3: Itemized Quotation Submission (Offline)')
  const boqItems: QuotationItemType[] = [
    {
      id: 'it-1',
      description: 'RCC Substructure and Footings',
      quantity: 1,
      unit: 'lump sum',
      unitRate: 3200000,
      total: 3200000,
      category: 'Foundation',
    },
    {
      id: 'it-2',
      description: 'RCC Frame (Columns, Beams & Slabs)',
      quantity: 4500,
      unit: 'sq. ft.',
      unitRate: 1150,
      total: 5175000,
      category: 'Superstructure',
    },
    {
      id: 'it-3',
      description: 'AAC Masonry & Plastering',
      quantity: 4500,
      unit: 'sq. ft.',
      unitRate: 520,
      total: 2340000,
      category: 'Masonry',
    },
  ]
  const totalQuoteAmount = boqItems.reduce((acc, i) => acc + i.total, 0) // 10,715,000

  const quote1 = await submitQuotation({
    projectId: testProjectId,
    projectName: newProject.name,
    contractorId: 'cont-apex-001',
    contractorName: 'Rajesh Patil',
    contractorBusiness: 'Patil Civil Infra Ltd',
    contractorLicense: 'PWD-MH-A-8841',
    contractorSpecializations: ['Residential Villas', 'RCC Superstructures'],
    totalAmount: totalQuoteAmount,
    estimatedDurationWeeks: 38,
    scopeOfWork: 'Turnkey structural civil shell and enclosure',
    materialsDescription: 'UltraTech 53 Grade OPC, Tata Tiscon Fe550D TMT',
    items: boqItems,
    termsAndExclusions: 'Excludes internal furniture and sanction fees',
  })

  // Submit competing rival quotation
  const quote2 = await submitQuotation({
    projectId: testProjectId,
    projectName: newProject.name,
    contractorId: 'cont-rival-002',
    contractorName: 'Amit Sharma',
    contractorBusiness: 'Sharma Constructions',
    contractorLicense: 'PWD-MH-B-3319',
    contractorSpecializations: ['Residential Villas'],
    totalAmount: 11200000,
    estimatedDurationWeeks: 42,
    scopeOfWork: 'Alternative turnkey shell construction',
    materialsDescription: 'ACC Cement, JSW Neosteel Fe550D',
    items: [
      {
        id: 'it-rival-1',
        description: 'Complete civil works',
        quantity: 1,
        unit: 'lump sum',
        unitRate: 11200000,
        total: 11200000,
        category: 'Turnkey',
      },
    ],
    termsAndExclusions: 'Excludes painting',
  })

  const projectQuotes = await getQuotationsForProject(testProjectId)
  assert(projectQuotes.length === 2, 'Homeowner receives both contractor tender proposals')
  assert(projectQuotes.every((q) => q.status === 'submitted'), 'Initial quotation status is "submitted"')

  // -------------------------------------------------------------
  // Test 4: Single-Winner Atomic Contract Acceptance (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 4: Single-Winner Atomic Contract Award (Offline Logic)')
  const acceptResult = await acceptQuotation(quote1.id, testProjectId)
  assert(acceptResult.success, 'Quotation acceptance executed successfully in local state')

  await awardProjectContract(
    testProjectId,
    acceptResult.awardedContractorId,
    acceptResult.awardedContractorName
  )

  const updatedQuotes = await getQuotationsForProject(testProjectId)
  const acceptedQuote = updatedQuotes.find((q) => q.id === quote1.id)
  const rejectedQuote = updatedQuotes.find((q) => q.id === quote2.id)

  assert(acceptedQuote?.status === 'accepted', 'Winning quotation marked as "accepted"')
  assert(rejectedQuote?.status === 'rejected', 'Rival quotation atomically marked as "rejected"')

  const allProjects = getStoredProjects()
  const awardedProject = allProjects.find((p: ProjectType) => p.id === testProjectId)
  assert(
    awardedProject?.awardedContractorId === 'cont-apex-001',
    'Project awardedContractorId bound to winning contractor'
  )
  assert(
    awardedProject?.status === 'Under Construction',
    'Project status advanced to "Under Construction"'
  )

  // -------------------------------------------------------------
  // Test 5: Contractor Directory Privacy Boundary (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 5: Contractor Directory Privacy Boundary & Sanitization (Offline)')
  const directoryResults = await searchContractors()
  assert(directoryResults.length > 0, 'Contractor directory returns active listings')

  const publicProfile = await getContractorProfileById('demo-contractor-profile')
  assert(Boolean(publicProfile), 'Public contractor profile retrieved')
  // Check that sensitive personal fields are NOT exposed on public profile
  const rawObj = publicProfile as unknown as Record<string, unknown>
  assert(!rawObj.phone, 'Contractor direct phone is sanitized from public profile')
  assert(!rawObj.email, 'Contractor direct email is sanitized from public profile')
  assert(Boolean(publicProfile?.businessName), 'Business / enterprise name is public')
  assert(Array.isArray(publicProfile?.specializations), 'Specializations list is public')

  // -------------------------------------------------------------
  // Test 6: Team & Labour Wage Logging (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 6: Team & Labour Wage Tracking (Offline)')
  const payment = addLabourPayment({
    projectId: testProjectId,
    teamMemberId: 'tm-2',
    teamMemberName: 'Santosh Yadav',
    amount: 13200,
    paymentDate: '2026-11-21',
    daysWorked: 12,
    paymentStatus: 'Paid',
    paymentMethod: 'UPI / Direct Bank Transfer',
    referenceNotes: 'Bi-weekly masonry labour settlement',
  })
  assert(Boolean(payment.id), 'Labour payment recorded with unique ID')

  const storedPayments = getStoredLabourPayments().filter((p) => p.projectId === testProjectId)
  assert(storedPayments.length === 1, 'Labour payment stored and filtered by project ID')
  assert(storedPayments[0].amount === 13200, 'Labour wage payment amount matches (₹13,200)')

  // -------------------------------------------------------------
  // Test 7: Dedicated Financial Module Ledger & Summaries (Offline)
  // -------------------------------------------------------------
  console.log('\nTest Group 7: Dedicated Financial Module Integrity (Offline)')
  // Add Contractor Milestone Advance
  addTransaction({
    projectId: testProjectId,
    projectName: newProject.name,
    transactionType: 'expense',
    category: 'Contractor',
    amount: 2500000,
    currency: 'INR',
    paymentDate: '2026-11-21',
    paymentStatus: 'Paid',
    description: 'Advance mobilization disbursement for substructure excavation',
    recipientType: 'contractor',
    recipientName: 'Patil Civil Infra Ltd',
    invoiceRef: 'INV-PATIL-001',
  })

  // Add Supplier Consignment Order
  addSupplierOrder({
    projectId: testProjectId,
    supplierName: 'UltraTech Pune Depot',
    materialType: 'Grade 53 OPC Cement',
    quantity: 400,
    unit: 'Bags',
    unitRate: 460,
    totalCost: 184000,
    orderDate: '2026-11-20',
    deliveryStatus: 'Delivered',
    paymentStatus: 'Paid',
  })

  const txs = getStoredTransactions()
  const allocs = getStoredAllocations()
  const summary = calculateProjectFinancialSummary(awardedProject!, txs, allocs)

  assert(summary.totalPlannedBudget === 15000000, 'Summary reflects planned budget of ₹15,000,000')
  assert(summary.contractorExpenditure === 2500000, 'Summary reflects contractor expenditure of ₹2,500,000')
  assert(summary.totalActualExpenditure >= 2500000, 'Total actual expenditure accurately aggregates paid disbursements')
  assert(summary.totalRemaining > 0, 'Remaining budget calculated dynamically')

  // -------------------------------------------------------------
  // Test Group 8: Explicitly Excluded Cloud Operations
  // -------------------------------------------------------------
  console.log('\nTest Group 8: Cloud / Live Database Tests (Explicitly Excluded)')
  markExcluded(
    'Cloud Row-Level Security (RLS) Policy Enforcement',
    'RLS evaluation requires a live PostgreSQL instance with authenticated sessions.'
  )
  markExcluded(
    'Live Google OAuth PKCE Flow & Token Exchange',
    'Real OAuth authentication requires browser redirection, user Google credentials, and live provider callbacks.'
  )
  markExcluded(
    'Server-side PostgreSQL PL/pgSQL Function accept_quotation()',
    'Requires applied database schema migration on a live Supabase server.'
  )

  // -------------------------------------------------------------
  // Final Results
  // -------------------------------------------------------------
  console.log(`\n=================================================================`)
  console.log(`OFFLINE VERIFICATION SUMMARY:`)
  console.log(`  PASSED:   ${passed}`)
  console.log(`  FAILED:   ${failed}`)
  console.log(`  EXCLUDED: ${excluded} (Requires live database / cloud services)`)
  console.log(`=================================================================`)

  if (failed > 0) {
    process.exit(1)
  }
}

runMasterMvpVerification().catch((err) => {
  console.error('Fatal verification error:', err)
  process.exit(1)
})
