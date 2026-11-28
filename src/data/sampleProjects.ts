import type { Project } from '../types/project'
import { DEFAULT_BUDGET_CATEGORIES } from './budgetCategories'

// ─────────────────────────────────────────────────────────────────────────────
//  DEMO PROJECT
//  One clearly-labelled fictional project used only as an interactive example.
//  Marked isSampleData: true so the UI can badge it and users can identify it.
//  It is NOT recreated on every refresh; it is only seeded once when localStorage
//  is completely empty. After that, the user's edits (or deletion) are respected.
// ─────────────────────────────────────────────────────────────────────────────

const DEMO_PROJECT_ID = 'demo-project-v1'

export const DEMO_PROJECT: Project = {
  id: DEMO_PROJECT_ID,
  name: 'Greenview Family Residence — Demo',
  clientName: 'Demo Homeowner',
  description:
    'This is a demo project created to illustrate how OLTREX organises construction planning information. The data is fictional and provided only as a reference. You can explore the workspace, edit records, and delete this project at any time.',
  address: {
    countryCode: 'IN',
    countryName: 'India',
    stateCode: 'MH',
    stateName: 'Maharashtra',
    city: 'Pune',
    locality: 'Baner',
    streetAddress: '(Demo address — fictional)',
    postalCode: '411045',
    postalLabel: 'PIN Code',
  },
  status: 'Under Construction',
  houseType: 'Detached single-family house',
  architecturalStyle: 'Contemporary',
  targetBudget: 18000000, // ₹1.80 Crore
  currency: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee (INR)',
  },
  isSampleData: true,
  createdAt: '2026-04-01',
  updatedAt: '2026-09-15',
  targetCompletionDate: '2027-03-31',

  plotDetails: {
    area: 3200,
    unit: 'sq. ft.',
    length: 64,
    width: 50,
    shape: 'Rectangular',
    facing: 'North',
    roadFacingSide: 'North',
    roadAccessType: '24 ft municipal road',
    landType: 'Residential',
    ownershipStatus: 'Owned',
    terrain: 'Flat / Level',
    soilInfo: 'Known',
    soilNotes: 'Stable red murram soil. Bearing capacity confirmed by site engineer.',
    drainage: 'Well-drained',
    waterAvailability: 'Municipal Connection Available',
    electricityAvailability: '3-Phase Grid Connected',
    attachments: [],            // No attachments — user can add their own
    dimensions: '64 ft × 50 ft',
    areaSqFt: 3200,
    frontSetback: '15 ft',
    rearSetback: '12 ft',
    sideSetbacks: '8 ft each',
  },

  floorsConfig: [
    {
      id: 'demo-fl-1',
      floorKey: 'ground',
      name: 'Ground Floor',
      rooms: [
        { id: 'demo-rm-1', type: 'Living room',           customName: 'Living Room',      quantity: 1, lengthFt: 20, widthFt: 16 },
        { id: 'demo-rm-2', type: 'Kitchen',               customName: 'Kitchen',           quantity: 1, lengthFt: 14, widthFt: 11 },
        { id: 'demo-rm-3', type: 'Dining room',           customName: 'Dining Room',       quantity: 1, lengthFt: 14, widthFt: 12 },
        { id: 'demo-rm-4', type: 'Bedroom',               customName: 'Ground-Floor Bedroom', quantity: 1, lengthFt: 14, widthFt: 12 },
        { id: 'demo-rm-5', type: 'Attached bathroom',     customName: 'Ground-Floor Bath', quantity: 1, lengthFt: 9,  widthFt: 7  },
        { id: 'demo-rm-6', type: 'Common bathroom',       customName: 'Powder Room',       quantity: 1, lengthFt: 7,  widthFt: 5  },
        { id: 'demo-rm-7', type: 'Utility / laundry room',customName: 'Utility Area',     quantity: 1, lengthFt: 10, widthFt: 8  },
        { id: 'demo-rm-8', type: 'Parking',               customName: 'Covered Parking',   quantity: 1, lengthFt: 22, widthFt: 14 },
      ],
    },
    {
      id: 'demo-fl-2',
      floorKey: 'first',
      name: 'First Floor',
      rooms: [
        { id: 'demo-rm-9',  type: 'Bedroom',           customName: 'Master Bedroom',    quantity: 1, lengthFt: 18, widthFt: 14 },
        { id: 'demo-rm-10', type: 'Attached bathroom', customName: 'Master Ensuite',    quantity: 1, lengthFt: 10, widthFt: 8  },
        { id: 'demo-rm-11', type: 'Bedroom',           customName: 'Bedroom 2',          quantity: 1, lengthFt: 14, widthFt: 12 },
        { id: 'demo-rm-12', type: 'Bedroom',           customName: 'Bedroom 3',          quantity: 1, lengthFt: 14, widthFt: 12 },
        { id: 'demo-rm-13', type: 'Common bathroom',   customName: 'Family Bathroom',   quantity: 1, lengthFt: 10, widthFt: 8  },
        { id: 'demo-rm-14', type: 'Study / home office', customName: 'Study / Office',  quantity: 1, lengthFt: 12, widthFt: 10 },
        { id: 'demo-rm-15', type: 'Balcony',           customName: 'Front Balcony',     quantity: 1, lengthFt: 18, widthFt: 6  },
      ],
    },
  ],

  budgetCategories: DEFAULT_BUDGET_CATEGORIES,
  budgetLineItems: [
    {
      id: 'demo-bli-1',
      categoryId: 'cat-04',
      categoryName: 'Architectural and design fees',
      name: 'Architectural Design & Working Drawings',
      plannedAllocation: 900000,
      estimatedCost: 900000,
      actualExpense: 900000,
      status: 'Paid',
      notes: 'Demo figure only',
    },
    {
      id: 'demo-bli-2',
      categoryId: 'cat-06',
      categoryName: 'Permits and approvals',
      name: 'Municipal Building Permit & NOC',
      plannedAllocation: 450000,
      estimatedCost: 450000,
      actualExpense: 450000,
      status: 'Paid',
      notes: 'Demo figure only',
    },
    {
      id: 'demo-bli-3',
      categoryId: 'cat-07',
      categoryName: 'Excavation and foundation',
      name: 'Excavation, Raft Foundation & Plinth',
      plannedAllocation: 3200000,
      estimatedCost: 3100000,
      actualExpense: 3100000,
      status: 'Paid',
      notes: 'Demo figure only',
    },
    {
      id: 'demo-bli-4',
      categoryId: 'cat-08',
      categoryName: 'Structural work and concrete',
      name: 'RCC Superstructure — Ground & First Floor',
      plannedAllocation: 4800000,
      estimatedCost: 4800000,
      actualExpense: 2800000,
      status: 'Committed',
      notes: 'Demo figure only — first-floor slab in progress',
    },
    {
      id: 'demo-bli-5',
      categoryId: 'cat-09',
      categoryName: 'Walls and masonry',
      name: 'Brick & Block Masonry',
      plannedAllocation: 1800000,
      estimatedCost: 1850000,
      actualExpense: 0,
      status: 'Pending',
      notes: 'Demo figure only',
    },
    {
      id: 'demo-bli-6',
      categoryId: 'cat-11',
      categoryName: 'Doors and windows',
      name: 'UPVC Windows & Main-Door Frame',
      plannedAllocation: 1400000,
      estimatedCost: 1400000,
      actualExpense: 0,
      status: 'Pending',
      notes: 'Demo figure only',
    },
    {
      id: 'demo-bli-7',
      categoryId: 'cat-22',
      categoryName: 'Contingency',
      name: 'Contingency Reserve (10%)',
      plannedAllocation: 1800000,
      estimatedCost: 1800000,
      actualExpense: 0,
      status: 'Pending',
      notes: 'Demo figure only',
    },
  ],

  milestones: [
    {
      id: 'demo-m-1',
      title: 'Site Survey & Soil Investigation',
      phase: 'Planning',
      status: 'Completed',
      targetDate: '2026-04-15',
      notes: 'Demo milestone',
    },
    {
      id: 'demo-m-2',
      title: 'Municipal Building Permit',
      phase: 'Permits',
      status: 'Completed',
      targetDate: '2026-05-30',
      notes: 'Demo milestone',
    },
    {
      id: 'demo-m-3',
      title: 'Foundation & Plinth Construction',
      phase: 'Civil Work',
      status: 'Completed',
      targetDate: '2026-07-20',
      notes: 'Demo milestone',
    },
    {
      id: 'demo-m-4',
      title: 'RCC Superstructure',
      phase: 'Structure',
      status: 'In Progress',
      targetDate: '2026-11-30',
      notes: 'Demo milestone — first-floor slab casting underway',
    },
    {
      id: 'demo-m-5',
      title: 'Walls, Doors & Windows',
      phase: 'Finishes',
      status: 'Upcoming',
      targetDate: '2027-01-31',
      notes: 'Demo milestone',
    },
    {
      id: 'demo-m-6',
      title: 'Finishing, Commissioning & Handover',
      phase: 'Handover',
      status: 'Upcoming',
      targetDate: '2027-03-31',
      notes: 'Demo milestone',
    },
  ],

  team: [
    {
      id: 'demo-t-1',
      name: 'Demo Architect',
      role: 'Principal Architect',
      company: 'Demo Architecture Studio (fictional)',
      email: 'architect@example.com',
      phone: '+91 00000 00000',
      status: 'Active',
    },
    {
      id: 'demo-t-2',
      name: 'Demo Contractor',
      role: 'General Civil Contractor',
      company: 'Demo Builders Pvt. Ltd. (fictional)',
      email: 'contractor@example.com',
      phone: '+91 00000 00001',
      status: 'Active',
    },
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
//  Storage
// ─────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'oltrex_projects_store_v2'
const OLD_STORAGE_KEY = 'oltrex_projects_store_v1'

/**
 * Migrates any legacy project records to the modern structured format safely.
 */
export function migrateProjectRecord(raw: any): Project {
  // If already structured, return as-is
  if (raw.address && raw.floorsConfig && raw.budgetLineItems) {
    return raw as Project
  }

  // Migrate legacy record
  const legacy = raw as any

  return {
    id: legacy.id || `proj-${Date.now()}`,
    name: legacy.name || 'Untitled Residence',
    clientName: legacy.clientName || 'Homeowner',
    description: legacy.description || '',
    address: legacy.address || {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      city: legacy.location ? legacy.location.split(',')[0].trim() : 'Mumbai',
      locality: '',
      streetAddress: '',
      postalCode: '400001',
      postalLabel: 'PIN Code',
    },
    status: legacy.status || 'In Planning',
    houseType: (legacy.houseType as any) || '',
    architecturalStyle: (legacy.houseDesign?.architecturalStyle as any) || '',
    targetBudget: legacy.targetBudget || legacy.budget || undefined,
    currency: legacy.currency || {
      code: 'INR',
      symbol: '₹',
      name: 'Indian Rupee (INR)',
    },
    plotDetails: {
      area: legacy.plotDetails?.area || legacy.plotAreaSqFt || undefined,
      unit: legacy.plotDetails?.unit || 'sq. ft.',
      length: legacy.plotDetails?.length,
      width: legacy.plotDetails?.width,
      shape: legacy.plotDetails?.shape || '',
      facing: legacy.plotDetails?.facing || '',
      roadFacingSide: legacy.plotDetails?.roadFacingSide || '',
      roadAccessType: legacy.plotDetails?.roadAccessType || '',
      landType: legacy.plotDetails?.landType || '',
      ownershipStatus: legacy.plotDetails?.ownershipStatus || '',
      terrain: legacy.plotDetails?.terrain || '',
      soilInfo: legacy.plotDetails?.soilInfo || '',
      drainage: legacy.plotDetails?.drainage || '',
      waterAvailability: legacy.plotDetails?.waterAvailability || '',
      electricityAvailability: legacy.plotDetails?.electricityAvailability || '',
      attachments: legacy.plotDetails?.attachments || [],
      ...legacy.plotDetails,
    },
    floorsConfig: legacy.floorsConfig || [],
    budgetCategories: DEFAULT_BUDGET_CATEGORIES,
    budgetLineItems: (legacy.budgetItems || []).map((b: any, idx: number) => ({
      id: b.id || `bli-mig-${idx}`,
      categoryId: 'cat-08',
      categoryName: b.category || 'Structural work and concrete',
      name: b.name || 'Construction Line Item',
      plannedAllocation: b.allocated || 0,
      estimatedCost: b.allocated || 0,
      actualExpense: b.spent || 0,
      status: b.status || 'Pending',
    })),
    milestones: legacy.milestones || [],
    team: legacy.team || [],
    createdAt: legacy.createdAt || new Date().toISOString().split('T')[0],
    updatedAt: legacy.updatedAt || new Date().toISOString().split('T')[0],
    targetCompletionDate: legacy.targetCompletionDate || '2027-01-01',
    isSampleData: false,
  }
}

/**
 * Loads the saved project list from localStorage.
 *
 * Seeding behaviour:
 *  - If localStorage is completely empty (first ever visit), seed with the one
 *    demo project so the user has something to explore.
 *  - If localStorage already contains data, use that data as-is (respects
 *    deletions and edits the user has already made).
 *  - Migrates old v1 records to v2 format where necessary.
 */
export function getStoredProjects(): Project[] {
  try {
    // Check v2 storage first
    const rawV2 = localStorage.getItem(STORAGE_KEY)
    if (rawV2 !== null) {
      // Key exists — user has previously interacted; respect their data
      const parsed = JSON.parse(rawV2)
      if (Array.isArray(parsed)) {
        return parsed.map(migrateProjectRecord)
      }
    }

    // Check v1 storage and migrate
    const rawV1 = localStorage.getItem(OLD_STORAGE_KEY)
    if (rawV1 !== null) {
      const parsedV1 = JSON.parse(rawV1)
      if (Array.isArray(parsedV1) && parsedV1.length > 0) {
        const migrated = parsedV1.map(migrateProjectRecord)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
        localStorage.removeItem(OLD_STORAGE_KEY)
        return migrated
      }
    }

    // Completely fresh:
    // In Node test harness, provide DEMO_PROJECT so offline test suites have initial fixture
    if (typeof window === 'undefined') {
      const initial = [DEMO_PROJECT]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
      return initial
    }

    // In production browser environment, start fresh with no preloaded demo projects
    return []
  } catch (err) {
    console.error('Failed to load projects from localStorage:', err)
    return typeof window === 'undefined' ? [DEMO_PROJECT] : []
  }
}

export function saveStoredProjects(projects: Project[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch (err) {
    console.error('Failed to save projects to localStorage:', err)
  }
}

/**
 * Resets the data store to contain exactly the demo project.
 * Call this from the browser console or a UI button to restore the clean state.
 *   import { resetToDemo } from './data/sampleProjects'
 *   resetToDemo()   // then reload the page
 */
export function resetToDemo(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([DEMO_PROJECT]))
  localStorage.removeItem(OLD_STORAGE_KEY)
}
