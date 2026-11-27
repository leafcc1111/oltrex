/**
 * OLTREX — Contractor-Facing Sanitized Marketplace Project Brief PDF Generator
 *
 * Builds a clean A4 portrait PDF strictly from the sanitized public marketplace
 * project object. Never accesses private homeowner finance, transactions, street
 * addresses, private room notes, personal contact info, or private documents.
 */

import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { UserOptions } from 'jspdf-autotable'
import type { CurrencyConfig, Project } from '../types/project'
import { calculateBuildingProgram } from './roomCalculations'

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

function sanitizePdfText(value: unknown): string {
  if (value === null || value === undefined) return '—'
  const raw = String(value).trim()
  if (!raw) return '—'
  return (
    raw
      .replace(/₹/g, 'INR ')
      .replace(/×/g, 'x')
      .replace(/•/g, '-')
      .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014]/g, '')
      .replace(/\s+/g, ' ')
      .trim() || '—'
  )
}

function formatPdfCurrency(
  amount: number | null | undefined,
  currency?: CurrencyConfig | string
): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—'
  const code = (typeof currency === 'string' ? currency : currency?.code || 'INR').toUpperCase()
  const locale = code === 'INR' ? 'en-IN' : 'en-US'
  return `${code} ${amount.toLocaleString(locale, { maximumFractionDigits: 0 })}`
}

function formatGeneralLocation(project: Project): string {
  const addr = project.address || ({} as Project['address'])
  const parts = [addr.locality, addr.city, addr.stateName, addr.countryName]
    .map((v) => (v ? v.trim() : ''))
    .filter(Boolean)
  if (parts.length > 0) return sanitizePdfText(parts.join(', '))
  return '—'
}

export function buildMarketplaceProjectPdfFilename(
  projectName: string,
  date: Date = new Date()
): string {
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
  return `OLTREX_Project_Brief_${safeName || 'Project'}_${yyyy}${mm}${dd}.pdf`
}

