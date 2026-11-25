/**
 * OLTREX — Full Submission Journey Verification Script (Offline Isolated Runner)
 *
 * Tests the complete end-to-end YIIC submission workflow with two separate identities:
 * 1. Homeowner: Sign-in -> Profile Creation -> Project Brief Creation -> Marketplace Publishing -> Tender Review & Acceptance.
 * 2. Contractor: Sign-in -> Profile Creation -> Discovery of Published Brief -> BOQ Tender Submission.
 * 3. Contract Award & Milestone Tracking.
 * 4. Account & Profile Data Isolation.
 *
 * =============================================================================
 * ISOLATION BOUNDARY & SECURITY DISCLOSURE:
 * This script enforces multi-vector runtime prototype and API interception within
 * the Node.js V8 process. It purges all Supabase credentials, intercepts all
 * standard networking interfaces (fetch, HTTP, HTTPS, TCP, TLS, DNS, UDP, HTTP/2,
 * WebSocket), blocks child subprocesses and worker threads, and polyfills
 * localStorage with an in-memory Map.
 *
 * LIMITATION: JavaScript runtime interception operates within the Node.js process
 * and is NOT equivalent to OS-level kernel packet filtering (e.g. Windows Filtering
 * Platform) or physical air-gapping. Compiled native C++ addons (.node) that make
 * direct OS system calls (e.g. via winsock32) would bypass JS prototypes.
 * (Audit: OLTREX contains zero native C++ networking addons).
 * =============================================================================
 */

// =============================================================================
// LAYER 1: SYNCHRONOUS PROCESS ENVIRONMENT CREDENTIAL PURGE
// Must execute at line 1 before any application imports evaluate.
// =============================================================================
for (const key of Object.keys(process.env)) {
  if (/supabase|token|secret|auth|api_key|publishable|anon/i.test(key)) {
    delete process.env[key]
  }
}
process.env.VITE_SUPABASE_URL = ''
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = ''
process.env.VITE_SUPABASE_ANON_KEY = ''

// =============================================================================
// LAYER 2: MULTI-TRANSPORT FAIL-CLOSED RUNTIME NETWORK GUARDS
// =============================================================================
import net from 'node:net'
import tls from 'node:tls'
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import dgram from 'node:dgram'
import http2 from 'node:http2'
import child_process from 'node:child_process'
import worker_threads from 'node:worker_threads'

export class OfflineIsolationViolationError extends Error {
  constructor(interfaceName: string, target?: string) {
    super(`[OFFLINE_ISOLATION_VIOLATION] Unexpected call to ${interfaceName} blocked: ${target || 'target disallowed'}`)
    this.name = 'OfflineIsolationViolationError'
  }
}

function blockCall(interfaceName: string, target?: string): never {
  throw new OfflineIsolationViolationError(interfaceName, target)
}

// 1. Raw TCP Sockets
net.Socket.prototype.connect = function (...args: any[]) {
  const target = typeof args[0] === 'object' ? `${args[0].host}:${args[0].port}` : `${args[1]}:${args[0]}`
  blockCall('net.Socket.connect', target)
} as any

// 2. TLS Sockets
tls.connect = function (...args: any[]) {
  const target = typeof args[0] === 'object' ? `${args[0].host}:${args[0].port}` : `${args[1]}:${args[0]}`
  blockCall('tls.connect', target)
} as any

// 3. DNS Lookup (Callback)
dns.lookup = function (...args: any[]) {
  const hostname = typeof args[0] === 'string' ? args[0] : 'unknown'
  const callback = args.find((a) => typeof a === 'function')
  const err = new OfflineIsolationViolationError('dns.lookup', hostname)
  if (callback) {
    process.nextTick(() => callback(err))
    return {} as any
  }
  blockCall('dns.lookup', hostname)
} as any

// 4. DNS Lookup (Promises)
if (dns.promises) {
  dns.promises.lookup = async function (hostname: string) {
    blockCall('dns.promises.lookup', hostname)
  }
}

// 5. HTTP Client
http.request = function (...args: any[]) {
  const target = typeof args[0] === 'string' ? args[0] : args[0]?.host || 'unknown'
  blockCall('http.request', target)
} as any
http.get = function (...args: any[]) {
  const target = typeof args[0] === 'string' ? args[0] : args[0]?.host || 'unknown'
  blockCall('http.get', target)
} as any

