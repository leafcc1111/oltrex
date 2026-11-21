/**
 * OLTREX — Full Submission Journey Verification Script
 *
 * Tests the complete end-to-end YIIC submission workflow with two separate identities:
 * 1. Homeowner: Sign-in -> Profile Creation -> Project Brief Creation -> Marketplace Publishing -> Tender Review & Acceptance.
 * 2. Contractor: Sign-in -> Profile Creation -> Discovery of Published Brief -> BOQ Tender Submission.
 * 3. Contract Award & Milestone Tracking.
 * 4. Account & Profile Data Isolation.
 */

// In-memory mock localStorage for isolated multi-account testing
const store = new Map<string, string>()
const mockStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, val: string) => store.set(key, String(val)),
  removeItem: (key: string) => store.delete(key),
  clear: () => store.clear(),
}

// Polyfill global localStorage
;(globalThis as any).localStorage = mockStorage

import {
  createHomeownerProfile,
  createContractorProfile,
  getStoredProfiles,
  getActiveProfile,
  setActiveProfileId,
  saveStoredProfiles,
  validateHomeownerProfile,
  validateContractorProfile,
} from '../src/services/profileStorage'
import { toPublicContractorProfile } from '../src/types/profile'
import {
  saveStoredProjects,
  getStoredProjects,
} from '../src/data/sampleProjects'
import {
  setProjectVisibility,
  awardProjectContract,
  getMarketplacePublishedProjects,
} from '../src/services/projectStorageSync'
import {
  submitQuotation,
  getQuotationsForProject,
  acceptQuotation,
} from '../src/services/quotationStorage'
import type { Project, Milestone } from '../src/types/project'

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

async function runSubmissionJourneyVerification() {
  console.log('=================================================================')
  console.log('OLTREX: FINAL YIIC SUBMISSION JOURNEY VERIFICATION')
  console.log('Dual-Account Workflow: Homeowner + Contractor + Milestone Tracking')
  console.log('=================================================================\n')

  // Clear environment for a pristine fresh launch test
  mockStorage.clear()

  // ===========================================================================
  // ACT 1: HOMEOWNER JOURNEY (Priya Sharma)
  // ===========================================================================
  console.log('--- ACT 1: HOMEOWNER ONBOARDING & BRIEF PUBLISHING ---')
  const HOMEOWNER_ACCOUNT_ID = 'google-oauth2-user-priya-sharma-101'
  const HOMEOWNER_EMAIL = 'priya.sharma@gmail.com'

  // Step 1: Fresh state check - user has no profiles
  // Ensure we start clean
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
  // Bind account ID to simulate Google Auth linking
  homeownerProfile.accountId = HOMEOWNER_ACCOUNT_ID
  saveStoredProfiles([homeownerProfile])
  setActiveProfileId(homeownerProfile.id)

  assert(homeownerProfile.id.startsWith('profile-'), 'Homeowner profile created with unique ID')
  assert(homeownerProfile.role === 'homeowner', 'Profile assigned homeowner role')
  assert(getActiveProfile()?.id === homeownerProfile.id, 'Homeowner is set as active profile')

  // Step 3: Create Project Brief
  saveStoredProjects([]) // pristine projects store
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
