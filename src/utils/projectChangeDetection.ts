import type { Project, FloorConfig, RoomItem, Milestone, TeamMember, SiteAttachment } from '../types/project'

export interface NormalizedProjectState {
  name: string
  clientName: string
  description: string
  address: {
    countryCode: string
    countryName: string
    stateCode: string
    stateName: string
    city: string
    locality: string
    streetAddress: string
    postalCode: string
    postalLabel: string
  }
  status: string
  houseType: string
  architecturalStyle: string
  targetBudget?: number
  currencyCode: string
  targetCompletionDate?: string
  plotDetails: {
    area?: number
    unit: string
    length?: number
    width?: number
    shape: string
    facing: string
    roadFacingSide: string
    roadAccessType: string
    landType: string
    ownershipStatus: string
    terrain: string
    soilInfo: string
    soilNotes: string
    drainage: string
    waterAvailability: string
    electricityAvailability: string
    frontSetback?: string
    rearSetback?: string
    sideSetbacks?: string
    attachments: Array<{ id: string; name: string }>
  }
  floors: Array<{
    id: string
    name: string
    floorKey: string
    rooms: Array<{
      id: string
      type: string
      customName: string
      quantity: number
      lengthFt?: number
      widthFt?: number
    }>
  }>
  milestones: Array<{
    id: string
    title: string
    phase: string
    status: string
    targetDate: string
    notes?: string
  }>
  team: Array<{
    id: string
    name: string
    role: string
    company?: string
    email?: string
    phone?: string
    status: string
  }>
}

/**
 * Normalizes any project or wizard state into a canonical, comparable object.
 * Strips transient whitespace and standardizes undefined/null fields.
 */
export function normalizeProjectState(source: any): NormalizedProjectState {
  if (!source) {
    return createEmptyNormalizedState()
  }

  const s = source
  const addr = s.address || {}
  const plot = s.plotDetails || {}

  const normNum = (val: any): number | undefined => {
    if (val === '' || val === null || val === undefined) return undefined
    const n = Number(val)
    return isNaN(n) ? undefined : n
  }

  const normStr = (val: any): string => (val ? String(val).trim() : '')

  const normAttachments = (atts: any[]): Array<{ id: string; name: string }> => {
    if (!Array.isArray(atts)) return []
    return atts.map((a: SiteAttachment) => ({
      id: normStr(a.id),
      name: normStr(a.name),
    }))
  }

  const normFloors = (floors: any[]): NormalizedProjectState['floors'] => {
    if (!Array.isArray(floors)) return []
    return floors.map((f: FloorConfig) => ({
      id: normStr(f.id),
      name: normStr(f.name),
      floorKey: normStr(f.floorKey),
      rooms: Array.isArray(f.rooms)
        ? f.rooms.map((r: RoomItem) => ({
            id: normStr(r.id),
            type: normStr(r.type),
            customName: normStr(r.customName),
            quantity: Math.max(1, Number(r.quantity) || 1),
            lengthFt: normNum(r.lengthFt),
            widthFt: normNum(r.widthFt),
          }))
        : [],
    }))
  }

  const normMilestones = (milestones: any[]): NormalizedProjectState['milestones'] => {
    if (!Array.isArray(milestones)) return []
    return milestones.map((m: Milestone) => ({
      id: normStr(m.id),
      title: normStr(m.title),
      phase: normStr(m.phase),
      status: normStr(m.status),
      targetDate: normStr(m.targetDate),
      notes: normStr(m.notes) || undefined,
    }))
  }

  const normTeam = (team: any[]): NormalizedProjectState['team'] => {
    if (!Array.isArray(team)) return []
    return team.map((t: TeamMember) => ({
      id: normStr(t.id),
      name: normStr(t.name),
      role: normStr(t.role),
      company: normStr(t.company) || undefined,
      email: normStr(t.email) || undefined,
      phone: normStr(t.phone) || undefined,
      status: normStr(t.status),
    }))
  }

  return {
    name: normStr(s.name),
    clientName: normStr(s.clientName),
    description: normStr(s.description),
    address: {
      countryCode: normStr(addr.countryCode),
      countryName: normStr(addr.countryName),
      stateCode: normStr(addr.stateCode),
      stateName: normStr(addr.stateName),
      city: normStr(addr.city),
      locality: normStr(addr.locality),
      streetAddress: normStr(addr.streetAddress),
      postalCode: normStr(addr.postalCode),
      postalLabel: normStr(addr.postalLabel || 'Postal Code'),
    },
    status: normStr(s.status) || 'In Planning',
    houseType: normStr(s.houseType),
    architecturalStyle: normStr(s.architecturalStyle),
    targetBudget: normNum(s.targetBudget ?? s.budget),
    currencyCode: normStr(s.currency?.code || s.currencyCode || 'INR'),
    targetCompletionDate: normStr(s.targetCompletionDate) || undefined,
    plotDetails: {
      area: normNum(plot.area ?? plot.areaSqFt),
      unit: normStr(plot.unit) || 'sq. ft.',
      length: normNum(plot.length),
      width: normNum(plot.width),
      shape: normStr(plot.shape),
      facing: normStr(plot.facing),
      roadFacingSide: normStr(plot.roadFacingSide),
      roadAccessType: normStr(plot.roadAccessType),
      landType: normStr(plot.landType),
      ownershipStatus: normStr(plot.ownershipStatus),
      terrain: normStr(plot.terrain),
      soilInfo: normStr(plot.soilInfo),
      soilNotes: normStr(plot.soilNotes),
      drainage: normStr(plot.drainage),
      waterAvailability: normStr(plot.waterAvailability),
      electricityAvailability: normStr(plot.electricityAvailability),
      frontSetback: normStr(plot.frontSetback) || undefined,
      rearSetback: normStr(plot.rearSetback) || undefined,
      sideSetbacks: normStr(plot.sideSetbacks) || undefined,
      attachments: normAttachments(plot.attachments || s.attachments || []),
    },
    floors: normFloors(s.floorsConfig || s.floors || []),
    milestones: normMilestones(s.milestones || []),
    team: normTeam(s.team || []),
  }
}

