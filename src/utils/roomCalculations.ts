import type { FloorConfig, RoomItem } from '../types/project'

/**
 * Calculates the total physical room spaces allocated on a single floor,
 * properly summing room quantities (e.g. 1 bedroom with quantity 2 counts as 2).
 */
export function calculateFloorRooms(floor: FloorConfig | null | undefined): number {
  if (!floor || !Array.isArray(floor.rooms)) return 0
  return floor.rooms.reduce((acc, r) => acc + (Math.max(1, Number(r.quantity) || 1)), 0)
}

export interface BuildingProgramSummary {
  totalFloors: number
  totalRooms: number
  totalBedrooms: number
  totalBathrooms: number
}

/**
 * Calculates complete building program metrics across all floors,
 * respecting individual room quantities.
 */
export function calculateBuildingProgram(floors: FloorConfig[] | null | undefined): BuildingProgramSummary {
  if (!floors || !Array.isArray(floors)) {
    return { totalFloors: 0, totalRooms: 0, totalBedrooms: 0, totalBathrooms: 0 }
  }

  let totalRooms = 0
  let totalBedrooms = 0
  let totalBathrooms = 0

  floors.forEach((f) => {
    if (Array.isArray(f.rooms)) {
      f.rooms.forEach((r: RoomItem) => {
        const qty = Math.max(1, Number(r.quantity) || 1)
        totalRooms += qty

        if (r.type === 'Bedroom') {
          totalBedrooms += qty
        } else if (r.type === 'Attached bathroom' || r.type === 'Common bathroom') {
          totalBathrooms += qty
        }
      })
    }
  })

  return {
    totalFloors: floors.length,
    totalRooms,
    totalBedrooms,
    totalBathrooms,
  }
}
