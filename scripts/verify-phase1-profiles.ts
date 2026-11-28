/**
 * Comprehensive Automated Verification Script for OLTREX:
 * Phase 1 — Role Selection, User Profiles, Privacy Boundaries & Prototype Persistence
 */

// Polyfill localStorage environment for Node.js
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

import {
  getStoredProfiles,
  saveStoredProfiles,
  getActiveRole,
  setActiveRole,
  getActiveProfile,
  setActiveProfileId,
  createHomeownerProfile,
  createContractorProfile,
  updateProfile,
  validateHomeownerProfile,
  validateContractorProfile,
  resetProfilesToDemo,
  DEMO_HOMEOWNER_PROFILE,
  DEMO_CONTRACTOR_PROFILE,
} from '../src/services/profileStorage.ts'

import {
  toPublicContractorProfile,
  toPublicHomeownerProfile,
  CONTRACTOR_SPECIALIZATIONS,
  COMMON_SERVICE_LOCATIONS,
  type HomeownerProfile,
  type ContractorProfile,
} from '../src/types/profile.ts'

import { getStoredProjects } from '../src/data/sampleProjects.ts'

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

async function runVerification() {
  console.log('=================================================================')
  console.log('OLTREX: PHASE 1 ROLES & PROFILES AUTOMATED VERIFICATION')
  console.log('=================================================================\n')

  // -----------------------------------------------------------------
  // Test 1: Default Seeding & Storage Initialization
  // -----------------------------------------------------------------
  console.log('Test 1: Default Seeding & Storage Initialization')
  const initialProfiles = getStoredProfiles()
  assert(initialProfiles.length >= 2, 'Default profiles seeded with at least 2 profiles')
  assert(
    initialProfiles.some((p) => p.id === DEMO_HOMEOWNER_PROFILE.id && p.role === 'homeowner' && p.isSampleData),
    'Demo Homeowner profile seeded'
  )
  assert(
    initialProfiles.some((p) => p.id === DEMO_CONTRACTOR_PROFILE.id && p.role === 'contractor' && p.isSampleData),
    'Demo Contractor profile seeded'
  )

  // -----------------------------------------------------------------
  // Test 2: Role Selection & Switching Logic
  // -----------------------------------------------------------------
  console.log('\nTest 2: Role Selection & Switching')
  setActiveRole('contractor')
  assert(getActiveRole() === 'contractor', 'Active role set to contractor')
  const activeContractor = getActiveProfile()
  assert(activeContractor !== null && activeContractor.role === 'contractor', 'Active profile resolves to contractor')

  setActiveRole('homeowner')
  assert(getActiveRole() === 'homeowner', 'Active role switched to homeowner')
  const activeHomeowner = getActiveProfile()
  assert(activeHomeowner !== null && activeHomeowner.role === 'homeowner', 'Active profile resolves to homeowner')

  // Explicit profile id switching
  setActiveProfileId(DEMO_CONTRACTOR_PROFILE.id)
  assert(getActiveProfile()?.id === DEMO_CONTRACTOR_PROFILE.id, 'setActiveProfileId updates active profile')

  // -----------------------------------------------------------------
  // Test 3: Homeowner Profile Validation
  // -----------------------------------------------------------------
  console.log('\nTest 3: Homeowner Profile Validation')
  const val1 = validateHomeownerProfile({ fullName: '', email: '' })
  assert(!val1.isValid, 'Validation fails when required fields are empty')
  assert(Boolean(val1.errors.fullName), 'Error reported for empty full name')
  assert(Boolean(val1.errors.email), 'Error reported for empty email')

  const val2 = validateHomeownerProfile({ fullName: 'Rohan Joshi', email: 'invalid-email-format' })
  assert(!val2.isValid, 'Validation fails on invalid email format')
  assert(Boolean(val2.errors.email), 'Error reported for malformed email')

  const val3 = validateHomeownerProfile({
    fullName: 'Rohan Joshi',
    email: 'rohan.joshi@example.com',
    phone: '+91 98220 54321',
  })
  assert(val3.isValid, 'Validation passes for valid full name, email, and phone')
  assert(Object.keys(val3.errors).length === 0, 'No errors for valid input')

  // -----------------------------------------------------------------
  // Test 4: Homeowner Profile Creation and Updates
  // -----------------------------------------------------------------
  console.log('\nTest 4: Homeowner Profile Creation and Updates')
  const createdHomeowner = createHomeownerProfile({
    fullName: 'Vikram Mehta',
    email: 'vikram.mehta@example.com',
    phone: '+91 98888 11111',
    city: 'Pune',
    state: 'Maharashtra',
    description: 'Constructing modern 3BHK row house.',
  })
  assert(createdHomeowner.id.startsWith('profile-homeowner-'), 'Generated stable unique ID for homeowner profile')
  assert(createdHomeowner.fullName === 'Vikram Mehta', 'Full name saved correctly')
  assert(getActiveRole() === 'homeowner', 'Role automatically switched to homeowner on creation')
  assert(getActiveProfile()?.id === createdHomeowner.id, 'Created profile becomes the active profile')

  const updatedHomeowner = updateProfile(createdHomeowner.id, {
    description: 'Updated build description for modern row house.',
  })
  assert(
    (updatedHomeowner as HomeownerProfile).description === 'Updated build description for modern row house.',
    'Homeowner profile successfully updated'
  )

  // -----------------------------------------------------------------
  // Test 5: Contractor Profile Validation
  // -----------------------------------------------------------------
  console.log('\nTest 5: Contractor Profile Validation')
  const cVal1 = validateContractorProfile({
    fullName: '',
    email: '',
    specializations: [],
    serviceLocations: [],
  })
  assert(!cVal1.isValid, 'Contractor validation fails when required fields are empty')
  assert(Boolean(cVal1.errors.fullName), 'Primary contact name is required')
  assert(Boolean(cVal1.errors.email), 'Email address is required')
  assert(Boolean(cVal1.errors.specializations), 'Specializations are required (multi-select)')
  assert(Boolean(cVal1.errors.serviceLocations), 'Service locations are required')

  const cVal2 = validateContractorProfile({
    fullName: 'Kailash Patil',
    email: 'kailash@patilbuilders.in',
    specializations: ['General Civil Construction'],
    serviceLocations: ['Pune'],
    yearsExperience: 85, // unrealistically high
  })
  assert(!cVal2.isValid, 'Years of experience validation checks bounds')
  assert(Boolean(cVal2.errors.yearsExperience), 'Error reported for unrealistic experience')

  const cVal3 = validateContractorProfile({
    fullName: 'Kailash Patil',
    email: 'kailash@patilbuilders.in',
    specializations: ['General Civil Construction', 'RCC & Structural Works'],
    serviceLocations: ['Pune', 'PCMC'],
    yearsExperience: 18,
  })
  assert(cVal3.isValid, 'Contractor validation passes with valid complete inputs')

  // -----------------------------------------------------------------
  // Test 6: Contractor Profile Creation and Updates
  // -----------------------------------------------------------------
  console.log('\nTest 6: Contractor Profile Creation and Updates')
  const createdContractor = createContractorProfile({
    fullName: 'Kailash Patil',
    businessName: 'Patil Civil Infra',
    email: 'kailash@patilbuilders.in',
    phone: '+91 97654 32100',
    specializations: ['General Civil Construction', 'Turnkey Home Construction'],
    yearsExperience: 18,
    serviceLocations: ['Pune', 'PCMC'],
    description: 'High quality residential bungalows.',
    portfolioHighlights: 'Built 15+ bungalows.',
  })
  assert(createdContractor.id.startsWith('profile-contractor-'), 'Generated stable unique ID for contractor')
  assert(createdContractor.businessName === 'Patil Civil Infra', 'Business name recorded properly')
  assert(getActiveRole() === 'contractor', 'Active role set to contractor on contractor creation')
  assert(getActiveProfile()?.id === createdContractor.id, 'Created contractor is active profile')

  const updatedContractor = updateProfile(createdContractor.id, {
    yearsExperience: 19,
  })
  assert(
    (updatedContractor as ContractorProfile).yearsExperience === 19,
    'Contractor profile successfully updated'
  )

  // -----------------------------------------------------------------
  // Test 7: Privacy Boundaries & Sanitization Helpers
  // -----------------------------------------------------------------
  console.log('\nTest 7: Privacy Boundaries & Sanitization Helpers')
  const publicContractor = toPublicContractorProfile(createdContractor)
  assert(!('phone' in publicContractor), 'Contractor direct phone stripped from public profile')
  assert(!('email' in publicContractor), 'Contractor direct email stripped from public profile')
  assert(publicContractor.businessName === 'Patil Civil Infra', 'Public profile retains business name')
  assert(publicContractor.specializations.length === 2, 'Public profile retains specializations')
  assert(publicContractor.serviceLocations.length === 2, 'Public profile retains service locations')
  assert(publicContractor.hasDirectContactAvailable === true, 'Public profile indicates contact is protected')

  const publicHomeowner = toPublicHomeownerProfile(createdHomeowner)
  assert(!('phone' in publicHomeowner), 'Homeowner direct phone stripped from public profile')
  assert(!('email' in publicHomeowner), 'Homeowner direct email stripped from public profile')
  assert(publicHomeowner.displayName === 'Vikram Mehta', 'Public homeowner displays full name')
  assert(publicHomeowner.city === 'Pune', 'Public homeowner displays city')

  // -----------------------------------------------------------------
  // Test 8: Coexistence of Multiple Profiles & Zero Deletion on Role Switch
  // -----------------------------------------------------------------
  console.log('\nTest 8: Coexistence & Role Switching Retention')
  const countBeforeSwitch = getStoredProfiles().length
  setActiveRole('homeowner')
  assert(getStoredProfiles().length === countBeforeSwitch, 'Switching to homeowner does not delete contractor profile')
  assert(
    getStoredProfiles().some((p) => p.id === createdContractor.id),
    'Created contractor profile still exists after switching to homeowner'
  )

  setActiveRole('contractor')
  assert(getStoredProfiles().length === countBeforeSwitch, 'Switching back to contractor does not delete homeowner profile')
  assert(
    getStoredProfiles().some((p) => p.id === createdHomeowner.id),
    'Created homeowner profile still exists after switching to contractor'
  )

  // Test direct bulk save of profiles
  saveStoredProfiles(getStoredProfiles())
  assert(getStoredProfiles().length === countBeforeSwitch, 'saveStoredProfiles maintains store count')

  // -----------------------------------------------------------------
  // Test 9: Prototype Persistence Separation & Project Data Integrity
  // -----------------------------------------------------------------
  console.log('\nTest 9: Prototype Persistence Separation & Project Data Integrity')
  const profilesRaw = localStorage.getItem('oltrex_profiles_v1')
  assert(profilesRaw !== null, 'Profiles stored under separate key oltrex_profiles_v1')
  assert(!profilesRaw?.includes('password'), 'No passwords stored anywhere in localStorage')

  // Ensure project store is unaffected
  const projects = getStoredProjects()
  assert(projects.length >= 1, 'Existing project storage (oltrex_projects_v2) completely intact')
  assert(projects.some((p) => p.id === 'demo-project-v1'), 'Demo project still intact in project storage')

  // -----------------------------------------------------------------
  // Test 10: Reset Profiles to Demo
  // -----------------------------------------------------------------
  console.log('\nTest 10: Reset Profiles to Demo')
  resetProfilesToDemo()
  const resetProfiles = getStoredProfiles()
  assert(resetProfiles.length === 2, 'Resetting restores exactly 2 default demo profiles')
  assert(resetProfiles.some((p) => p.id === DEMO_HOMEOWNER_PROFILE.id), 'Demo homeowner restored')
  assert(resetProfiles.some((p) => p.id === DEMO_CONTRACTOR_PROFILE.id), 'Demo contractor restored')
  assert(getActiveRole() === 'homeowner', 'Active role resets to homeowner')

  // -----------------------------------------------------------------
  // Test 11: Specializations and Service Location Constants
  // -----------------------------------------------------------------
  console.log('\nTest 11: Specializations & Location Constants')
  assert(CONTRACTOR_SPECIALIZATIONS.includes('General Civil Construction'), 'Specializations include General Civil Construction')
  assert(CONTRACTOR_SPECIALIZATIONS.includes('RCC & Structural Works'), 'Specializations include RCC & Structural Works')
  assert(CONTRACTOR_SPECIALIZATIONS.includes('Turnkey Home Construction'), 'Specializations include Turnkey Home Construction')
  assert(COMMON_SERVICE_LOCATIONS.includes('Pune'), 'Service locations include Pune')

  console.log('\n=================================================================')
  console.log('✅ ALL PHASE 1 PROFILE & ROLE VERIFICATION TESTS PASSED!')
  console.log('=================================================================')
}

runVerification().catch((err) => {
  console.error('\nVerification failed:', err)
  process.exit(1)
})