export function createEmptyNormalizedState(): NormalizedProjectState {
  return {
    name: '',
    clientName: '',
    description: '',
    address: {
      countryCode: '',
      countryName: '',
      stateCode: '',
      stateName: '',
      city: '',
      locality: '',
      streetAddress: '',
      postalCode: '',
      postalLabel: 'Postal Code',
    },
    status: 'In Planning',
    houseType: '',
    architecturalStyle: '',
    targetBudget: undefined,
    currencyCode: 'INR',
    targetCompletionDate: undefined,
    plotDetails: {
      area: undefined,
      unit: 'sq. ft.',
      length: undefined,
      width: undefined,
      shape: '',
      facing: '',
      roadFacingSide: '',
      roadAccessType: '',
      landType: '',
      ownershipStatus: '',
      terrain: '',
      soilInfo: '',
      soilNotes: '',
      drainage: '',
      waterAvailability: '',
      electricityAvailability: '',
      frontSetback: undefined,
      rearSetback: undefined,
      sideSetbacks: undefined,
      attachments: [],
    },
    floors: [],
    milestones: [],
    team: [],
  }
}

/**
 * Performs a deterministic deep equality comparison between two arbitrary values.
 */
export function deepEquals(a: any, b: any): boolean {
  if (a === b) return true
  if (a === null || b === null || a === undefined || b === undefined) {
    return a === b
  }
  if (typeof a !== typeof b) return false

  if (typeof a !== 'object') {
    return a === b
  }

  if (Array.isArray(a) !== Array.isArray(b)) return false

  if (Array.isArray(a)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      if (!deepEquals(a[i], b[i])) return false
    }
    return true
  }

  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false
    if (!deepEquals(a[key], b[key])) return false
  }

  return true
}

/**
 * Checks whether the current project or wizard state has unsaved changes.
 *
 * - When `originalProject` is provided (edit mode):
 *   Returns true if ANY normalized field (overview, address, plot, floors, nested rooms,
 *   milestones, team, or attachments) has changed from the original saved state.
 *
 * - When `originalProject` is null or undefined (create mode):
 *   Returns true if the user has entered ANY non-empty value into the form.
 */
export function hasUnsavedProjectChanges(
  originalProject: Project | null | undefined,
  currentState: any
): boolean {
  const currentNorm = normalizeProjectState(currentState)

  if (!originalProject) {
    // New project mode: check if user entered any data beyond empty defaults
    const emptyNorm = createEmptyNormalizedState()
    return !deepEquals(currentNorm, emptyNorm)
  }

  // Edit mode: compare original saved state with current state
  const originalNorm = normalizeProjectState(originalProject)
  return !deepEquals(originalNorm, currentNorm)
}
