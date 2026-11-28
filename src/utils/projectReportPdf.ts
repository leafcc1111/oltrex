/**
 * OLTREX — Dynamic Client-Side Project Report PDF Generator
 *
 * Builds an A4 portrait PDF dossier dynamically from the latest stored project,
 * financial, supplier procurement, labour payment, milestone, and document metadata.
 */

import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { UserOptions } from 'jspdf-autotable'
import type { CurrencyConfig, Project, TeamMember } from '../types/project'
import { formatAddress } from '../data/addressHelper'
import { calculateBuildingProgram } from './roomCalculations'
import {
  getStoredTransactions,
  getStoredAllocations,
  getStoredSupplierOrders,
  getStoredLabourPayments,
  calculateProjectFinancialSummary,
} from '../services/financeStorage'

const BRAND_ACCENT: [number, number, number] = [198, 93, 54] // #C65D36
const CHARCOAL_DARK: [number, number, number] = [36, 33, 31] // #24211F
const CHARCOAL_MUTED: [number, number, number] = [113, 106, 100] // #716A64
const STONE_BORDER: [number, number, number] = [229, 221, 213] // #E5DDD5
const IVORY_BG: [number, number, number] = [246, 243, 238] // #F6F3EE
const ZEBRA_BG: [number, number, number] = [250, 248, 245]
const WHITE: [number, number, number] = [255, 255, 255]

const PAGE_MARGIN_X = 14
const PAGE_MARGIN_TOP = 26
const PAGE_MARGIN_BOTTOM = 20
const HEADER_RULE_Y = 19
const FOOTER_RULE_Y = 282

type DocWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY?: number }
}

/**
 * Replaces characters unsupported by standard PDF WinAnsi Helvetica encoding
 * (such as the Rupee sign ₹) so no missing-glyph boxes appear.
 */
function sanitizePdfText(value: unknown): string {
  if (value === null || value === undefined) return '—'
  const raw = String(value).trim()
  if (!raw) return '—'
  return raw
    .replace(/₹/g, 'INR ')
    .replace(/×/g, 'x')
    .replace(/•/g, '-')
    .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014]/g, '')
    .replace(/\s+/g, ' ')
    .trim() || '—'
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'number') return !Number.isNaN(value)
  if (typeof value === 'string') return value.trim().length > 0
  return true
}

function formatPdfCurrency(
  amount: number | null | undefined,
  currency?: CurrencyConfig | string
): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '—'
  }
  const code = (typeof currency === 'string' ? currency : currency?.code || 'INR').toUpperCase()
  const locale = code === 'INR' ? 'en-IN' : 'en-US'
  const formattedNum = amount.toLocaleString(locale, { maximumFractionDigits: 0 })
  return `${code} ${formattedNum}`
}

function formatDateLabel(dateValue?: string | null): string {
  if (!dateValue || !dateValue.trim()) return '—'
  const trimmed = dateValue.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed
  }
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    return sanitizePdfText(trimmed)
  }
  return parsed.toISOString().split('T')[0]
}

function formatVisibilityLabel(visibility?: Project['visibility']): string {
  if (visibility === 'published') return 'Published'
  if (visibility === 'archived') return 'Archived'
  return 'Private Draft'
}

function classifyTeamCategory(member: TeamMember): 'Professional' | 'Contractor' | 'Labour' {
  if (member.category === 'labour') return 'Labour'
  if (member.category === 'contractor') return 'Contractor'
  if (member.category === 'professional') return 'Professional'
  if (/contractor/i.test(member.role || '')) return 'Contractor'
  return 'Professional'
}

/**
 * Generates a safe downloadable PDF filename for a project report.
 */
export function buildProjectReportFilename(projectName: string, date: Date = new Date()): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const safeName = (projectName || 'Project')
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '_')
    .slice(0, 60)
    .replace(/^_+|_+$/g, '')
  return `OLTREX_Project_Report_${safeName || 'Project'}_${yyyy}${mm}${dd}.pdf`
}

