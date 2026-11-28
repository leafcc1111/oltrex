import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import {
  Plus,
  Edit3,
  Trash2,
  Home
} from 'lucide-react'
import type {
  Project,
  HouseType,
  ArchitecturalStyle,
  FloorConfig,
  RoomItem,
  RoomType
} from '../../types/project'
import { ConfirmModal } from '../common/ConfirmModal'
import { InfoButton } from '../common/InfoButton'
import { PLANNING_GUIDANCE } from '../../data/planningGuidance'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'
import { calculateBuildingProgram, calculateFloorRooms } from '../../utils/roomCalculations'

interface HouseDesignTabProps {
  project: Project
  onUpdateHouseDesign?: (data: {
    houseType?: HouseType
    architecturalStyle?: ArchitecturalStyle
    floorsConfig: FloorConfig[]
    description?: string
  }) => void
}

const HOUSE_TYPES: HouseType[] = [
  'Detached single-family house',
  'Semi-detached house',
  'Townhouse / row house',
  'Duplex',
  'Bungalow',
  'Multi-generational house',
  'Courtyard house',
  'Compact home',
]

const ARCHITECTURAL_STYLES: ArchitecturalStyle[] = [
  'Modern minimalist',
  'Contemporary',
  'Scandinavian',
  'Traditional',
  'Industrial',
  'Mediterranean',
]

const ROOM_TYPES: RoomType[] = [
  'Bedroom',
  'Attached bathroom',
  'Common bathroom',
  'Living room',
  'Kitchen',
  'Dining room',
  'Study / home office',
  'Family lounge',
  'Storage room',
  'Utility / laundry room',
  'Balcony',
  'Terrace',
  'Parking',
  'Other / custom room',
]

const TYPOLOGY_GUIDANCE_MAP: Record<string, string> = {
  'Detached single-family house': 'typology_detached',
  'Semi-detached house': 'typology_semi_detached',
  'Townhouse / row house': 'typology_townhouse',
  'Duplex': 'typology_duplex',
  'Bungalow': 'typology_bungalow',
  'Multi-generational house': 'typology_multi_gen',
  'Courtyard house': 'typology_courtyard',
  'Compact home': 'typology_compact',
}

const STYLE_GUIDANCE_MAP: Record<string, string> = {
  'Modern minimalist': 'style_modern_minimalist',
  'Contemporary': 'style_contemporary',
  'Scandinavian': 'style_scandinavian',
  'Traditional': 'style_traditional',
  'Industrial': 'style_industrial',
  'Mediterranean': 'style_mediterranean',
}

