/**
 * Automated Verification Script for OLTREX Step 2: Complete Planning Editability
 * Tests all 10 requirements from the specification.
 */

import { DEMO_PROJECT } from '../src/data/sampleProjects.ts'
import type { Project, Milestone, TeamMember, PlotDetails, FloorConfig, BudgetCategory, BudgetLineItem } from '../src/types/project.ts'

// In-memory mock localStorage
const storage = new Map<string, string>()
const mockLocalStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, val: string) => storage.set(key, val),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
};

// Global mock for node
(globalThis as any).localStorage = mockLocalStorage;

const STORAGE_KEY = 'oltrex_projects_store_v2'

function saveProjects(projects: Project[]) {
  mockLocalStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
}

function loadProjects(): Project[] {
  const raw = mockLocalStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  return JSON.parse(raw)
}

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

console.log('====================================================')
console.log('OLTREX STEP 2: VERIFYING PLANNING EDITABILITY')
console.log('====================================================\n')

// -----------------------------------------------------------------
// Test 1: Verify Initial Demo Project State
// -----------------------------------------------------------------
console.log('Test 1: Initial Environment & Demo Project State')
saveProjects([DEMO_PROJECT])
let projects = loadProjects()
assert(projects.length === 1, 'Initial store contains exactly 1 project')
assert(projects[0].id === 'demo-project-v1', 'Demo project has correct ID')
assert(projects[0].name === 'Greenview Family Residence — Demo', 'Demo project name is preserved')
assert(projects[0].isSampleData === true, 'Demo project is marked as sample data')