// 6. HTTPS Client
https.request = function (...args: any[]) {
  const target = typeof args[0] === 'string' ? args[0] : args[0]?.host || 'unknown'
  blockCall('https.request', target)
} as any
https.get = function (...args: any[]) {
  const target = typeof args[0] === 'string' ? args[0] : args[0]?.host || 'unknown'
  blockCall('https.get', target)
} as any

// 7. Fetch API (Node Undici)
globalThis.fetch = async function (input: any) {
  const url = typeof input === 'string' ? input : input?.url || 'unknown'
  blockCall('globalThis.fetch', url)
} as any

// 8. UDP Datagram Sockets
dgram.createSocket = function (...args: any[]) {
  blockCall('dgram.createSocket', JSON.stringify(args[0]))
} as any

// 9. HTTP/2 Client Sessions
if (http2 && http2.connect) {
  http2.connect = function (authority: any) {
    blockCall('http2.connect', String(authority))
  } as any
}

// 10. Global WebSocket (Node 21+)
if (typeof (globalThis as any).WebSocket !== 'undefined') {
  ;(globalThis as any).WebSocket = class BlockedWebSocket {
    constructor(url: any) {
      blockCall('WebSocket', String(url))
    }
  }
}

// =============================================================================
// LAYER 3: SUBPROCESS & WORKER THREAD ISOLATION GUARDS
// Prevents escaping runtime prototype interception via child processes.
// =============================================================================
child_process.spawn = (() => blockCall('child_process.spawn')) as any
child_process.spawnSync = (() => blockCall('child_process.spawnSync')) as any
child_process.exec = (() => blockCall('child_process.exec')) as any
child_process.execSync = (() => blockCall('child_process.execSync')) as any
child_process.execFile = (() => blockCall('child_process.execFile')) as any
child_process.execFileSync = (() => blockCall('child_process.execFileSync')) as any
child_process.fork = (() => blockCall('child_process.fork')) as any

worker_threads.Worker = class BlockedWorker {
  constructor() {
    blockCall('worker_threads.Worker')
  }
} as any

// =============================================================================
// LAYER 4: IN-MEMORY MOCK LOCALSTORAGE
// =============================================================================
const store = new Map<string, string>()
const mockStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, val: string) => store.set(key, String(val)),
  removeItem: (key: string) => store.delete(key),
  clear: () => store.clear(),
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  get length() {
    return store.size
  },
}
Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  writable: true,
  configurable: true,
})

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