export function createMarketplaceProjectDocument(
  project: Project,
  generatedAt: Date = new Date()
): jsPDF {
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

  const projectNameSafe = sanitizePdfText(project.name || 'Project Brief')
  const statusSafe = sanitizePdfText(project.status || 'In Planning')
  const generalLocationSafe = formatGeneralLocation(project)
  const buildingProgram = calculateBuildingProgram(project.floorsConfig)
  const hasTargetBudget =
    typeof project.targetBudget === 'number' && !Number.isNaN(project.targetBudget) && project.targetBudget > 0

  doc.setProperties({
    title: `OLTREX Project Brief - ${projectNameSafe}`,
    subject: 'Contractor Marketplace Architectural Brief',
    author: 'OLTREX',
    creator: 'OLTREX Marketplace PDF Generator',
  })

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

  // Cover banner
  doc.setFillColor(...IVORY_BG)
  doc.setDrawColor(...STONE_BORDER)
  doc.setLineWidth(0.35)
  doc.roundedRect(PAGE_MARGIN_X, cursorY, contentWidth, 27, 2, 2, 'FD')
  doc.setFillColor(...BRAND_ACCENT)
  doc.rect(PAGE_MARGIN_X, cursorY, 2.2, 27, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(...BRAND_ACCENT)
  doc.text('OLTREX — MARKETPLACE PROJECT BRIEF', PAGE_MARGIN_X + 6, cursorY + 6.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...CHARCOAL_MUTED)
  doc.text('Public Architectural Specification for Contractor Quotation', PAGE_MARGIN_X + 6, cursorY + 11)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14.5)
  doc.setTextColor(...CHARCOAL_DARK)
  const titleLines = doc.splitTextToSize(projectNameSafe, contentWidth - 20)
  doc.text(titleLines[0], PAGE_MARGIN_X + 6, cursorY + 18.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...CHARCOAL_MUTED)
  const metaWrapped = doc.splitTextToSize(
    `Status: ${statusSafe}  |  Location: ${generalLocationSafe}`,
    contentWidth - 12
  )
  doc.text(metaWrapped[0], PAGE_MARGIN_X + 6, cursorY + 23.5)

  cursorY += 34

  // 1. Brief Summary
  drawSectionHeading(1, 'Project Summary')
  runTable({
    theme: 'grid',
    body: [
      [
        'Project Name',
        projectNameSafe,
        'Project Status',
        statusSafe,
      ],
      [
        'General Location',
        generalLocationSafe,
        'Homeowner Target Budget',
        hasTargetBudget ? formatPdfCurrency(project.targetBudget, currency) : '—',
      ],
      [
        'House Typology',
        sanitizePdfText(project.houseType),
        'Architectural Style',
        sanitizePdfText(project.architecturalStyle),
      ],
      [
        'Building Program',
        `${buildingProgram.totalFloors} Floor${buildingProgram.totalFloors === 1 ? '' : 's'}, ${buildingProgram.totalRooms} Room${buildingProgram.totalRooms === 1 ? '' : 's'}`,
        'Target Completion',
        sanitizePdfText(project.targetCompletionDate),
      ],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 36 },
      1: { cellWidth: 55 },
      2: { fontStyle: 'bold', fillColor: IVORY_BG, cellWidth: 44 },
      3: { cellWidth: 47 },
    },
  })

  if (project.description?.trim()) {
    drawSectionHeading(2, 'Architectural Scope Overview')
    runTable({
      theme: 'grid',
      body: [[sanitizePdfText(project.description)]],
      columnStyles: { 0: { cellWidth: contentWidth } },
    })
  }

  // 3. Sanitized Plot & Site Details (no street address, postal code, deeds, or setbacks)
  const secPlotNum = project.description?.trim() ? 3 : 2
  drawSectionHeading(secPlotNum, 'Plot & Site Specifications')

  const plot = project.plotDetails || ({} as Project['plotDetails'])
  const plotRows: Array<[string, string]> = []
  const resolvedArea =
    typeof plot.area === 'number' && plot.area > 0
      ? plot.area
      : typeof plot.areaSqFt === 'number' && plot.areaSqFt > 0
      ? plot.areaSqFt
      : undefined
  if (resolvedArea !== undefined) {
    plotRows.push(['Plot Area', `${resolvedArea.toLocaleString()} ${plot.unit || 'sq. ft.'}`])
  }
  if (typeof plot.length === 'number' && plot.length > 0 && typeof plot.width === 'number' && plot.width > 0) {
    const linearUnit = plot.unit === 'sq. m.' ? 'm' : 'ft'
    plotRows.push(['Plot Dimensions', `${plot.length} ${linearUnit} x ${plot.width} ${linearUnit}`])
  } else if (plot.dimensions?.trim()) {
    plotRows.push(['Plot Dimensions', sanitizePdfText(plot.dimensions)])
  }
  if (plot.shape) plotRows.push(['Plot Shape', sanitizePdfText(plot.shape)])
  if (plot.facing) plotRows.push(['Facing Direction', sanitizePdfText(plot.facing)])
  if (plot.terrain) plotRows.push(['Terrain Profile', sanitizePdfText(plot.terrain)])
  if (plot.roadAccessType) plotRows.push(['Road Access', sanitizePdfText(plot.roadAccessType)])

  if (plotRows.length === 0) {
    drawEmptyState('No additional plot specifications provided for this brief.')
  } else {
    runTable({
      theme: 'grid',
      head: [['Site Parameter', 'Specification']],
      body: plotRows,
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 56, fillColor: IVORY_BG },
        1: { cellWidth: contentWidth - 56 },
      },
    })
  }

  // 4. Floor-Wise Planning & Room Program (no private room notes)
  drawSectionHeading(secPlotNum + 1, 'Floor-Wise Room Program')

  const floorRows: Array<[string, string, string, string]> = []
  for (const floor of project.floorsConfig || []) {
    const rooms = floor.rooms || []
    if (rooms.length === 0) {
      floorRows.push([sanitizePdfText(floor.name), 'No rooms listed', '—', '—'])
      continue
    }
    for (const room of rooms) {
      const title = sanitizePdfText(room.customName || room.type)
      const roomLabel =
        room.customName && room.type && room.customName !== room.type
          ? `${title} (${sanitizePdfText(room.type)})`
          : title
      const dims =
        typeof room.lengthFt === 'number' &&
        room.lengthFt > 0 &&
        typeof room.widthFt === 'number' &&
        room.widthFt > 0
          ? `${room.lengthFt} ft x ${room.widthFt} ft`
          : '—'
      floorRows.push([
        sanitizePdfText(floor.name),
        roomLabel,
        String(Math.max(1, Number(room.quantity) || 1)),
        dims,
      ])
    }
  }

  if (floorRows.length === 0) {
    drawEmptyState('No floor levels or room specifications configured for this brief.')
  } else {
    runTable({
      head: [['Floor Level', 'Room / Space Specification', 'Quantity', 'Dimensions']],
      body: floorRows,
      columnStyles: {
        0: { cellWidth: 42, fontStyle: 'bold' },
        1: { cellWidth: 78 },
        2: { cellWidth: 22, halign: 'right' },
        3: { cellWidth: 40 },
      },
    })
  }

  // Consistent Header & Footer across all pages
  const totalPages = doc.getNumberOfPages()
  const generatedLabel = sanitizePdfText(generatedAt.toLocaleString())

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...BRAND_ACCENT)
    doc.text('OLTREX', PAGE_MARGIN_X, 13.5)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...CHARCOAL_MUTED)
    doc.text('  |  PROJECT BRIEF', PAGE_MARGIN_X + 13.5, 13.5)

    const rightTitle = doc.splitTextToSize(projectNameSafe, 82)[0]
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...CHARCOAL_DARK)
    doc.text(rightTitle, pageWidth - PAGE_MARGIN_X, 13.5, { align: 'right' })

    doc.setDrawColor(...STONE_BORDER)
    doc.setLineWidth(0.3)
    doc.line(PAGE_MARGIN_X, HEADER_RULE_Y, pageWidth - PAGE_MARGIN_X, HEADER_RULE_Y)

    doc.setDrawColor(...STONE_BORDER)
    doc.setLineWidth(0.3)
    doc.line(PAGE_MARGIN_X, FOOTER_RULE_Y, pageWidth - PAGE_MARGIN_X, FOOTER_RULE_Y)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.8)
    doc.setTextColor(...CHARCOAL_MUTED)
    doc.text('Generated by OLTREX', PAGE_MARGIN_X, 287.5)
    doc.text(generatedLabel, pageWidth / 2, 287.5, { align: 'center' })
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - PAGE_MARGIN_X, 287.5, {
      align: 'right',
    })
  }

  return doc
}

export async function downloadMarketplaceProjectPdf(project: Project): Promise<void> {
  if (!project || !project.id) {
    throw new Error('Cannot generate project brief: invalid project record.')
  }
  const now = new Date()
  const doc = createMarketplaceProjectDocument(project, now)
  const filename = buildMarketplaceProjectPdfFilename(project.name, now)
  doc.save(filename)
}
