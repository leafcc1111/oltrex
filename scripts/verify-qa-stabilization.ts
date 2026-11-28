/**
 * Comprehensive Automated Verification Script for OLTREX:
 * Home Planning System QA Corrections & Functional Stabilization Pass
 *
 * Tests real shared application logic and IndexedDB document storage lifecycle.
 */

// Polyfill IndexedDB environment for Node.js
import 'fake-indexeddb/auto'

import { PLANNING_GUIDANCE } from '../src/data/planningGuidance.ts'
import {
  validateFile,
  formatFileSize,
  saveDocument,
  getDocumentBlob,
  deleteStoredDocument,
  reassociateDocuments,
  deleteProjectDocuments,
  getAllProjectDocumentIds
} from '../src/services/documentStorage.ts'
import { calculateFloorRooms, calculateBuildingProgram } from '../src/utils/roomCalculations.ts'
import {
  formatPlotAreaDisplay,
  formatDimensionsDisplay,
  formatTargetBudgetDisplay
} from '../src/utils/projectFormatting.ts'
import {
  hasUnsavedProjectChanges
} from '../src/utils/projectChangeDetection.ts'
import { migrateProjectRecord, DEMO_PROJECT } from '../src/data/sampleProjects.ts'
import type { Project, FloorConfig } from '../src/types/project.ts'

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`)
    throw new Error(`Assertion failed: ${msg}`)
  }
  console.log(`  ✓ ${msg}`)
}

async function runVerification() {
  console.log('=================================================================')
  console.log('OLTREX: QA CORRECTIONS & FUNCTIONAL STABILIZATION VERIFICATION')
  console.log('=================================================================\n')

  // -----------------------------------------------------------------
  // Test 1: Shared Plot Formatting and Dimension Independence
  // -----------------------------------------------------------------
  console.log('Test 1: Shared Plot Formatting & Dimension Independence')

  assert(formatPlotAreaDisplay(undefined) === 'Not specified', 'formatPlotAreaDisplay(undefined) returns "Not specified"')
  assert(formatPlotAreaDisplay(0) === 'Not specified', 'formatPlotAreaDisplay(0) returns "Not specified"')
  assert(formatPlotAreaDisplay(3200, 'sq. ft.') === '3,200 sq. ft.', 'formatPlotAreaDisplay formats sq. ft. correctly')
  assert(formatPlotAreaDisplay(300, 'sq. m.') === '300 sq. m.', 'formatPlotAreaDisplay formats sq. m. correctly')

  assert(formatDimensionsDisplay(undefined, undefined) === 'Not specified', 'formatDimensionsDisplay(undefined, undefined) returns "Not specified"')
  assert(formatDimensionsDisplay(60, undefined) === 'Not specified', 'formatDimensionsDisplay with missing width returns "Not specified"')
  assert(formatDimensionsDisplay(undefined, 40) === 'Not specified', 'formatDimensionsDisplay with missing length returns "Not specified"')
  assert(formatDimensionsDisplay(60, 40, 'ft') === '60 ft × 40 ft', 'formatDimensionsDisplay with both dimensions returns "60 ft × 40 ft"')
  assert(formatDimensionsDisplay(18, 12, 'm') === '18 m × 12 m', 'formatDimensionsDisplay with meters returns "18 m × 12 m"')

  assert(formatTargetBudgetDisplay(undefined) === 'Not set', 'formatTargetBudgetDisplay(undefined) returns "Not set"')
  const formattedBudget = formatTargetBudgetDisplay(18000000, 'INR', '₹')
  assert(formattedBudget.startsWith('₹') && formattedBudget.includes('80'), 'formatTargetBudgetDisplay formats numeric budget with currency symbol')

  // -----------------------------------------------------------------
  // Test 2: Shared Room Calculations across Floors & Building Program
  // -----------------------------------------------------------------
  console.log('\nTest 2: Shared Room Calculations (roomCalculations.ts)')

  const sampleFloors: FloorConfig[] = [
    {
      id: 'fl-ground',
      floorKey: 'level-1',
      name: 'Ground Floor',
      rooms: [
        { id: 'rm-1', type: 'Living room', customName: 'Formal Living', quantity: 1, lengthFt: 22, widthFt: 16 },
        { id: 'rm-2', type: 'Kitchen', customName: 'Wet & Dry Kitchen', quantity: 1, lengthFt: 18, widthFt: 12 },
        { id: 'rm-3', type: 'Bedroom', customName: 'Guest Suite', quantity: 1, lengthFt: 16, widthFt: 14 },
        { id: 'rm-4', type: 'Common bathroom', customName: 'Powder Room', quantity: 1, lengthFt: 8, widthFt: 6 },
      ],
    },
    {
      id: 'fl-first',
      floorKey: 'level-2',
      name: 'First Floor',
      rooms: [
        // One room record with quantity 2 representing two identical bedrooms
        { id: 'rm-5', type: 'Bedroom', customName: 'Children Bedroom', quantity: 2, lengthFt: 16, widthFt: 14 },
        { id: 'rm-6', type: 'Bedroom', customName: 'Primary Bedroom', quantity: 1, lengthFt: 20, widthFt: 16 },
        { id: 'rm-7', type: 'Attached bathroom', customName: 'Ensuite Bathroom', quantity: 3, lengthFt: 10, widthFt: 8 },
        { id: 'rm-8', type: 'Balcony', customName: 'Sunset Terrace', quantity: 1 },
      ],
    },
  ]

  const groundFloorCount = calculateFloorRooms(sampleFloors[0])
  const firstFloorCount = calculateFloorRooms(sampleFloors[1])

  assert(groundFloorCount === 4, `calculateFloorRooms: Ground floor has 4 rooms (actual: ${groundFloorCount})`)
  assert(firstFloorCount === 7, `calculateFloorRooms: First floor has 7 rooms with quantities (actual: ${firstFloorCount})`)

  const buildingProgram = calculateBuildingProgram(sampleFloors)
  assert(buildingProgram.totalFloors === 2, `calculateBuildingProgram: Floors sum to 2 (actual: ${buildingProgram.totalFloors})`)
  assert(buildingProgram.totalRooms === 11, `calculateBuildingProgram: Total rooms sum to 11 (actual: ${buildingProgram.totalRooms})`)
  assert(buildingProgram.totalBedrooms === 4, `calculateBuildingProgram: Bedrooms sum to 4 (actual: ${buildingProgram.totalBedrooms})`)
  assert(buildingProgram.totalBathrooms === 4, `calculateBuildingProgram: Bathrooms sum to 4 (actual: ${buildingProgram.totalBathrooms})`)

  // -----------------------------------------------------------------
  // Test 3: Deep Unsaved-Changes Detection (projectChangeDetection.ts)
  // -----------------------------------------------------------------
  console.log('\nTest 3: Deep Unsaved-Changes Detection')

  const baseProject: Project = {
    id: 'proj-unsaved-test',
    name: 'Hilltop Villa',
    clientName: 'Rahul Mehta',
    description: 'Modern two-story villa',
    address: {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      city: 'Pune',
      locality: 'Baner',
      streetAddress: 'Plot 42, Green Valley',
      postalCode: '411045',
      postalLabel: 'PIN Code',
    },
    status: 'In Planning',
    houseType: 'Detached single-family house',
    architecturalStyle: 'Modern minimalist',
    targetBudget: 20000000,
    currency: { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
    targetCompletionDate: '2027-06-30',
    plotDetails: {
      area: 4000,
      unit: 'sq. ft.',
      length: 80,
      width: 50,
      shape: 'Rectangular',
      facing: 'East',
      roadFacingSide: 'East',
      roadAccessType: '30 ft municipal road',
      landType: 'Residential',
      ownershipStatus: 'Owned',
      terrain: 'Flat / Level',
      drainage: 'Well-drained',
      soilInfo: 'Known',
      soilNotes: 'Basalt rock at 5 ft',
      waterAvailability: 'Municipal Connection Available',
      electricityAvailability: '3-Phase Grid Connected',
      frontSetback: '15 ft',
      sideSetbacks: '5 ft each',
      rearSetback: '10 ft',
      attachments: [{ id: 'att-1', name: 'Site_Plan.pdf', size: '1.2 MB', type: 'PDF Document', uploadedAt: '2026-11-20' }],
    },
    floorsConfig: [
      {
        id: 'fl-1',
        floorKey: 'ground',
        name: 'Ground Floor',
        rooms: [
          { id: 'rm-1', type: 'Living room', customName: 'Main Living', quantity: 1, lengthFt: 20, widthFt: 15 },
          { id: 'rm-2', type: 'Bedroom', customName: 'Guest Suite', quantity: 1, lengthFt: 14, widthFt: 12 },
        ],
      },
    ],
    milestones: [
      { id: 'm-1', title: 'Foundation Excavation', phase: 'Site Preparation & Foundation', status: 'Completed', targetDate: '2026-12-15' },
    ],
    team: [
      {
        id: 't-1',
        name: 'Ar. Sunita Sen',
        role: 'Principal Architect',
        company: 'Atelier Sen',
        email: 'sunita@ateliersen.com',
        phone: '+91 98200 11223',
        status: 'Active',
      },
    ],
    budgetCategories: [],
    budgetLineItems: [],
    createdAt: '2026-11-20',
    updatedAt: '2026-11-20',
  }

  // 3a. Identical states should report NO unsaved changes
  assert(!hasUnsavedProjectChanges(baseProject, { ...baseProject }), 'Identical project state reports no unsaved changes')

  // 3b. Nested room quantity change
  const projectWithQtyChange: Project = {
    ...baseProject,
    floorsConfig: [
      {
        ...baseProject.floorsConfig[0],
        rooms: [
          { ...baseProject.floorsConfig[0].rooms[0], quantity: 2 },
          baseProject.floorsConfig[0].rooms[1],
        ],
      },
    ],
  }
  assert(hasUnsavedProjectChanges(baseProject, projectWithQtyChange), 'Detects nested room quantity changes')

  // 3c. Nested room dimension change
  const projectWithDimChange: Project = {
    ...baseProject,
    floorsConfig: [
      {
        ...baseProject.floorsConfig[0],
        rooms: [
          baseProject.floorsConfig[0].rooms[0],
          { ...baseProject.floorsConfig[0].rooms[1], lengthFt: 16 },
        ],
      },
    ],
  }
  assert(hasUnsavedProjectChanges(baseProject, projectWithDimChange), 'Detects nested room dimension changes')

  // 3d. Milestone modification
  const projectWithMilestoneChange: Project = {
    ...baseProject,
    milestones: [
      { ...baseProject.milestones[0], status: 'In Progress' },
    ],
  }
  assert(hasUnsavedProjectChanges(baseProject, projectWithMilestoneChange), 'Detects milestone status change')

  // 3e. Attachment removal
  const projectWithRemovedAttachment: Project = {
    ...baseProject,
    plotDetails: {
      ...baseProject.plotDetails!,
      attachments: [],
    },
  }
  assert(hasUnsavedProjectChanges(baseProject, projectWithRemovedAttachment), 'Detects document attachment removal')

  // 3f. Plot soil notes update
  const projectWithSoilNotesChange: Project = {
    ...baseProject,
    plotDetails: {
      ...baseProject.plotDetails!,
      soilNotes: 'Gravel foundation layer added',
    },
  }
  assert(hasUnsavedProjectChanges(baseProject, projectWithSoilNotesChange), 'Detects plot soil notes modifications')

  // -----------------------------------------------------------------
  // Test 4: Real IndexedDB Document Storage Lifecycle (fake-indexeddb)
  // -----------------------------------------------------------------
  console.log('\nTest 4: Real IndexedDB Document Storage Lifecycle')

  const draftProjectId = 'temp-draft-uuid-999'
  const finalProjectId = 'proj-permanent-888'

  // Helper to create real Blob
  const createMockFile = (name: string, content: string, mimeType: string): File => {
    const blob = new Blob([content], { type: mimeType })
    return Object.assign(blob, {
      name,
      lastModified: Date.now(),
      webkitRelativePath: '',
    }) as unknown as File
  }

  // 4a. Upload document under draft ID
  const testFile1 = createMockFile('structural_drawing.pdf', 'PDF-DATA-STREAM-12345', 'application/pdf')
  const savedAttachment1 = await saveDocument(draftProjectId, testFile1)
  assert(Boolean(savedAttachment1.id), `Document saved with ID: ${savedAttachment1.id}`)
  assert(savedAttachment1.name === 'structural_drawing.pdf', 'Document name preserved')
  assert(savedAttachment1.hasLocalBlob === true, 'Document marked as having local blob')

  // 4b. Upload second document under draft ID
  const testFile2 = createMockFile('soil_report.pdf', 'SOIL-TEST-DATA-67890', 'application/pdf')
  const savedAttachment2 = await saveDocument(draftProjectId, testFile2)
  assert(Boolean(savedAttachment2.id), `Second document saved with ID: ${savedAttachment2.id}`)

  // Verify retrieval
  const retrievedBlob = await getDocumentBlob(savedAttachment1.id)
  assert(retrievedBlob !== null, 'getDocumentBlob retrieved non-null blob')
  assert(retrievedBlob?.type === 'application/pdf', 'Blob mime type preserved')

  // Verify draft document count
  const draftDocIds = await getAllProjectDocumentIds(draftProjectId)
  assert(draftDocIds.length === 2, `Draft project holds 2 documents (actual: ${draftDocIds.length})`)

  // 4c. Reassociate draft documents to permanent project ID
  const reassociatedCount = await reassociateDocuments(draftProjectId, finalProjectId)
  assert(reassociatedCount === 2, `Reassociated exactly 2 documents to ${finalProjectId}`)

  const oldDraftDocIds = await getAllProjectDocumentIds(draftProjectId)
  assert(oldDraftDocIds.length === 0, `Draft project ID now has 0 documents (actual: ${oldDraftDocIds.length})`)

  const finalDocIds = await getAllProjectDocumentIds(finalProjectId)
  assert(finalDocIds.length === 2, `Permanent project ID now holds 2 documents (actual: ${finalDocIds.length})`)

  // 4d. Delete single document
  await deleteStoredDocument(savedAttachment1.id)
  const remainingFinalDocIds = await getAllProjectDocumentIds(finalProjectId)
  assert(remainingFinalDocIds.length === 1, `After deleting 1 file, 1 remains (actual: ${remainingFinalDocIds.length})`)
  assert(remainingFinalDocIds[0] === savedAttachment2.id, 'Correct file remains in storage')

  // 4e. Delete all project documents on project deletion
  const deletedCount = await deleteProjectDocuments(finalProjectId)
  assert(deletedCount === 1, `deleteProjectDocuments purged remaining file (count: ${deletedCount})`)

  const postCleanupIds = await getAllProjectDocumentIds(finalProjectId)
  assert(postCleanupIds.length === 0, 'No orphaned files remain after project cleanup')

  // -----------------------------------------------------------------
  // Test 5: Real Document Upload Validation & Size Formatter
  // -----------------------------------------------------------------
  console.log('\nTest 5: Real Document Upload Validation')

  assert(formatFileSize(500) === '500 B', 'Byte formatting works')
  assert(formatFileSize(2048) === '2.0 KB', 'KB formatting works')
  assert(formatFileSize(15 * 1024 * 1024) === '15.0 MB', 'MB formatting works')

  const validPdf = createMockFile('site_survey.pdf', 'xyz', 'application/pdf')
  assert(validateFile(validPdf).isValid === true, 'PDF files are accepted')

  const validJpg = createMockFile('plot_photo.jpg', 'xyz', 'image/jpeg')
  assert(validateFile(validJpg).isValid === true, 'JPG files are accepted')

  // -----------------------------------------------------------------
  // Test 6: Field Guidance Coverage & Plain English Wording
  // -----------------------------------------------------------------
  console.log('\nTest 6: Plain English Field Guidance Verification')

  const requiredGuidanceKeys = [
    'projectName',
    'clientName',
    'projectAddress',
    'projectVision',
    'plotArea',
    'plotDimensions',
    'plotShape',
    'plotFacing',
    'roadAccess',
    'setbacks',
    'landClassification',
    'ownershipStatus',
    'topography',
    'soilInvestigation',
    'soilNotes',
    'drainage',
    'waterSource',
    'powerGrid',
    'siteDocuments',
    'floorLevel',
    'roomAllocation',
    'roomType',
    'roomCustomName',
    'roomDimensions',
    'roomQuantity',
    'milestoneTitle',
    'milestonePhase',
    'milestoneCustomPhase',
    'milestoneStatus',
    'milestoneTargetDate',
    'milestoneNotes',
    'teamName',
    'teamRole',
    'teamContact',
    'teamStatus',
    'targetBudget',
    'budgetCategory',
    'budgetLineItem',
  ]

  for (const key of requiredGuidanceKeys) {
    const g = PLANNING_GUIDANCE[key]
    assert(Boolean(g), `Guidance exists for "${key}"`)
    assert(Boolean(g.title && g.what), `Guidance for "${key}" contains title and explanation`)
    // Confirm plain English: No dense jargon like "hyperbolic paraboloid" or "fenestration coefficient"
    assert(!g.what.includes('fenestration') && !g.what.includes('hyperbolic'), `Guidance for "${key}" avoids architectural jargon`)
  }

  // -----------------------------------------------------------------
  // Test 7: Verification of Budget Neutrality (No ₹2.5 Crore Fallback)
  // -----------------------------------------------------------------
  console.log('\nTest 7: Verification of Budget Neutrality')

  const projectWithUnsetBudget: any = {
    id: 'proj-no-budget',
    name: 'Simple Home',
    status: 'In Planning',
    currency: { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
    plotDetails: {
      unit: 'sq. ft.',
    },
  }

  const migrated = migrateProjectRecord(projectWithUnsetBudget)
  assert(migrated.targetBudget === undefined, 'Migration does NOT inject 25000000 fallback')
  assert(migrated.plotDetails?.area === undefined, 'Migration does NOT invent 5000 sq ft plot area')
  assert(migrated.plotDetails?.length === undefined, 'Migration does NOT invent 80 ft length')
  assert(migrated.plotDetails?.width === undefined, 'Migration does NOT invent 65 ft width')

  // -----------------------------------------------------------------
  // Test 8: Verify Existing Demo Project Remains Complete & Valid
  // -----------------------------------------------------------------
  console.log('\nTest 8: Demo Project Integrity')
  assert(DEMO_PROJECT.id === 'demo-project-v1', 'Demo project ID is preserved')
  assert(DEMO_PROJECT.isSampleData === true, 'Demo project is identified as sample data')
  assert(Boolean(DEMO_PROJECT.plotDetails?.area), 'Demo project has realistic plot area')
  assert(DEMO_PROJECT.floorsConfig.length >= 2, 'Demo project has multi-floor planning setup')

  console.log('\n=================================================================')
  console.log('ALL QA CORRECTIONS & FUNCTIONAL STABILIZATION TESTS PASSED! ✓')
  console.log('=================================================================')
}

runVerification().catch((err) => {
  console.error('\nVerification failed:', err)
  process.exit(1)
})
