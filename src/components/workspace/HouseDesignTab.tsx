import type { FC } from 'react'
import type { Project } from '../../types/project'

interface HouseDesignTabProps {
  project: Project
}

export const HouseDesignTab: FC<HouseDesignTabProps> = ({ project }) => {
  const floors = project.floorsConfig || []
  
  // Calculate totals
  let totalBedrooms = 0
  let totalBathrooms = 0
  let totalRooms = 0

  floors.forEach((f) => {
    f.rooms.forEach((r) => {
      totalRooms += r.quantity
      if (r.type === 'Bedroom') totalBedrooms += r.quantity
      if (r.type === 'Attached bathroom' || r.type === 'Common bathroom') totalBathrooms += r.quantity
    })
  })

  return (
    <div className="space-y-6">
      {/* Design Concept & Architectural Program Header */}
      <div className="bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs space-y-6">
        <div className="border-b border-[#E5DED2] pb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-[#DCE5DC] text-[#29483D]">
              {project.houseType}
            </span>
            <span className="text-xs text-neutral-400">•</span>
            <span className="text-xs font-semibold text-[#AD8B5E]">
              {project.architecturalStyle}
            </span>
          </div>

          <h3 className="text-lg font-serif font-semibold text-[#262B27] tracking-tight">
            Architectural Typology & Spatial Allocation
          </h3>
          <p className="text-xs text-[#576059] leading-relaxed mt-1">
            {project.description}
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Building Floors</span>
            <span className="text-base font-serif font-semibold text-[#262B27] block mt-0.5">
              {floors.length} Level{floors.length > 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Suites / Bedrooms</span>
            <span className="text-base font-serif font-semibold text-[#262B27] block mt-0.5">
              {totalBedrooms} Bedrooms
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Bathrooms</span>
            <span className="text-base font-serif font-semibold text-[#262B27] block mt-0.5">
              {totalBathrooms} Bathrooms
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
            <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Total Allocated Rooms</span>
            <span className="text-base font-serif font-semibold text-[#262B27] block mt-0.5">
              {totalRooms} Total Spaces
            </span>
          </div>
        </div>
      </div>

      {/* Floor-by-Floor Program Breakdown */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
              Level Schematics
            </span>
            <h3 className="text-sm font-serif font-semibold text-[#262B27]">
              Floor-by-Floor Room Distribution ({floors.length} Levels)
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {floors.map((floor) => (
            <div
              key={floor.id}
              className="bg-white rounded-xl border border-[#E5DED2] p-5 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E5DED2]">
                <div>
                  <h4 className="text-sm font-serif font-semibold text-[#262B27]">{floor.name}</h4>
                  <span className="text-[10px] uppercase font-mono text-neutral-400">
                    {floor.rooms.length} Allocated Space{floor.rooms.length > 1 ? 's' : ''}
                  </span>
                </div>
                <span className="text-xs font-mono font-medium text-[#29483D] bg-[#DCE5DC] px-2 py-0.5 rounded">
                  Level {floor.name.replace(/[^0-9]/g, '') || 'Active'}
                </span>
              </div>

              <div className="space-y-2">
                {floor.rooms.length === 0 ? (
                  <p className="text-xs text-neutral-400 italic">No rooms allocated to this floor.</p>
                ) : (
                  floor.rooms.map((room) => (
                    <div
                      key={room.id}
                      className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5DED2] flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#262B27] block">{room.customName}</span>
                        <div className="text-[10px] text-[#576059] flex items-center gap-2 mt-0.5 font-mono">
                          <span className="bg-[#DCE5DC] px-1.5 py-0.2 rounded text-[#29483D] font-sans font-medium">
                            {room.type}
                          </span>
                          {room.lengthFt && room.widthFt && (
                            <span>{room.lengthFt} ft × {room.widthFt} ft</span>
                          )}
                        </div>
                        {room.notes && (
                          <p className="text-[10px] text-neutral-400 italic mt-0.5">{room.notes}</p>
                        )}
                      </div>
                      <span className="text-[11px] font-mono font-medium text-neutral-400">
                        Qty: {room.quantity}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