/**
 * Builds the jsPDF document for the given project using live local/project data.
 */
export function createProjectReportDocument(project: Project, generatedAt: Date = new Date()): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  }) as DocWithAutoTable

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const contentWidth = pageWidth - PAGE_MARGIN_X * 2
  const currency = project.currency || { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' }

  const projectNameSafe = sanitizePdfText(project.name || 'Untitled Project')
  const statusSafe = sanitizePdfText(project.status || 'In Planning')
  const visibilitySafe = formatVisibilityLabel(project.visibility)
  const locationText = formatAddress(project.address || {}) || project.location || ''
  const locationSafe = locationText ? sanitizePdfText(locationText) : '—'

  doc.setProperties({
    title: `OLTREX Project Report - ${projectNameSafe}`,
    subject: 'Architectural Planning & Project Documentation',
    author: 'OLTREX',
    creator: 'OLTREX Client PDF Generator',
  })

  // Load strictly project-scoped records from existing financeStorage getters
  const allTransactions = getStoredTransactions()
  const allAllocations = getStoredAllocations()
  const allSupplierOrders = getStoredSupplierOrders()
  const allLabourPayments = getStoredLabourPayments()

  const projectTransactions = allTransactions.filter((t) => t.projectId === project.id)
  const projectAllocations = allAllocations.filter((a) => a.projectId === project.id)
  const projectSupplierOrders = allSupplierOrders.filter((o) => o.projectId === project.id)
  const projectLabourPayments = allLabourPayments.filter((p) => p.projectId === project.id)

  const financialSummary = calculateProjectFinancialSummary(
    project,
    projectTransactions,
    projectAllocations
  )

  const buildingProgram = calculateBuildingProgram(project.floorsConfig)
  const teamMembers = project.team || []
  const milestones = project.milestones || []
  const budgetItems = project.budgetLineItems || []
  const attachments = project.plotDetails?.attachments || []

  let cursorY = PAGE_MARGIN_TOP

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - PAGE_MARGIN_BOTTOM) {
      doc.addPage()
      cursorY = PAGE_MARGIN_TOP
    }
  }

  const drawSectionHeading = (index: number, title: string) => {
    ensureSpace(18)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...BRAND_ACCENT)
    doc.text(`${index}. ${title.toUpperCase()}`, PAGE_MARGIN_X, cursorY)

    cursorY += 2
    doc.setDrawColor(...STONE_BORDER)
    doc.setLineWidth(0.35)
    doc.line(PAGE_MARGIN_X, cursorY, pageWidth - PAGE_MARGIN_X, cursorY)
    cursorY += 4.5
  }

  const drawEmptyState = (message: string) => {
    ensureSpace(12)
    doc.setFillColor(...IVORY_BG)
    doc.setDrawColor(...STONE_BORDER)
    doc.roundedRect(PAGE_MARGIN_X, cursorY, contentWidth, 9, 1.5, 1.5, 'FD')
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9)
    doc.setTextColor(...CHARCOAL_MUTED)
    doc.text(message, PAGE_MARGIN_X + 3.5, cursorY + 5.8)
    cursorY += 13.5
  }

  const runTable = (options: Omit<UserOptions, 'margin' | 'startY'>) => {
    autoTable(doc, {
      startY: cursorY,
      margin: {
        top: PAGE_MARGIN_TOP,
        right: PAGE_MARGIN_X,
        bottom: PAGE_MARGIN_BOTTOM,
        left: PAGE_MARGIN_X,
      },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: { top: 2.3, right: 2.5, bottom: 2.3, left: 2.5 },
        textColor: CHARCOAL_DARK,
        lineColor: STONE_BORDER,
        lineWidth: 0.2,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: CHARCOAL_DARK,
        textColor: WHITE,
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: ZEBRA_BG,
      },
      ...options,
    })
    cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 7
  }

  // ── Cover Header Card (Top of Page 1) ──────────────────────────────────────
  doc.setFillColor(...IVORY_BG)
  doc.setDrawColor(...STONE_BORDER)
  doc.setLineWidth(0.35)
  doc.roundedRect(PAGE_MARGIN_X, cursorY, contentWidth, 28, 2, 2, 'FD')

  doc.setFillColor(...BRAND_ACCENT)
  doc.rect(PAGE_MARGIN_X, cursorY, 2.2, 28, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(...BRAND_ACCENT)
  doc.text('OLTREX — PROJECT REPORT', PAGE_MARGIN_X + 6, cursorY + 6.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...CHARCOAL_MUTED)
  doc.text('Architectural Planning & Project Documentation', PAGE_MARGIN_X + 6, cursorY + 11)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14.5)
  doc.setTextColor(...CHARCOAL_DARK)
  const titleLines = doc.splitTextToSize(projectNameSafe, contentWidth - 52)
  doc.text(titleLines[0], PAGE_MARGIN_X + 6, cursorY + 18.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...CHARCOAL_MUTED)
  const metaLine = `${statusSafe}  |  ${visibilitySafe}  |  Location: ${locationSafe}`
  const metaWrapped = doc.splitTextToSize(metaLine, contentWidth - 12)
  doc.text(metaWrapped[0], PAGE_MARGIN_X + 6, cursorY + 24)

  cursorY += 35

  // ── 1. Project Summary ─────────────────────────────────────────────────────
  drawSectionHeading(1, 'Project Summary')

  const rawTargetBudget = project.targetBudget ?? project.budget
  const hasTargetBudget = typeof rawTargetBudget === 'number' && !Number.isNaN(rawTargetBudget)
  const hasTransactions = projectTransactions.length > 0
  const hasAllocations = projectAllocations.length > 0

  const completedMilestones = milestones.filter((m) => m.status === 'Completed').length
  const totalFloorsDisplay =
    buildingProgram.totalFloors > 0
      ? `${buildingProgram.totalFloors} Floor${buildingProgram.totalFloors > 1 ? 's' : ''}`
      : project.floors
      ? sanitizePdfText(project.floors)
      : '—'
  const programSummary =
    buildingProgram.totalFloors > 0 || buildingProgram.totalRooms > 0
      ? `${totalFloorsDisplay}, ${buildingProgram.totalRooms} Room${buildingProgram.totalRooms === 1 ? '' : 's'}`
      : totalFloorsDisplay

  const summaryRows = [
    [
      'Client / Homeowner',
      sanitizePdfText(project.clientName),
      'Target Budget',
      hasTargetBudget ? formatPdfCurrency(rawTargetBudget, currency) : '—',
    ],
    [
      'House Typology',
      sanitizePdfText(project.houseType),
      'Paid Expenditure',
      hasTransactions ? formatPdfCurrency(financialSummary.totalActualExpenditure, currency) : '—',
    ],
    [
      'Building Program',
      programSummary,
      'Remaining Budget',
      hasTargetBudget ? formatPdfCurrency(financialSummary.totalRemaining, currency) : '—',
    ],
    [
      'Assigned Team',
      `${teamMembers.length} Member${teamMembers.length === 1 ? '' : 's'}`,
      'Milestones Completed',
      milestones.length > 0 ? `${completedMilestones} of ${milestones.length}` : '—',
    ],
  ]

  runTable({
    theme: 'grid',
    body: summaryRows,
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 38 },
      1: { cellWidth: 53 },
      2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 40 },
      3: { cellWidth: 51 },
    },
  })

  // ── 2. Project Overview ────────────────────────────────────────────────────
  drawSectionHeading(2, 'Project Overview')

  const overviewRows: Array<[string, string]> = [
    ['Project Name', projectNameSafe],
    ['Project Status', statusSafe],
    ['Visibility', visibilitySafe],
    ['Client / Homeowner Name', sanitizePdfText(project.clientName)],
    ['Project Description', sanitizePdfText(project.description)],
    ['Project Location', locationSafe],
    ['Created Date', formatDateLabel(project.createdAt)],
    ['Last Updated Date', formatDateLabel(project.updatedAt)],
    ['Target Completion Date', formatDateLabel(project.targetCompletionDate)],
  ]

  runTable({
    theme: 'grid',
    head: [['Field', 'Details']],
    body: overviewRows,
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 52, fillColor: IVORY_BG },
      1: { cellWidth: contentWidth - 52 },
    },
  })

  // ── 3. Location & Plot Details ─────────────────────────────────────────────
  drawSectionHeading(3, 'Location & Plot Details')

  const addr = project.address || ({} as Project['address'])
  const plot = project.plotDetails || ({} as Project['plotDetails'])
  const plotRows: Array<[string, string]> = []

  const pushIfPresent = (label: string, val: unknown) => {
    if (hasValue(val)) {
      plotRows.push([label, sanitizePdfText(val)])
    }
  }

  pushIfPresent('Country', addr.countryName)
  pushIfPresent('State / Region', addr.stateName)
  pushIfPresent('City / Town', addr.city)
  pushIfPresent('Locality', addr.locality)
  pushIfPresent('Street Address', addr.streetAddress)
  pushIfPresent(addr.postalLabel || 'Postal / PIN Code', addr.postalCode)

  const resolvedArea =
    typeof plot.area === 'number' && plot.area > 0
      ? plot.area
      : typeof plot.areaSqFt === 'number' && plot.areaSqFt > 0
      ? plot.areaSqFt
      : typeof project.plotAreaSqFt === 'number' && project.plotAreaSqFt > 0
      ? project.plotAreaSqFt
      : undefined
  if (resolvedArea !== undefined) {
    const unitLabel = plot.unit || 'sq. ft.'
    plotRows.push(['Plot Area', `${resolvedArea.toLocaleString()} ${unitLabel}`])
  }

  if (typeof plot.length === 'number' && plot.length > 0 && typeof plot.width === 'number' && plot.width > 0) {
    const linearUnit = plot.unit === 'sq. m.' ? 'm' : 'ft'
    plotRows.push(['Plot Dimensions', `${plot.length} ${linearUnit} x ${plot.width} ${linearUnit}`])
  } else if (hasValue(plot.dimensions)) {
    pushIfPresent('Plot Dimensions', plot.dimensions)
  }

  pushIfPresent('Plot Shape', plot.shape)
  pushIfPresent('Facing Direction', plot.facing)
  pushIfPresent('Road-Facing Side', plot.roadFacingSide)
  pushIfPresent('Road Access', plot.roadAccessType)
  pushIfPresent('Land Type', plot.landType)
  pushIfPresent('Ownership Status', plot.ownershipStatus)
  pushIfPresent('Terrain', plot.terrain)
  pushIfPresent('Soil Profile', plot.soilInfo)
  pushIfPresent('Soil Notes', plot.soilNotes)
  pushIfPresent('Drainage', plot.drainage)
  pushIfPresent('Water Availability', plot.waterAvailability)
  pushIfPresent('Electricity Availability', plot.electricityAvailability)

  if (plotRows.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    runTable({
      theme: 'grid',
      head: [['Attribute', 'Recorded Specification']],
      body: plotRows,
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 56, fillColor: IVORY_BG },
        1: { cellWidth: contentWidth - 56 },
      },
    })
  }

  // ── 4. Home Planning & Floor Specifications ────────────────────────────────
  drawSectionHeading(4, 'Home Planning & Floor Specifications')

  runTable({
    theme: 'grid',
    body: [
      [
        'House Typology',
        sanitizePdfText(project.houseType),
        'Architectural Style',
        sanitizePdfText(project.architecturalStyle),
      ],
      [
        'Total Floors',
        String(buildingProgram.totalFloors),
        'Total Rooms',
        String(buildingProgram.totalRooms),
      ],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 36 },
      1: { cellWidth: 55 },
      2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 38 },
      3: { cellWidth: 53 },
    },
  })

  const floorRoomRows: Array<[string, string, string, string, string]> = []
  for (const floor of project.floorsConfig || []) {
    const rooms = floor.rooms || []
    if (rooms.length === 0) {
      floorRoomRows.push([sanitizePdfText(floor.name), 'No rooms configured', '—', '—', '—'])
      continue
    }
    for (const room of rooms) {
      const displayName = sanitizePdfText(room.customName || room.type)
      const roomLabel =
        room.customName && room.type && room.customName !== room.type
          ? `${displayName} (${sanitizePdfText(room.type)})`
          : displayName
      const dims =
        typeof room.lengthFt === 'number' &&
        room.lengthFt > 0 &&
        typeof room.widthFt === 'number' &&
        room.widthFt > 0
          ? `${room.lengthFt} ft x ${room.widthFt} ft`
          : '—'
      const qty = String(Math.max(1, Number(room.quantity) || 1))
      floorRoomRows.push([
        sanitizePdfText(floor.name),
        roomLabel,
        qty,
        dims,
        sanitizePdfText(room.notes),
      ])
    }
  }

  if (floorRoomRows.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    runTable({
      head: [['Floor', 'Room / Space', 'Qty', 'Dimensions', 'Notes']],
      body: floorRoomRows,
      columnStyles: {
        0: { cellWidth: 34, fontStyle: 'bold' },
        1: { cellWidth: 54 },
        2: { cellWidth: 14, halign: 'right' },
        3: { cellWidth: 32 },
        4: { cellWidth: 48 },
      },
    })
  }

  // ── 5. Project Team & Workforce ────────────────────────────────────────────
  drawSectionHeading(5, 'Project Team & Workforce')

  if (teamMembers.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    const activeCount = teamMembers.filter((m) => m.status === 'Active').length
    const consultingCount = teamMembers.filter((m) => m.status === 'Consulting').length
    const classified = teamMembers.map((m) => ({ member: m, cat: classifyTeamCategory(m) }))
    const professionalCount = classified.filter((c) => c.cat === 'Professional').length
    const contractorCount = classified.filter((c) => c.cat === 'Contractor').length
    const labourCount = classified.filter((c) => c.cat === 'Labour').length

    runTable({
      theme: 'grid',
      body: [
        [
          'Total Members',
          String(teamMembers.length),
          'Active Members',
          String(activeCount),
          'Consulting',
          String(consultingCount),
        ],
        [
          'Professionals',
          String(professionalCount),
          'Contractors',
          String(contractorCount),
          'Labour Members',
          String(labourCount),
        ],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 32 },
        1: { cellWidth: 28, halign: 'right' },
        2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 34 },
        3: { cellWidth: 28, halign: 'right' },
        4: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 34 },
        5: { cellWidth: 26, halign: 'right' },
      },
    })

    runTable({
      head: [['Member Name', 'Category', 'Role / Trade', 'Company', 'Status']],
      body: classified.map(({ member, cat }) => {
        const roleTrade =
          member.trade && member.role && member.trade !== member.role
            ? `${member.role} (${member.trade})`
            : member.role || member.trade
        return [
          sanitizePdfText(member.name),
          cat,
          sanitizePdfText(roleTrade),
          sanitizePdfText(member.company),
          sanitizePdfText(member.status),
        ]
      }),
      columnStyles: {
        0: { cellWidth: 42 },
        1: { cellWidth: 26 },
        2: { cellWidth: 50 },
        3: { cellWidth: 42 },
        4: { cellWidth: 22 },
      },
    })
  }

  // ── 6. Budget Summary & Budget Breakdown ───────────────────────────────────
  drawSectionHeading(6, 'Budget Summary & Budget Breakdown')

  runTable({
    theme: 'grid',
    body: [
      [
        'Target Budget',
        hasTargetBudget ? formatPdfCurrency(rawTargetBudget, currency) : '—',
        'Total Allocated Budget',
        hasAllocations ? formatPdfCurrency(financialSummary.totalAllocated, currency) : '—',
      ],
      [
        'Paid Expenditure',
        hasTransactions ? formatPdfCurrency(financialSummary.totalActualExpenditure, currency) : '—',
        'Pending Payments',
        hasTransactions ? formatPdfCurrency(financialSummary.totalPendingPayments, currency) : '—',
      ],
      [
        'Remaining Budget',
        hasTargetBudget ? formatPdfCurrency(financialSummary.totalRemaining, currency) : '—',
        'Budget Categories',
        String((project.budgetCategories || []).length),
      ],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 42 },
      1: { cellWidth: 49 },
      2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 44 },
      3: { cellWidth: 47 },
    },
  })

  if (budgetItems.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    runTable({
      head: [['Budget Item', 'Category', 'Planned Allocation', 'Estimated Cost', 'Actual Expense', 'Status']],
      body: budgetItems.map((item) => [
        sanitizePdfText(item.name),
        sanitizePdfText(item.categoryName),
        formatPdfCurrency(item.plannedAllocation, currency),
        formatPdfCurrency(item.estimatedCost, currency),
        formatPdfCurrency(item.actualExpense, currency),
        sanitizePdfText(item.status),
      ]),
      columnStyles: {
        0: { cellWidth: 44 },
        1: { cellWidth: 36 },
        2: { cellWidth: 28, halign: 'right' },
        3: { cellWidth: 27, halign: 'right' },
        4: { cellWidth: 27, halign: 'right' },
        5: { cellWidth: 20 },
      },
    })
  }

  // ── 7. Material & Supplier Procurement ─────────────────────────────────────
  drawSectionHeading(7, 'Material & Supplier Procurement')

  if (projectSupplierOrders.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    const distinctMaterials = new Set(
      projectSupplierOrders.map((o) => o.materialType.trim()).filter(Boolean)
    ).size
    const totalOrderValue = projectSupplierOrders.reduce(
      (sum, o) => sum + (typeof o.totalCost === 'number' ? o.totalCost : 0),
      0
    )
    const deliveredOrders = projectSupplierOrders.filter((o) => o.deliveryStatus === 'Delivered').length
    const dispatchedOrders = projectSupplierOrders.filter((o) => o.deliveryStatus === 'Dispatched').length
    const pendingDeliveries = projectSupplierOrders.filter((o) => o.deliveryStatus === 'Pending').length

    runTable({
      theme: 'grid',
      body: [
        [
          'Total Supplier Orders',
          String(projectSupplierOrders.length),
          'Distinct Material Types',
          String(distinctMaterials),
          'Total Procurement Value',
          formatPdfCurrency(totalOrderValue, currency),
        ],
        [
          'Delivered Orders',
          String(deliveredOrders),
          'Dispatched Orders',
          String(dispatchedOrders),
          'Pending Deliveries',
          String(pendingDeliveries),
        ],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 34 },
        1: { cellWidth: 20, halign: 'right' },
        2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 36 },
        3: { cellWidth: 22, halign: 'right' },
        4: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 38 },
        5: { cellWidth: 32, halign: 'right' },
      },
    })

    runTable({
      head: [
        [
          'Supplier',
          'Material',
          'Quantity',
          'Unit',
          'Unit Rate',
          'Total Value',
          'Order Date',
          'Delivery Status',
          'Payment Status',
        ],
      ],
      body: projectSupplierOrders.map((ord) => [
        sanitizePdfText(ord.supplierName),
        sanitizePdfText(ord.materialType),
        typeof ord.quantity === 'number' ? ord.quantity.toLocaleString() : '—',
        sanitizePdfText(ord.unit),
        formatPdfCurrency(ord.unitRate, currency),
        formatPdfCurrency(ord.totalCost, currency),
        formatDateLabel(ord.orderDate),
        sanitizePdfText(ord.deliveryStatus),
        sanitizePdfText(ord.paymentStatus),
      ]),
      styles: {
        fontSize: 7.5,
        cellPadding: { top: 2, right: 1.8, bottom: 2, left: 1.8 },
      },
      columnStyles: {
        0: { cellWidth: 26 },
        1: { cellWidth: 24 },
        2: { cellWidth: 17, halign: 'right' },
        3: { cellWidth: 14 },
        4: { cellWidth: 21, halign: 'right' },
        5: { cellWidth: 23, halign: 'right' },
        6: { cellWidth: 19 },
        7: { cellWidth: 19 },
        8: { cellWidth: 19 },
      },
    })
  }

  // ── 8. Financial Transactions ──────────────────────────────────────────────
  drawSectionHeading(8, 'Financial Transactions')

  if (projectTransactions.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    runTable({
      head: [['Date', 'Category', 'Description', 'Recipient', 'Amount', 'Status', 'Invoice Ref']],
      body: projectTransactions.map((tx) => [
        formatDateLabel(tx.paymentDate),
        sanitizePdfText(tx.category),
        sanitizePdfText(tx.description),
        sanitizePdfText(tx.recipientName),
        formatPdfCurrency(tx.amount, tx.currency || currency),
        sanitizePdfText(tx.paymentStatus),
        sanitizePdfText(tx.invoiceRef),
      ]),
      styles: {
        fontSize: 7.8,
        cellPadding: { top: 2, right: 2, bottom: 2, left: 2 },
      },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 25 },
        2: { cellWidth: 43 },
        3: { cellWidth: 29 },
        4: { cellWidth: 25, halign: 'right' },
        5: { cellWidth: 16 },
        6: { cellWidth: 24 },
      },
    })
  }

  // ── 9. Labour Payment Records ──────────────────────────────────────────────
  drawSectionHeading(9, 'Labour Payment Records')

  if (projectLabourPayments.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    const totalLabourDisbursed = projectLabourPayments.reduce(
      (sum, lp) => sum + (typeof lp.amount === 'number' ? lp.amount : 0),
      0
    )
    const paidCount = projectLabourPayments.filter((lp) => lp.paymentStatus === 'Paid').length
    const hasDaysWorked = projectLabourPayments.some((lp) => typeof lp.daysWorked === 'number')
    const totalDays = projectLabourPayments.reduce(
      (sum, lp) => sum + (typeof lp.daysWorked === 'number' ? lp.daysWorked : 0),
      0
    )

    runTable({
      theme: 'grid',
      body: [
        [
          'Payment Entries',
          String(projectLabourPayments.length),
          'Paid Entries',
          String(paidCount),
          'Total Recorded Amount',
          formatPdfCurrency(totalLabourDisbursed, currency),
          'Total Days Logged',
          hasDaysWorked ? String(totalDays) : '—',
        ],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 26 },
        1: { cellWidth: 14, halign: 'right' },
        2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 22 },
        3: { cellWidth: 14, halign: 'right' },
        4: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 34 },
        5: { cellWidth: 30, halign: 'right' },
        6: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 28 },
        7: { cellWidth: 14, halign: 'right' },
      },
    })

    runTable({
      head: [['Worker Name', 'Payment Date', 'Amount', 'Days Worked', 'Status', 'Method', 'Notes']],
      body: projectLabourPayments.map((lp) => [
        sanitizePdfText(lp.teamMemberName),
        formatDateLabel(lp.paymentDate),
        formatPdfCurrency(lp.amount, currency),
        typeof lp.daysWorked === 'number' ? String(lp.daysWorked) : '—',
        sanitizePdfText(lp.paymentStatus),
        sanitizePdfText(lp.paymentMethod),
        sanitizePdfText(lp.referenceNotes),
      ]),
      styles: {
        fontSize: 7.8,
        cellPadding: { top: 2, right: 2, bottom: 2, left: 2 },
      },
      columnStyles: {
        0: { cellWidth: 36 },
        1: { cellWidth: 21 },
        2: { cellWidth: 24, halign: 'right' },
        3: { cellWidth: 17, halign: 'right' },
        4: { cellWidth: 17 },
        5: { cellWidth: 27 },
        6: { cellWidth: 40 },
      },
    })
  }

  // ── 10. Project Milestones ─────────────────────────────────────────────────
  drawSectionHeading(10, 'Project Milestones')

  if (milestones.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    runTable({
      head: [['Milestone', 'Construction Phase', 'Status', 'Target Date', 'Actual Completion Date', 'Progress']],
      body: milestones.map((m) => [
        sanitizePdfText(m.title),
        sanitizePdfText(m.phase),
        sanitizePdfText(m.status),
        formatDateLabel(m.targetDate),
        formatDateLabel(m.actualCompletionDate),
        typeof m.progressPercent === 'number' ? `${m.progressPercent}%` : '—',
      ]),
      columnStyles: {
        0: { cellWidth: 54 },
        1: { cellWidth: 32 },
        2: { cellWidth: 24 },
        3: { cellWidth: 24 },
        4: { cellWidth: 30 },
        5: { cellWidth: 18, halign: 'right' },
      },
    })
  }

  // ── 11. Uploaded Document Register ─────────────────────────────────────────
  drawSectionHeading(11, 'Uploaded Document Register')

  if (attachments.length === 0) {
    drawEmptyState('No records available for this project.')
  } else {
    runTable({
      head: [['Document Name', 'File Type', 'File Size', 'Upload Date']],
      body: attachments.map((att) => [
        sanitizePdfText(att.name),
        sanitizePdfText(att.type),
        sanitizePdfText(att.size),
        formatDateLabel(att.uploadedAt),
      ]),
      columnStyles: {
        0: { cellWidth: 82 },
        1: { cellWidth: 40 },
        2: { cellWidth: 28, halign: 'right' },
        3: { cellWidth: 32 },
      },
    })
  }

  // ── Consistent Page Header & Footer across ALL Pages ───────────────────────
  const totalPages = doc.getNumberOfPages()
  const generatedLabel = sanitizePdfText(generatedAt.toLocaleString())

  for (let pageIndex = 1; pageIndex <= totalPages; pageIndex++) {
    doc.setPage(pageIndex)

    // Header
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...BRAND_ACCENT)
    doc.text('OLTREX', PAGE_MARGIN_X, 13.5)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...CHARCOAL_MUTED)
    doc.text('  |  OLTREX — PROJECT REPORT', PAGE_MARGIN_X + 13.5, 13.5)

    const rightHeader = doc.splitTextToSize(projectNameSafe, 78)[0]
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...CHARCOAL_DARK)
    doc.text(rightHeader, pageWidth - PAGE_MARGIN_X, 13.5, { align: 'right' })

    doc.setDrawColor(...STONE_BORDER)
    doc.setLineWidth(0.3)
    doc.line(PAGE_MARGIN_X, HEADER_RULE_Y, pageWidth - PAGE_MARGIN_X, HEADER_RULE_Y)

    // Footer
    doc.setDrawColor(...STONE_BORDER)
    doc.setLineWidth(0.3)
    doc.line(PAGE_MARGIN_X, FOOTER_RULE_Y, pageWidth - PAGE_MARGIN_X, FOOTER_RULE_Y)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.8)
    doc.setTextColor(...CHARCOAL_MUTED)
    doc.text('Generated by OLTREX', PAGE_MARGIN_X, 287.5)
    doc.text(generatedLabel, pageWidth / 2, 287.5, { align: 'center' })
    doc.text(`Page ${pageIndex} of ${totalPages}`, pageWidth - PAGE_MARGIN_X, 287.5, {
      align: 'right',
    })
  }

  return doc
}

/**
 * Generates and downloads a fresh project report PDF for the given project.
 */
export async function downloadProjectReportPdf(project: Project): Promise<void> {
  if (!project || !project.id) {
    throw new Error('Cannot generate report: invalid project record.')
  }

  const now = new Date()
  const doc = createProjectReportDocument(project, now)
  const filename = buildProjectReportFilename(project.name, now)
  doc.save(filename)
}