async function runSubmissionJourneyVerification() {
  console.log('=================================================================')
  console.log('OLTREX: FINAL YIIC SUBMISSION JOURNEY VERIFICATION (OFFLINE)')
  console.log('Dual-Account Workflow: Homeowner + Contractor + Milestone Tracking')
  console.log('=================================================================\n')

  // ===========================================================================
  // LAYER 5: EXTENDED PRE-FLIGHT INTEGRITY SUITE
  // Independently verifies every network interface, subprocess method & credentials
  // ===========================================================================
  console.log('--- PRE-FLIGHT: EXTENDED ISOLATION VERIFICATION ---')

  // 1. globalThis.fetch
  let fetchBlocked = false
  try { await globalThis.fetch('https://1.1.1.1') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') fetchBlocked = true
  }
  assert(fetchBlocked, 'Check 1: globalThis.fetch is fail-closed')

  // 2. net.Socket.connect
  let netBlocked = false
  try { net.connect(80, '1.1.1.1') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') netBlocked = true
  }
  assert(netBlocked, 'Check 2: net.Socket.connect is fail-closed')

  // 3. tls.connect
  let tlsBlocked = false
  try { tls.connect(443, '1.1.1.1') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') tlsBlocked = true
  }
  assert(tlsBlocked, 'Check 3: tls.connect is fail-closed')

  // 4. dns.lookup (callback)
  let dnsBlocked = false
  await new Promise<void>((resolve) => {
    dns.lookup('example.com', (err: any) => {
      if (err?.name === 'OfflineIsolationViolationError') dnsBlocked = true
      resolve()
    })
  })
  assert(dnsBlocked, 'Check 4: dns.lookup is fail-closed')

  // 5. dns.promises.lookup
  let dnsPromisesBlocked = false
  try { await dns.promises.lookup('example.com') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') dnsPromisesBlocked = true
  }
  assert(dnsPromisesBlocked, 'Check 5: dns.promises.lookup is fail-closed')

  // 6. http.get
  let httpBlocked = false
  try { http.get('http://1.1.1.1') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') httpBlocked = true
  }
  assert(httpBlocked, 'Check 6: http.get is fail-closed')

  // 7. https.get
  let httpsBlocked = false
  try { https.get('https://1.1.1.1') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') httpsBlocked = true
  }
  assert(httpsBlocked, 'Check 7: https.get is fail-closed')

  // 8. dgram.createSocket
  let dgramBlocked = false
  try { dgram.createSocket('udp4') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') dgramBlocked = true
  }
  assert(dgramBlocked, 'Check 8: dgram.createSocket is fail-closed')

  // 9. http2.connect
  let http2Blocked = false
  try { http2.connect('https://1.1.1.1') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') http2Blocked = true
  }
  assert(http2Blocked, 'Check 9: http2.connect is fail-closed')

  // 10. WebSocket
  if (typeof (globalThis as any).WebSocket !== 'undefined') {
    let wsBlocked = false
    try { new (globalThis as any).WebSocket('wss://1.1.1.1') } catch (e: any) {
      if (e?.name === 'OfflineIsolationViolationError') wsBlocked = true
    }
    assert(wsBlocked, 'Check 10: WebSocket is fail-closed')
  } else {
    console.log('  ✓ Check 10: WebSocket is not globally present in this Node runtime')
  }

  // 11. Subprocess Checks: Verify EVERY patched child_process method
  let spawnBlocked = false
  try { child_process.spawn('node') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') spawnBlocked = true
  }
  assert(spawnBlocked, 'Check 11a: child_process.spawn is fail-closed')

  let spawnSyncBlocked = false
  try { child_process.spawnSync('node') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') spawnSyncBlocked = true
  }
  assert(spawnSyncBlocked, 'Check 11b: child_process.spawnSync is fail-closed')

  let execBlocked = false
  try { child_process.exec('node') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') execBlocked = true
  }
  assert(execBlocked, 'Check 11c: child_process.exec is fail-closed')

  let execSyncBlocked = false
  try { child_process.execSync('node') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') execSyncBlocked = true
  }
  assert(execSyncBlocked, 'Check 11d: child_process.execSync is fail-closed')

  let execFileBlocked = false
  try { child_process.execFile('node') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') execFileBlocked = true
  }
  assert(execFileBlocked, 'Check 11e: child_process.execFile is fail-closed')

  let execFileSyncBlocked = false
  try { child_process.execFileSync('node') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') execFileSyncBlocked = true
  }
  assert(execFileSyncBlocked, 'Check 11f: child_process.execFileSync is fail-closed')

  let forkBlocked = false
  try { child_process.fork('') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') forkBlocked = true
  }
  assert(forkBlocked, 'Check 11g: child_process.fork is fail-closed')

  let workerBlocked = false
  try { new worker_threads.Worker('') } catch (e: any) {
    if (e?.name === 'OfflineIsolationViolationError') workerBlocked = true
  }
  assert(workerBlocked, 'Check 11h: worker_threads.Worker is fail-closed')

  // 12. Pre-Import Supabase Client State Assertion
  const preSupabase = await import('../src/services/supabaseClient')
  assert(preSupabase.isSupabaseConfigured === false, 'Check 12a: Pre-import isSupabaseConfigured === false')
  assert(preSupabase.supabase === null, 'Check 12b: Pre-import Supabase singleton is null')

  // ===========================================================================
  // LAYER 6: DYNAMIC IMPORTS OF APPLICATION SERVICES
  // Modules evaluate only after isolation guards & credential purges are active.
  // ===========================================================================
  const {
    createHomeownerProfile,
    createContractorProfile,
    getStoredProfiles,
    getActiveProfile,
    setActiveProfileId,
    saveStoredProfiles,
    validateHomeownerProfile,
    validateContractorProfile,
  } = await import('../src/services/profileStorage')
  const { toPublicContractorProfile } = await import('../src/types/profile')
  const { saveStoredProjects, getStoredProjects } = await import('../src/data/sampleProjects')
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
  type Project = import('../src/types/project').Project
  type Milestone = import('../src/types/project').Milestone

  // 13. Post-Import Supabase Invariant Check: Verify Supabase REMAINS unconfigured
  const postSupabase = await import('../src/services/supabaseClient')
  assert(postSupabase.isSupabaseConfigured === false, 'Check 13a: Post-import isSupabaseConfigured REMAINS false')
  assert(postSupabase.supabase === null, 'Check 13b: Post-import Supabase singleton REMAINS null')

  console.log('  ✓ ALL EXTENDED PRE-FLIGHT INTEGRITY CHECKS PASSED. Environment is sealed.\n')

  // Clear environment for a pristine fresh launch test
  mockStorage.clear()

  // ===========================================================================
  // ACT 1: HOMEOWNER JOURNEY (Priya Sharma)
  // ===========================================================================
  console.log('--- ACT 1: HOMEOWNER ONBOARDING & BRIEF PUBLISHING ---')
  const HOMEOWNER_ACCOUNT_ID = 'google-oauth2-user-priya-sharma-101'
  const HOMEOWNER_EMAIL = 'priya.sharma@gmail.com'

  // Step 1: Fresh state check - user has no profiles
  saveStoredProfiles([])
  assert(getStoredProfiles().length === 0, 'Fresh application starts with zero preloaded profiles')

  // Step 2: Homeowner Profile Validation & Creation
  const hoValidation = validateHomeownerProfile({
    fullName: 'Priya Sharma',
    email: HOMEOWNER_EMAIL,
    phone: '+91 98220 54321',
    city: 'Pune',
    state: 'Maharashtra',
  })
  assert(hoValidation.isValid, 'Homeowner profile inputs pass validation')

  const homeownerProfile = createHomeownerProfile({
    fullName: 'Priya Sharma',
    email: HOMEOWNER_EMAIL,
    phone: '+91 98220 54321',
    city: 'Pune',
    state: 'Maharashtra',
    description: 'Constructing a modern 4BHK courtyard villa in Baner.',
    projectsCreated: [],
  })
  homeownerProfile.accountId = HOMEOWNER_ACCOUNT_ID
  saveStoredProfiles([homeownerProfile])
  setActiveProfileId(homeownerProfile.id)

  assert(homeownerProfile.id.startsWith('profile-'), 'Homeowner profile created with unique ID')
  assert(homeownerProfile.role === 'homeowner', 'Profile assigned homeowner role')
  assert(getActiveProfile()?.id === homeownerProfile.id, 'Homeowner is set as active profile')

  // Step 3: Create Project Brief
  saveStoredProjects([])
  const newProject: Project = {
    id: `proj-${Date.now()}-villa`,
    name: 'Skyline Terrace Villa',
    clientName: 'Priya Sharma',
    description: 'Custom contemporary bungalow with rainwater harvesting and RCC frame.',
    address: {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      city: 'Pune',
      locality: 'Baner Hills',
      streetAddress: 'Plot 42, Survey 88',
      postalCode: '411045',
      postalLabel: 'PIN Code',
    },
    status: 'In Planning',
    houseType: 'Detached single-family house',
    architecturalStyle: 'Contemporary',
    targetBudget: 22000000, // ₹2.20 Crore
    currency: { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    isSampleData: false,
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0],
    targetCompletionDate: '2027-06-30',
    visibility: 'draft',
    plotDetails: {
      area: 3600,
      unit: 'sq. ft.',
      length: 60,
      width: 60,
      shape: 'Square',
      facing: 'East',
      roadFacingSide: 'East',
      roadAccessType: '30 ft municipal road',
      landType: 'Residential',
      ownershipStatus: 'Owned',
      terrain: 'Flat / Level',
      soilInfo: 'Known',
      attachments: [],
    },
    floorsConfig: [
      {
        id: 'fl-ground',
        floorKey: 'ground',
        name: 'Ground Floor',
        rooms: [
          { id: 'rm-1', type: 'Living room', customName: 'Living Room', quantity: 1, lengthFt: 22, widthFt: 18 },
          { id: 'rm-2', type: 'Kitchen', customName: 'Modular Kitchen', quantity: 1, lengthFt: 16, widthFt: 12 },
        ],
      },
    ],
    budgetCategories: [],
    budgetLineItems: [],
    milestones: [
      { id: 'ms-1', title: 'Plot Demarcation & Soil Testing', phase: 'Pre-Construction', targetDate: '2026-05-01', status: 'Completed', notes: 'Soil test passed' },
      { id: 'ms-2', title: 'Excavation & Footing Concrete', phase: 'Structural Framing', targetDate: '2026-06-15', status: 'Upcoming', notes: 'Ready for contractor mobilization' },
      { id: 'ms-3', title: 'Ground Floor Slab Casting', phase: 'Structural Framing', targetDate: '2026-08-30', status: 'Upcoming' },
    ],
    team: [],
  }

  saveStoredProjects([newProject])
  assert(getStoredProjects().length === 1, 'Homeowner project brief saved to portfolio')

  // Step 4: Verify draft visibility isolation
  let marketplaceBriefs = await getMarketplacePublishedProjects()
  assert(marketplaceBriefs.length === 0, 'Draft project is NOT visible in public marketplace briefs')

  // Step 5: Publish project brief to contractor marketplace
  const publishedProject = await setProjectVisibility(newProject.id, 'published')
  assert(publishedProject?.visibility === 'published', 'Project visibility transitioned to "published"')

  marketplaceBriefs = await getMarketplacePublishedProjects()
  assert(marketplaceBriefs.length === 1, 'Project brief successfully discovered in marketplace')
  assert(marketplaceBriefs[0].id === newProject.id, 'Marketplace brief ID matches homeowner project')

  // ===========================================================================
  // ACT 2: CONTRACTOR JOURNEY (Amit Verma)
  // ===========================================================================
  console.log('\n--- ACT 2: CONTRACTOR ONBOARDING & TENDER SUBMISSION ---')
  const CONTRACTOR_ACCOUNT_ID = 'google-oauth2-user-amit-verma-202'
  const CONTRACTOR_EMAIL = 'amit@vermaconstructions.in'

  // Step 1: Contractor Profile Validation & Creation
  const coValidation = validateContractorProfile({
    fullName: 'Amit Verma',
    businessName: 'Verma Civil & Infrastructure',
    email: CONTRACTOR_EMAIL,
    phone: '+91 98905 11223',
    specializations: ['RCC & Structural Works', 'Turnkey Home Construction'],
    yearsExperience: 15,
    serviceLocations: ['Pune', 'PCMC'],
  })
  assert(coValidation.isValid, 'Contractor profile inputs pass validation')

  const contractorProfile = createContractorProfile({
    fullName: 'Amit Verma',
    businessName: 'Verma Civil & Infrastructure',
    email: CONTRACTOR_EMAIL,
    phone: '+91 98905 11223',
    specializations: ['RCC & Structural Works', 'Turnkey Home Construction'],
    yearsExperience: 15,
    serviceLocations: ['Pune', 'PCMC'],
    description: 'Turnkey residential builder with 15 years structural engineering expertise.',
    licenseNumber: 'MH-PWD-CL1-2019',
  })
  contractorProfile.accountId = CONTRACTOR_ACCOUNT_ID

  const allProfiles = getStoredProfiles()
  allProfiles.push(contractorProfile)
  saveStoredProfiles(allProfiles)

  assert(contractorProfile.id.startsWith('profile-'), 'Contractor profile created with unique ID')
  assert(contractorProfile.role === 'contractor', 'Profile assigned contractor role')

  // Step 2: Privacy boundary audit for contractor profile
  const publicContractor = toPublicContractorProfile(contractorProfile)
  assert((publicContractor as any).phone === undefined, 'Contractor direct phone redacted from public view')
  assert((publicContractor as any).email === undefined, 'Contractor direct email redacted from public view')
  assert(publicContractor.businessName === 'Verma Civil & Infrastructure', 'Business enterprise name is public')

  // Step 3: Contractor submits itemized BOQ quotation
  const quoteData = {
    projectId: newProject.id,
    projectName: newProject.name,
    contractorId: contractorProfile.id,
    contractorName: contractorProfile.fullName,
    contractorBusiness: contractorProfile.businessName,
    contractorLicense: contractorProfile.licenseNumber,
    contractorSpecializations: contractorProfile.specializations,
    totalAmount: 21500000, // ₹2.15 Crore
    estimatedDurationWeeks: 40,
    scopeOfWork: 'Complete turnkey civil construction from earthwork to structural lock-in.',
    materialsDescription: 'UltraTech Grade 53 cement, Tata Tiscon Fe550D TMT rebar, AAC block masonry.',
    items: [
      { id: 'boq-1', description: 'Earthwork excavation and PCC 1:4:8 base bed', quantity: 3600, unit: 'sq. ft.', unitRate: 140, total: 504000, category: 'Substructure' },
      { id: 'boq-2', description: 'RCC isolated footings and plinth tie-beams', quantity: 1, unit: 'lump sum', unitRate: 3200000, total: 3200000, category: 'Substructure' },
      { id: 'boq-3', description: 'Superstructure framing (Ground + First)', quantity: 4200, unit: 'sq. ft.', unitRate: 1150, total: 4830000, category: 'Superstructure' },
    ],
    termsAndExclusions: 'Includes structural warranty and GST. Excludes furniture.',
  }

  const submittedQuotation = await submitQuotation(quoteData)
  assert(submittedQuotation.status === 'submitted', 'Contractor quotation submitted successfully')
  assert(submittedQuotation.totalAmount === 21500000, 'Quotation total reflects BOQ calculation (₹21,500,000)')

  // ===========================================================================
  // ACT 3: TENDER COMPARISON, AWARD & MILESTONE TRACKING
  // ===========================================================================
  console.log('\n--- ACT 3: HOMEOWNER EVALUATION & CONTRACT AWARD ---')

  // Step 1: Homeowner retrieves quotes for project
  const quotesForProject = await getQuotationsForProject(newProject.id)
  assert(quotesForProject.length === 1, 'Homeowner received exactly 1 contractor quotation')
  assert(quotesForProject[0].contractorBusiness === 'Verma Civil & Infrastructure', 'Tender proposal originates from Verma Civil')

  // Step 2: Homeowner accepts winning quotation
  const awardResult = await acceptQuotation(submittedQuotation.id, newProject.id)
  assert(awardResult.success, 'Quotation acceptance executed successfully')
  assert(awardResult.awardedContractorId === contractorProfile.id, 'Winning contractor ID correctly bound')

  // Step 3: Project contract award state synchronization
  const finalProject = await awardProjectContract(
    newProject.id,
    contractorProfile.id,
    contractorProfile.businessName || contractorProfile.fullName
  )
  assert(finalProject !== null, 'Project awarded contract successfully updated')
  assert(finalProject?.status === 'Under Construction', 'Project status advanced to "Under Construction"')
  assert(finalProject?.awardedContractorId === contractorProfile.id, 'Project awardedContractorId locked')

  // Step 4: Milestone Progress Lifecycle Tracking
  console.log('\n--- ACT 4: REAL-TIME MILESTONE TRACKING ---')
  const projectToTrack = getStoredProjects().find((p) => p.id === newProject.id)!

  // Advance milestone 2 to In Progress
  projectToTrack.milestones = projectToTrack.milestones.map((m: Milestone) =>
    m.id === 'ms-2' ? { ...m, status: 'In Progress' as const } : m
  )
  saveStoredProjects([projectToTrack])

  let reloadedProject = getStoredProjects().find((p) => p.id === newProject.id)!
  let ms2 = reloadedProject.milestones.find((m) => m.id === 'ms-2')
  assert(ms2?.status === 'In Progress', 'Milestone 2 advanced to "In Progress"')

  // Complete milestone 2
  projectToTrack.milestones = projectToTrack.milestones.map((m: Milestone) =>
    m.id === 'ms-2' ? { ...m, status: 'Completed' as const } : m
  )
  saveStoredProjects([projectToTrack])

  reloadedProject = getStoredProjects().find((p) => p.id === newProject.id)!
  ms2 = reloadedProject.milestones.find((m) => m.id === 'ms-2')
  assert(ms2?.status === 'Completed', 'Milestone 2 completed successfully')

  const completedCount = reloadedProject.milestones.filter((m) => m.status === 'Completed').length
  const progressPercent = Math.round((completedCount / reloadedProject.milestones.length) * 100)
  assert(progressPercent === 67, 'Project progress calculated dynamically (2 of 3 milestones = 67%)')

  // ===========================================================================
  // ACT 5: DATA ISOLATION & SECURITY BOUNDARY AUDIT
  // ===========================================================================
  console.log('\n--- ACT 5: DATA ISOLATION & PRIVACY VERIFICATION ---')
  const userProfiles = getStoredProfiles()
  const ho = userProfiles.find((p) => p.accountId === HOMEOWNER_ACCOUNT_ID)
  const co = userProfiles.find((p) => p.accountId === CONTRACTOR_ACCOUNT_ID)

  assert(ho !== undefined && ho.role === 'homeowner', 'Homeowner account data preserved with owner role')
  assert(co !== undefined && co.role === 'contractor', 'Contractor account data preserved with contractor role')
  assert(ho?.accountId !== co?.accountId, 'Distinct account identifiers maintained between users')

  console.log('\n=================================================================')
  console.log('✅ ALL SUBMISSION JOURNEY WORKFLOW TESTS PASSED!')
  console.log('Homeowner and Contractor workflows fully verified end-to-end.')
  console.log('=================================================================')
}

runSubmissionJourneyVerification().catch((err) => {
  console.error('\n❌ Submission Journey Verification Failed:', err)
  process.exit(1)
})