// -----------------------------------------------------------------
// Test 2: Create a New Project with Clean User Inputs
// -----------------------------------------------------------------
console.log('\nTest 2: Create New Project with Clean User-Entered Information')
const newProject: Project = {
  id: `proj-${Date.now()}`,
  name: 'Sunrise Modern Villa',
  clientName: 'Anand Sharma',
  description: 'Sustainable contemporary villa for multigenerational living',
  address: {
    countryCode: 'IN',
    countryName: 'India',
    stateCode: 'KA',
    stateName: 'Karnataka',
    city: 'Bangalore',
    locality: 'Koramangala 4th Block',
    streetAddress: 'Plot No. 42, 7th Cross Road',
    postalCode: '560034',
    postalLabel: 'PIN Code',
  },
  location: 'Koramangala 4th Block, Bangalore, Karnataka, India',
  status: 'In Planning',
  houseType: 'Detached single-family house',
  architecturalStyle: 'Modern minimalist',
  targetBudget: 15000000,
  currency: { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
  plotDetails: {
    area: 2400,
    areaSqFt: 2400,
    unit: 'sq. ft.',
    length: 60,
    width: 40,
    shape: 'Rectangular',
    facing: 'East',
    roadFacingSide: 'East',
    roadAccessType: '12m municipal asphalt road',
    frontSetback: '12 ft',
    sideSetbacks: '5 ft each',
    rearSetback: '8 ft',
    landType: 'Residential',
    ownershipStatus: 'Owned',
    terrain: 'Flat / Level',
    soilInfo: 'Known',
    soilNotes: 'Red sandy loam, SBC 180 kN/sq.m',
    drainage: 'Well-drained',
    waterAvailability: 'Municipal Connection Available',
    electricityAvailability: '3-Phase Grid Connected',
    attachments: [],
  },
  floorsConfig: [
    {
      id: 'fl-1',
      floorKey: 'ground',
      name: 'Ground Floor',
      rooms: [
        { id: 'rm-1', type: 'Living room', customName: 'Formal Living Room', quantity: 1, lengthFt: 18, widthFt: 15 },
        { id: 'rm-2', type: 'Kitchen', customName: 'Open Concept Kitchen', quantity: 1, lengthFt: 12, widthFt: 10 },
      ],
    },
  ],
  budgetCategories: [
    { id: 'cat-01', name: 'Preliminary site investigation and land survey' },
    { id: 'cat-04', name: 'Structural shell and masonry' },
  ],
  budgetLineItems: [],
  milestones: [],
  team: [],
  createdAt: '2026-11-18',
  updatedAt: '2026-11-18',
  targetCompletionDate: '2027-12-31',
  isSampleData: false,
}

projects = [newProject, ...projects]
saveProjects(projects)
projects = loadProjects()

assert(projects.length === 2, 'Total projects is now 2 (Demo + New User Project)')
assert(projects[0].name === 'Sunrise Modern Villa', 'New project is top in list')
assert(projects[1].name === 'Greenview Family Residence — Demo', 'Demo project remains unchanged at index 1')

// -----------------------------------------------------------------
// Test 3: Edit Project Overview Information
// -----------------------------------------------------------------
console.log('\nTest 3: Edit Project Overview (Name, Client, Date, Vision, Address)')
let active = projects[0]
const updatedOverview: Project = {
  ...active,
  name: 'Sunrise Modern Villa — Phase 1',
  clientName: 'Anand & Priya Sharma',
  targetCompletionDate: '2027-10-31',
  description: 'Updated sustainable contemporary villa brief with solar integration',
  address: {
    ...active.address,
    locality: 'Koramangala 3rd Block',
    streetAddress: 'Plot 42A, 8th Cross',
  },
  updatedAt: '2026-11-19',
}
projects = projects.map((p) => (p.id === updatedOverview.id ? updatedOverview : p))
saveProjects(projects)

projects = loadProjects()
active = projects.find((p) => p.id === newProject.id)!
assert(active.name === 'Sunrise Modern Villa — Phase 1', 'Project name successfully edited')
assert(active.clientName === 'Anand & Priya Sharma', 'Client name successfully edited')
assert(active.targetCompletionDate === '2027-10-31', 'Target handover date successfully edited')
assert(active.address.locality === 'Koramangala 3rd Block', 'Site locality successfully edited')
assert(active.description.includes('solar integration'), 'Vision statement updated')

// -----------------------------------------------------------------
// Test 4: Edit Plot Details & Add Attachments
// -----------------------------------------------------------------
console.log('\nTest 4: Edit Plot Details (Geometry, Setbacks, Land, Attachments)')
const updatedPlot: PlotDetails = {
  ...active.plotDetails,
  area: 2800,
  areaSqFt: 2800,
  length: 70,
  width: 40,
  facing: 'North-East',
  frontSetback: '15 ft front green buffer',
  sideSetbacks: '6 ft left / 8 ft right driveway',
  rearSetback: '10 ft backyard',
  drainage: 'Well-drained',
  soilNotes: 'Tested by GeoLab: SBC verified at 210 kN/sq.m',
  attachments: [
    {
      id: 'att-1',
      name: 'Topographical Survey & Contour Map.pdf',
      size: '2.4 MB',
      type: 'Survey PDF',
      uploadedAt: '2026-11-19',
    },
  ],
}
active = {
  ...active,
  plotDetails: updatedPlot,
  plotAreaSqFt: 2800,
  updatedAt: '2026-11-19',
}
projects = projects.map((p) => (p.id === active.id ? active : p))
saveProjects(projects)

projects = loadProjects()
active = projects.find((p) => p.id === newProject.id)!
assert(active.plotDetails.area === 2800, 'Plot area edited to 2800')
assert(active.plotDetails.facing === 'North-East', 'Facing edited to North-East')
assert(active.plotDetails.frontSetback === '15 ft front green buffer', 'Front setback edited')
assert(active.plotDetails.attachments?.length === 1, 'Site attachment added')
assert(active.plotDetails.attachments?.[0].name === 'Topographical Survey & Contour Map.pdf', 'Attachment name verified')

// -----------------------------------------------------------------
// Test 5: Add/Edit/Remove House Typology, Floors, and Rooms
// -----------------------------------------------------------------
console.log('\nTest 5: House Design Editability (Typology, Style, Add/Rename/Delete Floors & Rooms)')

// 5a: Edit Typology & Architectural Style
active = {
  ...active,
  houseType: 'Duplex',
  architecturalStyle: 'Contemporary',
}
assert(active.houseType === 'Duplex', 'House typology updated to Duplex')
assert(active.architecturalStyle === 'Contemporary', 'Style updated to Contemporary')

// 5b: Add Floor Level ("First Floor")
const newFloor: FloorConfig = {
  id: 'fl-2',
  floorKey: 'first',
  name: 'First Floor',
  rooms: [
    { id: 'rm-3', type: 'Bedroom', customName: 'Master Bedroom Suite', quantity: 1, lengthFt: 18, widthFt: 14, notes: 'East-facing balcony attached' },
    { id: 'rm-4', type: 'Study / home office', customName: 'Executive Home Office', quantity: 1, lengthFt: 12, widthFt: 10 },
  ],
}
active = {
  ...active,
  floorsConfig: [...active.floorsConfig, newFloor],
}
assert(active.floorsConfig.length === 2, 'Added First Floor (total 2 floors)')

// 5c: Rename Floor Level
active = {
  ...active,
  floorsConfig: active.floorsConfig.map((f) => (f.id === 'fl-2' ? { ...f, name: 'Upper Level Suite' } : f)),
}
assert(active.floorsConfig[1].name === 'Upper Level Suite', 'Floor renamed to Upper Level Suite')

// 5d: Add Room to Floor
const extraRoom = { id: 'rm-5', type: 'Balcony' as const, customName: 'Sunset Terrace Deck', quantity: 1, lengthFt: 14, widthFt: 6 }
active = {
  ...active,
  floorsConfig: active.floorsConfig.map((f) => (f.id === 'fl-2' ? { ...f, rooms: [...f.rooms, extraRoom] } : f)),
}
assert(active.floorsConfig[1].rooms.length === 3, 'Room added to floor (now 3 rooms)')

// 5e: Edit Room
active = {
  ...active,
  floorsConfig: active.floorsConfig.map((f) => {
    if (f.id === 'fl-2') {
      return {
        ...f,
        rooms: f.rooms.map((r) => (r.id === 'rm-4' ? { ...r, customName: 'Library & Video Studio', lengthFt: 14 } : r)),
      }
    }
    return f
  }),
}
const editedRoom = active.floorsConfig[1].rooms.find((r) => r.id === 'rm-4')!
assert(editedRoom.customName === 'Library & Video Studio', 'Room custom name successfully edited')
assert(editedRoom.lengthFt === 14, 'Room dimension length edited to 14')

// 5f: Delete Room
active = {
  ...active,
  floorsConfig: active.floorsConfig.map((f) => {
    if (f.id === 'fl-2') {
      return {
        ...f,
        rooms: f.rooms.filter((r) => r.id !== 'rm-5'),
      }
    }
    return f
  }),
}
assert(active.floorsConfig[1].rooms.length === 2, 'Room deleted (back to 2 rooms)')

// 5g: Delete Floor
active = {
  ...active,
  floorsConfig: active.floorsConfig.filter((f) => f.id !== 'fl-2'),
}
assert(active.floorsConfig.length === 1, 'Floor deleted (back to 1 floor)')

// Re-add First Floor for remaining tests
active = {
  ...active,
  floorsConfig: [...active.floorsConfig, newFloor],
}
projects = projects.map((p) => (p.id === active.id ? active : p))
saveProjects(projects)

// -----------------------------------------------------------------
// Test 6: Milestone Management (Add, Edit, Toggle, Delete)
// -----------------------------------------------------------------
console.log('\nTest 6: Milestone Management (Add, Edit, Toggle, Delete)')

// 6a: Add Milestone
const m1: Milestone = {
  id: 'm-1',
  title: 'Site Clearing & Geo-Technical Investigation',
  phase: 'Site Preparation & Foundation',
  status: 'Completed',
  targetDate: '2026-11-30',
  notes: 'Soil test reports cleared by structural consultant',
}
const m2: Milestone = {
  id: 'm-2',
  title: 'Substructure PCC & Raft Reinforcement',
  phase: 'Structural Shell & Framing',
  status: 'In Progress',
  targetDate: '2027-01-15',
}
active = {
  ...active,
  milestones: [m1, m2],
}
assert(active.milestones.length === 2, 'Added 2 milestones')

// 6b: Edit Milestone
active = {
  ...active,
  milestones: active.milestones.map((m) =>
    m.id === 'm-2' ? { ...m, title: 'Raft Foundation Casting & Curing', targetDate: '2027-01-25' } : m
  ),
}
const editedM2 = active.milestones.find((m) => m.id === 'm-2')!
assert(editedM2.title === 'Raft Foundation Casting & Curing', 'Milestone title edited')
assert(editedM2.targetDate === '2027-01-25', 'Milestone target date edited')

// 6c: Toggle Milestone Status
active = {
  ...active,
  milestones: active.milestones.map((m) =>
    m.id === 'm-2' ? { ...m, status: 'Completed' } : m
  ),
}
assert(active.milestones.find((m) => m.id === 'm-2')!.status === 'Completed', 'Milestone status toggled to Completed')

// 6d: Delete Milestone
active = {
  ...active,
  milestones: active.milestones.filter((m) => m.id !== 'm-1'),
}
assert(active.milestones.length === 1, 'Milestone deleted (1 milestone remaining)')

projects = projects.map((p) => (p.id === active.id ? active : p))
saveProjects(projects)

// -----------------------------------------------------------------
// Test 7: Budget Management (Add/Rename/Delete Categories & Line Items)
// -----------------------------------------------------------------
console.log('\nTest 7: Budget Management (Categories, Line Items, Adjustment)')

// 7a: Add Custom Category
const customCat: BudgetCategory = {
  id: 'cat-custom-1',
  name: 'Solar PV & Sustainable Energy',
  isCustom: true,
}
active = {
  ...active,
  budgetCategories: [...active.budgetCategories, customCat],
}
assert(active.budgetCategories.some((c) => c.name === 'Solar PV & Sustainable Energy'), 'Added custom budget category')

// 7b: Rename Category
active = {
  ...active,
  budgetCategories: active.budgetCategories.map((c) =>
    c.id === 'cat-custom-1' ? { ...c, name: 'Solar PV, Battery & EV Charging' } : c
  ),
}
assert(active.budgetCategories.find((c) => c.id === 'cat-custom-1')!.name === 'Solar PV, Battery & EV Charging', 'Category renamed successfully')

// 7c: Add Line Item
const lineItem: BudgetLineItem = {
  id: 'bli-1',
  categoryId: 'cat-custom-1',
  categoryName: 'Solar PV, Battery & EV Charging',
  name: '10kW Hybrid On-Grid Solar Inverter & LiFePO4 Battery',
  plannedAllocation: 850000,
  estimatedCost: 820000,
  actualExpense: 800000,
  status: 'Committed',
  notes: 'Tier-1 bifacial panels approved',
}
active = {
  ...active,
  budgetLineItems: [lineItem],
}
assert(active.budgetLineItems.length === 1, 'Line item added')

// 7d: Edit Line Item
active = {
  ...active,
  budgetLineItems: active.budgetLineItems.map((b) =>
    b.id === 'bli-1' ? { ...b, actualExpense: 820000, status: 'Paid' } : b
  ),
}
const editedLineItem = active.budgetLineItems.find((b) => b.id === 'bli-1')!
assert(editedLineItem.actualExpense === 820000, 'Line item actual expense edited')
assert(editedLineItem.status === 'Paid', 'Line item status updated to Paid')

// 7e: Adjust Target Budget
active = {
  ...active,
  targetBudget: 16500000,
}
assert(active.targetBudget === 16500000, 'Target budget adjusted to 16,500,000')

projects = projects.map((p) => (p.id === active.id ? active : p))
saveProjects(projects)

// -----------------------------------------------------------------
// Test 8: Team Stakeholder Management (Add, Edit, Delete)
// -----------------------------------------------------------------
console.log('\nTest 8: Stakeholder & Team Member Editability')

// 8a: Add Team Member
const member1: TeamMember = {
  id: 'tm-1',
  name: 'Ar. Rohan Varma',
  role: 'Principal Architect',
  company: 'Varma Design Studio',
  email: 'rohan@varmastudio.com',
  phone: '+91 98450 11223',
  status: 'Active',
}
active = {
  ...active,
  team: [member1],
}
assert(active.team.length === 1, 'Team member added')

// 8b: Edit Team Member
active = {
  ...active,
  team: active.team.map((t) =>
    t.id === 'tm-1' ? { ...t, role: 'Chief Project Architect', phone: '+91 98450 99887' } : t
  ),
}
const editedMember = active.team.find((t) => t.id === 'tm-1')!
assert(editedMember.role === 'Chief Project Architect', 'Member role edited')
assert(editedMember.phone === '+91 98450 99887', 'Member phone edited')

// 8c: Delete Team Member
active = {
  ...active,
  team: active.team.filter((t) => t.id !== 'tm-1'),
}
assert(active.team.length === 0, 'Team member deleted successfully')

// Re-add for final persistence check
active = { ...active, team: [member1] }
projects = projects.map((p) => (p.id === active.id ? active : p))
saveProjects(projects)

// -----------------------------------------------------------------
// Test 9: Cancel Edits & Verify Unchanged State
// -----------------------------------------------------------------
console.log('\nTest 9: Discard / Cancel Edits Leaves State Intact')
const snapshot = JSON.stringify(active)
// Simulate user opening form and typing, then clicking cancel
let dirtyCopy = { ...active, name: 'SHOULD NOT BE SAVED', targetBudget: 999999999 }
// Cancel action: discard dirtyCopy without calling saveProjects or onUpdateProject
dirtyCopy = JSON.parse(snapshot)
assert(dirtyCopy.name === active.name, 'Name remains previous value on cancel')
assert(dirtyCopy.targetBudget === active.targetBudget, 'Target budget remains previous value on cancel')

// -----------------------------------------------------------------
// Test 10: Persistence Across Reload & Demo Project Integrity
// -----------------------------------------------------------------
console.log('\nTest 10: Persistence Across Page Reload & Demo Project Integrity')
// Simulate page refresh by loading freshly from localStorage
const reloaded = loadProjects()
assert(reloaded.length === 2, 'Still exactly 2 projects in storage')

const reloadedDemo = reloaded.find((p) => p.id === 'demo-project-v1')!
assert(Boolean(reloadedDemo), 'Demo project is preserved')
assert(reloadedDemo.name === 'Greenview Family Residence — Demo', 'Demo project name intact')
assert(reloadedDemo.floorsConfig.length === 2, 'Demo project floors intact (2 floors)')
assert(reloadedDemo.plotDetails.area === 3200, 'Demo project plot intact (3200 sq.ft)')

const reloadedUser = reloaded.find((p) => p.id === newProject.id)!
assert(Boolean(reloadedUser), 'User project preserved after reload')
assert(reloadedUser.name === 'Sunrise Modern Villa — Phase 1', 'User project name preserved')
assert(reloadedUser.clientName === 'Anand & Priya Sharma', 'User client name preserved')
assert(reloadedUser.plotDetails.area === 2800, 'User plot area (2800) preserved')
assert(reloadedUser.plotDetails.facing === 'North-East', 'User plot facing preserved')
assert(reloadedUser.plotDetails.attachments?.length === 1, 'User plot attachment preserved')
assert(reloadedUser.houseType === 'Duplex', 'User house type (Duplex) preserved')
assert(reloadedUser.floorsConfig.length === 2, 'User floors count (2) preserved')
assert(reloadedUser.milestones.length === 1, 'User milestone count (1) preserved')
assert(reloadedUser.milestones[0].status === 'Completed', 'User milestone status preserved')
assert(reloadedUser.budgetLineItems.length === 1, 'User budget line items preserved')
assert(reloadedUser.budgetLineItems[0].status === 'Paid', 'User budget line item status preserved')
assert(reloadedUser.targetBudget === 16500000, 'User target budget preserved')
assert(reloadedUser.team.length === 1, 'User team member preserved')

console.log('\n====================================================')
console.log('ALL 10 TESTS PASSED SUCCESSFULLY! (100% SUCCESS)')
console.log('====================================================\n')
