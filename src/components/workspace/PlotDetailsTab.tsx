import type { FC } from 'react'
import { 
  ShieldCheck, 
  FileText, 
  Droplets, 
  Zap
} from 'lucide-react'
import type { Project, PlotDetails } from '../../types/project'

interface PlotDetailsTabProps {
  project: Project
  onToggleUtility?: (utilityKey: keyof NonNullable<PlotDetails['utilities']>) => void
}

export const PlotDetailsTab: FC<PlotDetailsTabProps> = ({
  project,
}) => {
  const plot = project.plotDetails

  return (
    <div className="space-y-6">
      {/* Disclaimer Banner */}
      <div className="p-3.5 rounded-xl bg-[#DCE5DC]/40 border border-[#DCE5DC] flex items-start gap-2.5 text-xs text-[#29483D]">
        <ShieldCheck className="w-4 h-4 shrink-0 text-[#29483D] mt-0.5" />
        <p className="leading-relaxed">
          <strong>Site & Boundary Disclaimer:</strong> OLTREX assists in architectural planning and data organization. 
          We do not claim to verify legal land ownership title, geotechnical soil suitability, or statutory municipal construction feasibility.
        </p>
      </div>

      {/* Grid: Dimensions & Boundary Setbacks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Card: Dimensions & Orientation */}
        <div className="bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs space-y-5">
          <div className="border-b border-[#E5DED2] pb-3">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
              Parcel Geometry
            </span>
            <h3 className="text-sm font-serif font-semibold text-[#262B27]">
              Dimensions, Area & Solar Orientation
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E5DED2]">
              <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Total Land Area</span>
              <span className="font-semibold text-[#262B27] text-sm block mt-0.5">
                {(plot.area || plot.areaSqFt || 0).toLocaleString()} {plot.unit || 'sq. ft.'}
              </span>
            </div>

            <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E5DED2]">
              <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Plot Shape</span>
              <span className="font-semibold text-[#262B27] block mt-0.5">{plot.shape || 'Rectangular'}</span>
            </div>

            <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E5DED2]">
              <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Primary Facing</span>
              <span className="font-semibold text-[#262B27] block mt-0.5">{plot.facing} Orientation</span>
            </div>

            <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E5DED2]">
              <span className="text-neutral-400 uppercase text-[10px] tracking-wider block">Dimensions</span>
              <span className="font-semibold text-[#262B27] block mt-0.5">
                {plot.length && plot.width ? `${plot.length} ft × ${plot.width} ft` : plot.dimensions || 'Custom'}
              </span>
            </div>
          </div>

          {/* Road Access */}
          <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E5DED2] space-y-1 text-xs">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 block font-medium">Road Access & Frontage</span>
            <p className="font-medium text-[#262B27]">
              Facing <strong>{plot.roadFacingSide || 'Primary Front'}</strong> — {plot.roadAccessType || 'Municipal road access'}
            </p>
          </div>

          {/* Setbacks Visual List */}
          <div className="p-4 rounded-xl bg-[#FAF8F5]/80 border border-[#E5DED2] space-y-2">
            <span className="text-xs font-semibold text-[#262B27] block">Statutory Buffer Setbacks</span>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded border border-[#E5DED2]">
                <span className="text-[10px] text-neutral-400 uppercase block">Front</span>
                <span className="font-medium text-[#262B27]">{plot.frontSetback || '18 ft'}</span>
              </div>
              <div className="bg-white p-2.5 rounded border border-[#E5DED2]">
                <span className="text-[10px] text-neutral-400 uppercase block">Sides</span>
                <span className="font-medium text-[#262B27]">{plot.sideSetbacks || '10 ft each'}</span>
              </div>
              <div className="bg-white p-2.5 rounded border border-[#E5DED2]">
                <span className="text-[10px] text-neutral-400 uppercase block">Rear</span>
                <span className="font-medium text-[#262B27]">{plot.rearSetback || '15 ft'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Land Ownership, Soil & Terrain */}
        <div className="bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs space-y-5">
          <div className="border-b border-[#E5DED2] pb-3">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
              Site Profile
            </span>
            <h3 className="text-sm font-serif font-semibold text-[#262B27]">
              Land Classification & Geotechnical Conditions
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
              <span className="text-[#576059]">Zoning & Land Classification</span>
              <span className="font-semibold text-[#262B27]">{plot.landType || 'Residential'}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
              <span className="text-[#576059]">Title & Ownership Status</span>
              <span className="font-semibold text-[#262B27]">{plot.ownershipStatus || 'Owned'}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
              <span className="text-[#576059]">Topography & Gradient</span>
              <span className="font-semibold text-[#262B27]">{plot.terrain || 'Flat / Level'}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2]">
              <span className="text-[#576059]">Drainage & Water Runoff</span>
              <span className="font-semibold text-[#262B27]">{plot.drainage || 'Well-drained'}</span>
            </div>

            <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DED2] space-y-1">
              <span className="text-[#576059] block">Soil Investigation Status</span>
              <p className="font-medium text-[#262B27] leading-relaxed">
                {plot.soilInfo} — {plot.soilNotes || 'Standard clay loam with verified bearing capacity.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Utilities Infrastructure & Readiness Card */}
      <div className="bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs space-y-4">
        <div className="border-b border-[#E5DED2] pb-3">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Grid & Service Connections
          </span>
          <h3 className="text-sm font-serif font-semibold text-[#262B27]">
            Utilities Infrastructure
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DED2] flex items-start gap-3">
            <Droplets className="w-5 h-5 text-[#29483D] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#262B27] block text-sm">Water Source</span>
              <p className="text-xs text-[#576059] mt-0.5">{plot.waterAvailability || 'Municipal Connection Available'}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DED2] flex items-start gap-3">
            <Zap className="w-5 h-5 text-[#29483D] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#262B27] block text-sm">Power Grid</span>
              <p className="text-xs text-[#576059] mt-0.5">{plot.electricityAvailability || '3-Phase Grid Connected'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Survey Documents & Uploads */}
      {plot.attachments && plot.attachments.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E5DED2] p-6 shadow-xs space-y-4">
          <div className="border-b border-[#E5DED2] pb-3">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
              Verified Attachments
            </span>
            <h3 className="text-sm font-serif font-semibold text-[#262B27]">
              Site Plans & Topographical Surveys ({plot.attachments.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {plot.attachments.map((att) => (
              <div
                key={att.id}
                className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E5DED2] flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <FileText className="w-4 h-4 text-[#AD8B5E] shrink-0" />
                  <div className="truncate">
                    <span className="font-semibold text-[#262B27] block truncate">{att.name}</span>
                    <span className="text-[10px] text-neutral-400 font-mono">{att.size} • Uploaded {att.uploadedAt}</span>
                  </div>
                </div>
                <span className="text-[10px] font-medium text-[#29483D] bg-[#DCE5DC] px-2 py-0.5 rounded">
                  Stored
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