export const HouseDesignTab: FC<HouseDesignTabProps> = ({
  project,
  onUpdateHouseDesign
}) => {
  const floors = project.floorsConfig || []

  // Typology Modal State
  const [showTypologyModal, setShowTypologyModal] = useState(false)
  const [houseType, setHouseType] = useState<HouseType>(project.houseType || '')
  const [archStyle, setArchStyle] = useState<ArchitecturalStyle>(project.architecturalStyle || '')
  const [description, setDescription] = useState(project.description || '')
  const [showTypologyDiscardConfirm, setShowTypologyDiscardConfirm] = useState(false)

  // Floor Modal State (Add or Rename)
  const [showFloorModal, setShowFloorModal] = useState(false)
  const [editingFloor, setEditingFloor] = useState<FloorConfig | null>(null)
  const [floorName, setFloorName] = useState('')
  const [floorToDelete, setFloorToDelete] = useState<FloorConfig | null>(null)

  // Room Modal State (Add or Edit)
  const [showRoomModal, setShowRoomModal] = useState(false)
  const [targetFloorId, setTargetFloorId] = useState<string>('')
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null)
  const [roomType, setRoomType] = useState<RoomType>('Bedroom')
  const [roomCustomName, setRoomCustomName] = useState('')
  const [roomLength, setRoomLength] = useState<number | ''>('')
  const [roomWidth, setRoomWidth] = useState<number | ''>('')
  const [roomQuantity, setRoomQuantity] = useState<number>(1)
  const [roomNotes, setRoomNotes] = useState('')
  const [showRoomDiscardConfirm, setShowRoomDiscardConfirm] = useState(false)
  const [roomToDelete, setRoomToDelete] = useState<{ floorId: string; roomId: string } | null>(null)

  // Modal scroll locks
  useModalScrollLock(showTypologyModal || showFloorModal || showRoomModal)

  // Calculate totals using shared building program calculation
  const { totalRooms, totalBedrooms, totalBathrooms } = calculateBuildingProgram(floors)

  // -------------------------------------------------------------
  // Typology & Style Handlers
  // -------------------------------------------------------------
  const openTypologyModal = () => {
    setHouseType(project.houseType || '')
    setArchStyle(project.architecturalStyle || '')
    setDescription(project.description || '')
    setShowTypologyModal(true)
  }

  const isTypologyDirty = () => {
    return (
      houseType !== (project.houseType || '') ||
      archStyle !== (project.architecturalStyle || '') ||
      description !== (project.description || '')
    )
  }

  const handleCloseTypologyModal = () => {
    if (isTypologyDirty()) {
      setShowTypologyDiscardConfirm(true)
    } else {
      setShowTypologyModal(false)
    }
  }

  const handleTypologySubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!onUpdateHouseDesign) return
    onUpdateHouseDesign({
      houseType,
      architecturalStyle: archStyle,
      description,
      floorsConfig: floors,
    })
    setShowTypologyModal(false)
  }

  // -------------------------------------------------------------
  // Floor Handlers
  // -------------------------------------------------------------
  const openAddFloorModal = () => {
    setEditingFloor(null)
    setFloorName(`Level ${floors.length + 1}`)
    setShowFloorModal(true)
  }

  const openRenameFloorModal = (floor: FloorConfig) => {
    setEditingFloor(floor)
    setFloorName(floor.name)
    setShowFloorModal(true)
  }

  const handleFloorSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!floorName.trim() || !onUpdateHouseDesign) return

    let updatedFloors: FloorConfig[]
    if (editingFloor) {
      updatedFloors = floors.map((f) =>
        f.id === editingFloor.id ? { ...f, name: floorName.trim() } : f
      )
    } else {
      const newFloor: FloorConfig = {
        id: `floor-${Date.now()}`,
        floorKey: `level-${floors.length + 1}`,
        name: floorName.trim(),
        rooms: [],
      }
      updatedFloors = [...floors, newFloor]
    }

    onUpdateHouseDesign({
      houseType: project.houseType,
      architecturalStyle: project.architecturalStyle,
      floorsConfig: updatedFloors,
    })
    setShowFloorModal(false)
    setEditingFloor(null)
  }

  const handleConfirmDeleteFloor = () => {
    if (!floorToDelete || !onUpdateHouseDesign) return
    const updatedFloors = floors.filter((f) => f.id !== floorToDelete.id)
    onUpdateHouseDesign({
      houseType: project.houseType,
      architecturalStyle: project.architecturalStyle,
      floorsConfig: updatedFloors,
    })
    setFloorToDelete(null)
  }

  // -------------------------------------------------------------
  // Room Handlers
  // -------------------------------------------------------------
  const openAddRoomModal = (floorId: string) => {
    setTargetFloorId(floorId)
    setEditingRoom(null)
    setRoomType('Bedroom')
    setRoomCustomName('')
    setRoomLength('')
    setRoomWidth('')
    setRoomQuantity(1)
    setRoomNotes('')
    setShowRoomModal(true)
  }

  const openEditRoomModal = (floorId: string, room: RoomItem) => {
    setTargetFloorId(floorId)
    setEditingRoom(room)
    setRoomType(room.type)
    setRoomCustomName(room.customName)
    setRoomLength(room.lengthFt ?? '')
    setRoomWidth(room.widthFt ?? '')
    setRoomQuantity(room.quantity || 1)
    setRoomNotes(room.notes || '')
    setShowRoomModal(true)
  }

  const isRoomDirty = () => {
    if (!editingRoom) {
      return Boolean(roomCustomName.trim() || roomNotes.trim() || roomLength !== '' || roomWidth !== '' || roomQuantity !== 1)
    }
    return (
      roomType !== editingRoom.type ||
      roomCustomName.trim() !== editingRoom.customName ||
      roomLength !== (editingRoom.lengthFt ?? '') ||
      roomWidth !== (editingRoom.widthFt ?? '') ||
      roomQuantity !== (editingRoom.quantity || 1) ||
      roomNotes.trim() !== (editingRoom.notes || '')
    )
  }

  const handleCloseRoomModal = () => {
    if (isRoomDirty()) {
      setShowRoomDiscardConfirm(true)
    } else {
      setShowRoomModal(false)
      setEditingRoom(null)
    }
  }

  const handleRoomSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!onUpdateHouseDesign || !targetFloorId) return

    const resolvedName = roomCustomName.trim() || roomType
    const numLength = roomLength !== '' ? Number(roomLength) : undefined
    const numWidth = roomWidth !== '' ? Number(roomWidth) : undefined
    const validQuantity = Math.max(1, Number(roomQuantity) || 1)

    let updatedFloors: FloorConfig[]

    if (editingRoom) {
      updatedFloors = floors.map((f) => {
        if (f.id === targetFloorId) {
          const updatedRooms = f.rooms.map((r) =>
            r.id === editingRoom.id
              ? {
                  ...r,
                  type: roomType,
                  customName: resolvedName,
                  lengthFt: numLength,
                  widthFt: numWidth,
                  quantity: validQuantity,
                  notes: roomNotes.trim(),
                }
              : r
          )
          return { ...f, rooms: updatedRooms }
        }
        return f
      })
    } else {
      const newRoom: RoomItem = {
        id: `room-${Date.now()}`,
        type: roomType,
        customName: resolvedName,
        lengthFt: numLength,
        widthFt: numWidth,
        quantity: validQuantity,
        notes: roomNotes.trim(),
      }

      updatedFloors = floors.map((f) => {
        if (f.id === targetFloorId) {
          return { ...f, rooms: [...f.rooms, newRoom] }
        }
        return f
      })
    }

    onUpdateHouseDesign({
      houseType: project.houseType,
      architecturalStyle: project.architecturalStyle,
      floorsConfig: updatedFloors,
    })

    setShowRoomModal(false)
    setEditingRoom(null)
  }

  const handleConfirmDeleteRoom = () => {
    if (!roomToDelete || !onUpdateHouseDesign) return
    const updatedFloors = floors.map((f) => {
      if (f.id === roomToDelete.floorId) {
        return {
          ...f,
          rooms: f.rooms.filter((r) => r.id !== roomToDelete.roomId),
        }
      }
      return f
    })

    onUpdateHouseDesign({
      houseType: project.houseType,
      architecturalStyle: project.architecturalStyle,
      floorsConfig: updatedFloors,
    })
    setRoomToDelete(null)
  }

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Design Concept & Architectural Program Header */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 shadow-xs space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between pb-4 border-b border-[#E5DDD5] gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 sm:gap-2.5 mb-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-[#F6E7DF] px-3 py-1 rounded-full border border-[#F6E7DF]">
                <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36]">
                  {project.houseType || 'Unspecified Typology'}
                </span>
                {project.houseType && TYPOLOGY_GUIDANCE_MAP[project.houseType] && (
                  <InfoButton guidance={PLANNING_GUIDANCE[TYPOLOGY_GUIDANCE_MAP[project.houseType]]} />
                )}
              </div>

              <span className="text-xs text-[#716A64] hidden sm:inline">•</span>

              <div className="flex items-center gap-1.5 bg-[#F6F3EE] px-3 py-1 rounded-full border border-[#E5DDD5]">
                <span className="text-xs font-bold text-[#24211F]">
                  {project.architecturalStyle || 'Unspecified Style'}
                </span>
                {project.architecturalStyle && STYLE_GUIDANCE_MAP[project.architecturalStyle] && (
                  <InfoButton guidance={PLANNING_GUIDANCE[STYLE_GUIDANCE_MAP[project.architecturalStyle]]} />
                )}
              </div>
            </div>

            <h3 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#24211F] tracking-tight">
              Architectural Typology & Spatial Allocation
            </h3>
            <p className="text-xs sm:text-sm text-[#716A64] leading-relaxed mt-1.5">
              {project.description || 'Spatial and structural configuration of the residence.'}
            </p>
          </div>

          {onUpdateHouseDesign && (
            <button
              type="button"
              onClick={openTypologyModal}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs sm:text-[13px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Typology & Style</span>
            </button>
          )}
        </div>

        {/* Key Metrics calculated from true room quantities */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs">
          <div className="p-3 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
            <span className="text-[#716A64] uppercase text-[10px] sm:text-[11px] font-semibold tracking-wider block">Building Floors</span>
            <span className="text-lg sm:text-xl font-extrabold text-[#24211F] block mt-1">
              {floors.length} Level{floors.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
            <span className="text-[#716A64] uppercase text-[10px] sm:text-[11px] font-semibold tracking-wider block">Suites / Bedrooms</span>
            <span className="text-lg sm:text-xl font-extrabold text-[#24211F] block mt-1">
              {totalBedrooms} Bedroom{totalBedrooms !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
            <span className="text-[#716A64] uppercase text-[10px] sm:text-[11px] font-semibold tracking-wider block">Bathrooms</span>
            <span className="text-lg sm:text-xl font-extrabold text-[#24211F] block mt-1">
              {totalBathrooms} Bathroom{totalBathrooms !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
            <span className="text-[#716A64] uppercase text-[10px] sm:text-[11px] font-semibold tracking-wider block">Total Allocated Rooms</span>
            <span className="text-lg sm:text-xl font-extrabold text-[#C65D36] block mt-1">
              {totalRooms} Total Space{totalRooms !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Floor-by-Floor Program Breakdown */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
              Level Schematics
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#24211F]">
              Floor-by-Floor Room Distribution ({floors.length} Level{floors.length !== 1 ? 's' : ''})
            </h3>
          </div>

          {onUpdateHouseDesign && (
            <button
              type="button"
              onClick={openAddFloorModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs sm:text-[13px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Floor Level</span>
            </button>
          )}
        </div>

        {floors.length === 0 ? (
          <div className="p-6 sm:p-10 text-center border border-dashed border-[#E5DDD5] rounded-2xl text-sm text-[#716A64] bg-white space-y-3">
            <Home className="w-8 h-8 text-[#C65D36] mx-auto opacity-80" />
            <p className="font-semibold text-[#24211F]">No floor levels configured yet.</p>
            <p className="text-xs text-[#716A64] max-w-md mx-auto">
              Add your first building level (e.g. Ground Floor, First Floor) to organize rooms and spatial allocation.
            </p>
            {onUpdateHouseDesign && (
              <button
                type="button"
                onClick={openAddFloorModal}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Ground Floor</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {floors.map((floor) => {
              const floorRoomCount = calculateFloorRooms(floor)

              return (
                <div
                  key={floor.id}
                  className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-4 min-w-0"
                >
                  <div className="space-y-4">
                    {/* Floor Header */}
                    <div className="flex items-center justify-between pb-3.5 border-b border-[#E5DDD5]">
                      <div>
                        <h4 className="text-base font-bold text-[#24211F]">{floor.name}</h4>
                        <span className="text-xs font-mono text-[#716A64]">
                          {floorRoomCount} Space{floorRoomCount !== 1 ? 's' : ''} ({floor.rooms.length} room type{floor.rooms.length !== 1 ? 's' : ''})
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {onUpdateHouseDesign && (
                          <>
                            <button
                              type="button"
                              onClick={() => openRenameFloorModal(floor)}
                              className="p-1.5 text-neutral-400 hover:text-[#C65D36] rounded-lg hover:bg-[#F6E7DF] transition-colors cursor-pointer"
                              title="Rename floor"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setFloorToDelete(floor)}
                              className="p-1.5 text-neutral-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete floor"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Rooms List */}
                    <div className="space-y-2.5">
                      {floor.rooms.length === 0 ? (
                        <p className="text-xs text-[#716A64] italic py-2">No rooms allocated to this floor yet.</p>
                      ) : (
                        floor.rooms.map((room) => (
                          <div
                            key={room.id}
                            className="p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] flex items-center justify-between gap-3 text-xs group"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-bold text-[#24211F] block text-sm truncate">
                                {room.customName}
                              </span>
                              <div className="text-xs text-[#716A64] flex items-center gap-2 mt-1 font-mono flex-wrap">
                                <span className="bg-[#F6E7DF] px-2 py-0.5 rounded text-[#C65D36] font-sans font-bold text-[11px] border border-[#F6E7DF]">
                                  {room.type}
                                </span>
                                <span className="text-[#24211F] font-semibold font-sans">
                                  Quantity: {room.quantity || 1}
                                </span>
                                {room.lengthFt && room.widthFt ? (
                                  <span>Dimensions: {room.lengthFt} ft × {room.widthFt} ft</span>
                                ) : null}
                              </div>
                              {room.notes && (
                                <p className="text-xs text-neutral-500 italic mt-1 leading-normal">{room.notes}</p>
                              )}
                            </div>

                            {onUpdateHouseDesign && (
                              <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditRoomModal(floor.id, room)}
                                  className="p-1.5 text-neutral-400 hover:text-[#C65D36] rounded-lg hover:bg-white transition-colors cursor-pointer"
                                  title="Edit room"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRoomToDelete({ floorId: floor.id, roomId: room.id })}
                                  className="p-1.5 text-neutral-400 hover:text-red-600 rounded-lg hover:bg-white transition-colors cursor-pointer"
                                  title="Remove room"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Add Room Button */}
                  {onUpdateHouseDesign && (
                    <div className="pt-2 border-t border-[#E5DDD5]">
                      <button
                        type="button"
                        onClick={() => openAddRoomModal(floor.id)}
                        className="w-full py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold text-[#C65D36] bg-[#F6E7DF]/50 hover:bg-[#F6E7DF] rounded-xl border border-[#F6E7DF] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Room to {floor.name}</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Typology & Style Modal */}
      {showTypologyModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 overscroll-contain"
          onClick={handleCloseTypologyModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-xl w-full shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-4 sm:p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0">
              <h4 className="text-base sm:text-lg font-bold text-[#24211F]">Edit Typology & Architectural Style</h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                Update the architectural classification and aesthetic vision. Full explanations available via (ⓘ).
              </p>
            </div>

            <form onSubmit={handleTypologySubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs overscroll-contain">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">House Typology</label>
                  {houseType && TYPOLOGY_GUIDANCE_MAP[houseType] && (
                    <InfoButton guidance={PLANNING_GUIDANCE[TYPOLOGY_GUIDANCE_MAP[houseType]]} />
                  )}
                </div>
                <select
                  value={houseType}
                  onChange={(e) => setHouseType(e.target.value as HouseType)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                >
                  <option value="">Select house typology</option>
                  {HOUSE_TYPES.map((ht) => (
                    <option key={ht} value={ht}>{ht}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">Architectural Style</label>
                  {archStyle && STYLE_GUIDANCE_MAP[archStyle] && (
                    <InfoButton guidance={PLANNING_GUIDANCE[STYLE_GUIDANCE_MAP[archStyle]]} />
                  )}
                </div>
                <select
                  value={archStyle}
                  onChange={(e) => setArchStyle(e.target.value as ArchitecturalStyle)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                >
                  <option value="">Select architectural style</option>
                  {ARCHITECTURAL_STYLES.map((as) => (
                    <option key={as} value={as}>{as}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">Design Concept / Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Architectural brief, spatial vision, or specific structural requirements..."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseTypologyModal}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floor Modal (Add or Rename) */}
      {showFloorModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain"
          onClick={() => setShowFloorModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-sm w-full shadow-xl space-y-4 p-6 overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="border-b border-[#E5DDD5] pb-3">
              <h4 className="text-lg font-bold text-[#24211F]">
                {editingFloor ? 'Rename Floor Level' : 'Add Floor Level'}
              </h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                {editingFloor ? 'Update the label for this level.' : 'Add a new building level to configure.'}
              </p>
            </div>

            <form onSubmit={handleFloorSubmit} className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Floor Level Name <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.floorLevel} />
                </div>
                <input
                  type="text"
                  required
                  value={floorName}
                  onChange={(e) => setFloorName(e.target.value)}
                  placeholder="e.g. Ground Floor, First Floor, Basement"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={() => setShowFloorModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {editingFloor ? 'Save Name' : 'Add Floor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Modal (Add or Edit) */}
      {showRoomModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 overscroll-contain"
          onClick={handleCloseRoomModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-md w-full shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-4 sm:p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0">
              <h4 className="text-base sm:text-lg font-bold text-[#24211F]">
                {editingRoom ? 'Edit Room / Space' : 'Add Room / Space'}
              </h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                {editingRoom ? 'Update room type, dimensions, and quantity.' : 'Allocate a new room or functional space to this level.'}
              </p>
            </div>

            <form onSubmit={handleRoomSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs overscroll-contain">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">Room Classification</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.roomType} />
                </div>
                <select
                  value={roomType}
                  onChange={(e) => {
                    const newType = e.target.value as RoomType
                    setRoomType(newType)
                    if (!roomCustomName || ROOM_TYPES.includes(roomCustomName as RoomType)) {
                      setRoomCustomName(newType)
                    }
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt} value={rt}>{rt}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">Custom Room Name</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.roomCustomName} />
                </div>
                <input
                  type="text"
                  value={roomCustomName}
                  onChange={(e) => setRoomCustomName(e.target.value)}
                  placeholder="e.g. Master Suite with Walk-in Closet"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="block text-xs font-semibold text-[#24211F]">Room Dimensions & Quantity</span>
                  <div className="flex items-center gap-1">
                    <InfoButton guidance={PLANNING_GUIDANCE.roomDimensions} />
                    <InfoButton guidance={PLANNING_GUIDANCE.roomQuantity} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#716A64] mb-1">Length (ft)</label>
                    <input
                      type="number"
                      min={0}
                      value={roomLength}
                      onChange={(e) => setRoomLength(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 16"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#716A64] mb-1">Width (ft)</label>
                    <input
                      type="number"
                      min={0}
                      value={roomWidth}
                      onChange={(e) => setRoomWidth(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 14"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#716A64] mb-1">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={roomQuantity}
                      onChange={(e) => setRoomQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">Notes & Specifications</label>
                <textarea
                  rows={2}
                  value={roomNotes}
                  onChange={(e) => setRoomNotes(e.target.value)}
                  placeholder="e.g. East-facing window, double-height ceiling, sound-insulated"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseRoomModal}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {editingRoom ? 'Save Room' : 'Add Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Warning for Typology */}
      <ConfirmModal
        isOpen={showTypologyDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified typology and architectural style details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={() => {
          setShowTypologyDiscardConfirm(false)
          setShowTypologyModal(false)
        }}
        onCancel={() => setShowTypologyDiscardConfirm(false)}
      />

      {/* Discard Warning for Room */}
      <ConfirmModal
        isOpen={showRoomDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified room specifications that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={() => {
          setShowRoomDiscardConfirm(false)
          setShowRoomModal(false)
          setEditingRoom(null)
        }}
        onCancel={() => setShowRoomDiscardConfirm(false)}
      />

      {/* Delete Floor Confirm - EXACT wording from prompt */}
      <ConfirmModal
        isOpen={floorToDelete !== null}
        title="Delete Floor?"
        message="Are you sure you want to delete this floor? All rooms on this floor will also be removed."
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteFloor}
        onCancel={() => setFloorToDelete(null)}
      />

      {/* Delete Room Confirm - EXACT wording from prompt */}
      <ConfirmModal
        isOpen={roomToDelete !== null}
        title="Delete Room?"
        message="Are you sure you want to delete this room?"
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteRoom}
        onCancel={() => setRoomToDelete(null)}
      />
    </div>
  )
}
