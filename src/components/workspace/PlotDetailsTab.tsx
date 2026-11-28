import { useState, useRef } from 'react'
import type { FC, FormEvent, ChangeEvent } from 'react'
import {
  ShieldCheck,
  FileText,
  Droplets,
  Zap,
  Edit3,
  Plus,
  Trash2,
  Download,
  Eye,
  AlertCircle
} from 'lucide-react'
import type { Project, PlotDetails, SiteAttachment } from '../../types/project'
import { ConfirmModal } from '../common/ConfirmModal'
import { DocumentPreviewModal } from '../common/DocumentPreviewModal'
import { InfoButton } from '../common/InfoButton'
import { PLANNING_GUIDANCE } from '../../data/planningGuidance'
import { saveDocument, deleteStoredDocument, downloadDocument } from '../../services/documentStorage'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'
import { formatPlotAreaDisplay, formatDimensionsDisplay } from '../../utils/projectFormatting'

interface PlotDetailsTabProps {
  project: Project
  onUpdatePlotDetails?: (plot: PlotDetails) => void
}

export const PlotDetailsTab: FC<PlotDetailsTabProps> = ({
  project,
  onUpdatePlotDetails,
}) => {
  const plot = project.plotDetails || {}

  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  useModalScrollLock(showEditModal)

  // Document Preview & Delete Confirmation State
  const [previewAttachment, setPreviewAttachment] = useState<SiteAttachment | null>(null)
  const [attachmentToDelete, setAttachmentToDelete] = useState<SiteAttachment | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form State
  const [area, setArea] = useState<number | ''>(plot.area ?? (plot.areaSqFt ?? ''))
  const [unit, setUnit] = useState<'sq. ft.' | 'sq. m.'>(plot.unit || 'sq. ft.')
  const [length, setLength] = useState<number | ''>(plot.length ?? '')
  const [width, setWidth] = useState<number | ''>(plot.width ?? '')
  const [shape, setShape] = useState<PlotDetails['shape']>(plot.shape || '')
  const [facing, setFacing] = useState<PlotDetails['facing']>(plot.facing || '')
  const [roadFacingSide, setRoadFacingSide] = useState(plot.roadFacingSide || '')
  const [roadAccessType, setRoadAccessType] = useState(plot.roadAccessType || '')

  // Setbacks
  const [frontSetback, setFrontSetback] = useState(plot.frontSetback || '')
  const [sideSetbacks, setSideSetbacks] = useState(plot.sideSetbacks || '')
  const [rearSetback, setRearSetback] = useState(plot.rearSetback || '')

  // Site Profile
  const [landType, setLandType] = useState<PlotDetails['landType']>(plot.landType || '')
  const [ownershipStatus, setOwnershipStatus] = useState<PlotDetails['ownershipStatus']>(plot.ownershipStatus || '')
  const [terrain, setTerrain] = useState<PlotDetails['terrain']>(plot.terrain || '')
  const [drainage, setDrainage] = useState<PlotDetails['drainage']>(plot.drainage || '')
  const [soilInfo, setSoilInfo] = useState<PlotDetails['soilInfo']>(plot.soilInfo || '')
  const [soilNotes, setSoilNotes] = useState(plot.soilNotes || '')

  // Utilities
  const [waterAvailability, setWaterAvailability] = useState<PlotDetails['waterAvailability']>(plot.waterAvailability || '')
  const [electricityAvailability, setElectricityAvailability] = useState<PlotDetails['electricityAvailability']>(plot.electricityAvailability || '')

  // Attachments in edit state
  const [attachments, setAttachments] = useState<SiteAttachment[]>(plot.attachments || [])

  const openEditModal = () => {
    setArea(plot.area ?? (plot.areaSqFt ?? ''))
    setUnit(plot.unit || 'sq. ft.')
    setLength(plot.length ?? '')
    setWidth(plot.width ?? '')
    setShape(plot.shape || '')
    setFacing(plot.facing || '')
    setRoadFacingSide(plot.roadFacingSide || '')
    setRoadAccessType(plot.roadAccessType || '')
    setFrontSetback(plot.frontSetback || '')
    setSideSetbacks(plot.sideSetbacks || '')
    setRearSetback(plot.rearSetback || '')
    setLandType(plot.landType || '')
    setOwnershipStatus(plot.ownershipStatus || '')
    setTerrain(plot.terrain || '')
    setDrainage(plot.drainage || '')
    setSoilInfo(plot.soilInfo || '')
    setSoilNotes(plot.soilNotes || '')
    setWaterAvailability(plot.waterAvailability || '')
    setElectricityAvailability(plot.electricityAvailability || '')
    setAttachments(plot.attachments || [])
    setUploadError(null)
    setShowEditModal(true)
  }

  const isFormDirty = () => {
    return (
      area !== (plot.area ?? (plot.areaSqFt ?? '')) ||
      unit !== (plot.unit || 'sq. ft.') ||
      length !== (plot.length ?? '') ||
      width !== (plot.width ?? '') ||
      shape !== (plot.shape || '') ||
      facing !== (plot.facing || '') ||
      roadFacingSide !== (plot.roadFacingSide || '') ||
      roadAccessType !== (plot.roadAccessType || '') ||
      frontSetback !== (plot.frontSetback || '') ||
      sideSetbacks !== (plot.sideSetbacks || '') ||
      rearSetback !== (plot.rearSetback || '') ||
      landType !== (plot.landType || '') ||
      ownershipStatus !== (plot.ownershipStatus || '') ||
      terrain !== (plot.terrain || '') ||
      drainage !== (plot.drainage || '') ||
      soilInfo !== (plot.soilInfo || '') ||
      soilNotes !== (plot.soilNotes || '') ||
      waterAvailability !== (plot.waterAvailability || '') ||
      electricityAvailability !== (plot.electricityAvailability || '') ||
      attachments.length !== (plot.attachments || []).length
    )
  }

  const handleCloseModal = () => {
    if (isFormDirty()) {
      setShowDiscardConfirm(true)
    } else {
      setShowEditModal(false)
    }
  }

  const handleConfirmDiscard = () => {
    setShowDiscardConfirm(false)
    setShowEditModal(false)
  }

  // File Upload Handler (IndexedDB)
  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadError(null)
    setIsUploading(true)

    try {
      const saved = await saveDocument(project.id, file)
      const updatedAttachments = [...attachments, saved]
      setAttachments(updatedAttachments)

      // Also persist directly if outside edit modal
      if (!showEditModal && onUpdatePlotDetails) {
        onUpdatePlotDetails({
          ...plot,
          attachments: updatedAttachments,
        })
      }
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload document.')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleConfirmDeleteAttachment = async () => {
    if (!attachmentToDelete) return

    const id = attachmentToDelete.id
    try {
      await deleteStoredDocument(id)

      const updated = (plot.attachments || []).filter((a) => a.id !== id)
      setAttachments(updated)

      if (onUpdatePlotDetails) {
        onUpdatePlotDetails({
          ...plot,
          attachments: updated,
        })
      }
      setAttachmentToDelete(null)
    } catch (err: any) {
      setUploadError(err.message || 'Failed to remove document file from storage. Document metadata has been retained.')
      setAttachmentToDelete(null)
    }
  }

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!onUpdatePlotDetails) return

    const numArea = area !== '' && Number(area) > 0 ? Number(area) : undefined
    const numLength = length !== '' ? Number(length) : undefined
    const numWidth = width !== '' ? Number(width) : undefined

    const updatedPlot: PlotDetails = {
      ...plot,
      area: numArea,
      areaSqFt: numArea ? (unit === 'sq. ft.' ? numArea : Math.round(numArea * 10.7639)) : undefined,
      unit,
      length: numLength,
      width: numWidth,
      shape,
      facing,
      roadFacingSide: roadFacingSide.trim(),
      roadAccessType: roadAccessType.trim(),
      frontSetback: frontSetback.trim(),
      sideSetbacks: sideSetbacks.trim(),
      rearSetback: rearSetback.trim(),
      landType,
      ownershipStatus,
      terrain,
      drainage,
      soilInfo,
      soilNotes: soilNotes.trim(),
      waterAvailability,
      electricityAvailability,
      attachments,
    }

    onUpdatePlotDetails(updatedPlot)
    setShowEditModal(false)
  }

  // Calculated dimension and area strings using shared formatting
  const dimensionsDisplay = formatDimensionsDisplay(plot.length, plot.width, 'ft')
  const areaDisplay = formatPlotAreaDisplay(plot.area, plot.unit)

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Hidden real file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,application/pdf,image/*"
        className="hidden"
      />

      {/* Top Banner & Edit Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Disclaimer Banner */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F6E7DF]/70 border border-[#F6E7DF] flex items-start gap-3 text-xs sm:text-[13px] text-[#A94A2B] flex-1">
          <ShieldCheck className="w-5 h-5 shrink-0 text-[#C65D36] mt-0.5" />
          <p className="leading-relaxed">
            <strong>Site & Boundary Notice:</strong> OLTREX assists in architectural planning and data organization.
            We do not verify legal land ownership title, geotechnical soil suitability, or statutory municipal construction feasibility.
          </p>
        </div>

        {onUpdatePlotDetails && (
          <button
            type="button"
            onClick={openEditModal}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] sm:min-h-0 text-xs sm:text-[13px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Plot Details</span>
          </button>
        )}
      </div>

      {/* Grid: Dimensions & Boundary Setbacks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
        {/* Left Card: Dimensions & Orientation */}
        <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 shadow-xs space-y-5 sm:space-y-6">
          <div className="border-b border-[#E5DDD5] pb-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
                Parcel Geometry
              </span>
              <h3 className="text-base sm:text-lg font-bold text-[#24211F]">
                Dimensions, Area & Solar Orientation
              </h3>
            </div>
            <InfoButton guidance={PLANNING_GUIDANCE.plotDimensions} align="right" />
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 sm:gap-3.5 text-xs">
            <div className="p-3 sm:p-3.5 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#716A64] uppercase text-[11px] font-semibold tracking-wider">Total Land Area</span>
                <InfoButton guidance={PLANNING_GUIDANCE.plotArea} />
              </div>
              <span className="font-extrabold text-[#24211F] text-sm sm:text-base block mt-1 truncate">
                {areaDisplay}
              </span>
            </div>

            <div className="p-3 sm:p-3.5 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#716A64] uppercase text-[11px] font-semibold tracking-wider">Plot Shape</span>
                <InfoButton guidance={PLANNING_GUIDANCE.plotShape} />
              </div>
              <span className="font-bold text-[#24211F] text-sm block mt-1 truncate">{plot.shape || 'Not specified'}</span>
            </div>

            <div className="p-3 sm:p-3.5 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#716A64] uppercase text-[11px] font-semibold tracking-wider">Primary Facing</span>
                <InfoButton guidance={PLANNING_GUIDANCE.plotFacing} />
              </div>
              <span className="font-bold text-[#C65D36] text-sm block mt-1 truncate">
                {plot.facing ? `${plot.facing} Orientation` : 'Not specified'}
              </span>
            </div>

            <div className="p-3 sm:p-3.5 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#716A64] uppercase text-[11px] font-semibold tracking-wider">Dimensions</span>
                <InfoButton guidance={PLANNING_GUIDANCE.plotDimensions} />
              </div>
              <span className="font-bold text-[#24211F] text-sm block mt-1 truncate">
                {dimensionsDisplay}
              </span>
            </div>
          </div>

          {/* Road Access */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-[#716A64] font-semibold">Road Access & Frontage</span>
              <InfoButton guidance={PLANNING_GUIDANCE.roadAccess} />
            </div>
            <p className="font-semibold text-[#24211F] text-sm">
              {plot.roadFacingSide || plot.roadAccessType ? (
                <>Facing <strong className="text-[#C65D36]">{plot.roadFacingSide || 'Primary'}</strong> — {plot.roadAccessType || 'Standard access'}</>
              ) : (
                'Not specified'
              )}
            </p>
          </div>

          {/* Setbacks Visual List */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#F6F3EE]/80 border border-[#E5DDD5] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#24211F] uppercase tracking-wider">Statutory Buffer Setbacks</span>
              <InfoButton guidance={PLANNING_GUIDANCE.setbacks} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-white p-3 rounded-xl border border-[#E5DDD5]">
                <span className="text-[10px] text-[#716A64] font-bold uppercase block">Front</span>
                <span className="font-extrabold text-[#24211F] text-sm mt-0.5 block">{plot.frontSetback || 'Not specified'}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-[#E5DDD5]">
                <span className="text-[10px] text-[#716A64] font-bold uppercase block">Sides</span>
                <span className="font-extrabold text-[#24211F] text-sm mt-0.5 block">{plot.sideSetbacks || 'Not specified'}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-[#E5DDD5]">
                <span className="text-[10px] text-[#716A64] font-bold uppercase block">Rear</span>
                <span className="font-extrabold text-[#24211F] text-sm mt-0.5 block">{plot.rearSetback || 'Not specified'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Land Ownership, Soil & Terrain */}
        <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 shadow-xs space-y-5 sm:space-y-6">
          <div className="border-b border-[#E5DDD5] pb-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
                Site Profile
              </span>
              <h3 className="text-base sm:text-lg font-bold text-[#24211F]">
                Land Classification & Geotechnical Conditions
              </h3>
            </div>
            <InfoButton guidance={PLANNING_GUIDANCE.landClassification} align="right" />
          </div>

          <div className="space-y-3 text-xs sm:text-[13px]">
            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1 sm:gap-3 p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
              <div className="flex items-center gap-1.5">
                <span className="text-[#716A64] font-medium">Zoning & Classification</span>
                <InfoButton guidance={PLANNING_GUIDANCE.landClassification} />
              </div>
              <span className="font-bold text-[#24211F] min-[380px]:text-right">{plot.landType || 'Not specified'}</span>
            </div>

            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1 sm:gap-3 p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
              <div className="flex items-center gap-1.5">
                <span className="text-[#716A64] font-medium">Title & Ownership Status</span>
                <InfoButton guidance={PLANNING_GUIDANCE.ownershipStatus} />
              </div>
              <span className="font-bold text-[#24211F] min-[380px]:text-right">{plot.ownershipStatus || 'Not specified'}</span>
            </div>

            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1 sm:gap-3 p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
              <div className="flex items-center gap-1.5">
                <span className="text-[#716A64] font-medium">Topography & Gradient</span>
                <InfoButton guidance={PLANNING_GUIDANCE.topography} />
              </div>
              <span className="font-bold text-[#24211F] min-[380px]:text-right">{plot.terrain || 'Not specified'}</span>
            </div>

            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1 sm:gap-3 p-3 sm:p-3.5 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5]">
              <div className="flex items-center gap-1.5">
                <span className="text-[#716A64] font-medium">Drainage & Runoff</span>
                <InfoButton guidance={PLANNING_GUIDANCE.drainage} />
              </div>
              <span className="font-bold text-[#24211F] min-[380px]:text-right">{plot.drainage || 'Not specified'}</span>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#716A64]">Soil Investigation Status</span>
                <InfoButton guidance={PLANNING_GUIDANCE.soilInvestigation} />
              </div>
              <p className="font-semibold text-[#24211F] leading-relaxed text-xs sm:text-[13px]">
                {plot.soilInfo ? `${plot.soilInfo}${plot.soilNotes ? ` — ${plot.soilNotes}` : ''}` : 'Not specified'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Utilities Infrastructure & Readiness Card */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-5">
        <div className="border-b border-[#E5DDD5] pb-3.5 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
              Grid & Service Connections
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#24211F]">
              Utilities Infrastructure
            </h3>
          </div>
          <InfoButton guidance={PLANNING_GUIDANCE.waterSource} align="right" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 text-xs sm:text-[13px]">
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] flex items-start gap-3 sm:gap-3.5">
            <Droplets className="w-5 h-5 text-[#C65D36] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#24211F] text-sm">Water Source</span>
                <InfoButton guidance={PLANNING_GUIDANCE.waterSource} />
              </div>
              <p className="text-xs sm:text-[13px] text-[#716A64] mt-0.5">{plot.waterAvailability || 'Not specified'}</p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] flex items-start gap-3 sm:gap-3.5">
            <Zap className="w-5 h-5 text-[#C65D36] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#24211F] text-sm">Power Grid</span>
                <InfoButton guidance={PLANNING_GUIDANCE.powerGrid} />
              </div>
              <p className="text-xs sm:text-[13px] text-[#716A64] mt-0.5">{plot.electricityAvailability || 'Not specified'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Survey Documents & Genuine Uploads Section */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 shadow-xs space-y-5">
        <div className="border-b border-[#E5DDD5] pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <div className="min-w-0">
              <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
                Site Plans & Topographical Surveys
              </span>
              <h3 className="text-base sm:text-lg font-bold text-[#24211F]">
                Verified Attachments & Local Document Storage ({(plot.attachments || []).length})
              </h3>
            </div>
            <InfoButton guidance={PLANNING_GUIDANCE.siteDocuments} align="right" />
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-[13px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-60 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isUploading ? 'Storing File...' : 'Attach Real Document'}</span>
          </button>
        </div>

        {uploadError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {(plot.attachments || []).length === 0 ? (
          <div className="p-6 sm:p-8 text-center border border-dashed border-[#E5DDD5] rounded-xl text-xs sm:text-sm text-[#716A64] space-y-1">
            <p className="font-semibold text-[#24211F]">No documents attached yet.</p>
            <p>Upload site survey drawings, title documents, or soil test reports (PDF, PNG, JPG, up to 20 MB). Files are stored locally on this machine.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {plot.attachments!.map((att) => (
              <div
                key={att.id}
                className="p-4 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] flex items-center justify-between gap-3 text-xs sm:text-[13px] group"
              >
                <div className="flex items-center gap-3 truncate flex-1 min-w-0">
                  <FileText className="w-5 h-5 text-[#C65D36] shrink-0" />
                  <div className="truncate">
                    <span className="font-bold text-[#24211F] block truncate text-sm">{att.name}</span>
                    <span className="text-xs text-[#716A64] font-mono">{att.size} • Uploaded {att.uploadedAt}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewAttachment(att)}
                    className="p-2 text-[#716A64] hover:text-[#C65D36] hover:bg-white rounded-lg transition-colors cursor-pointer"
                    title="Preview document"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadDocument(att.id, att.name)}
                    className="p-2 text-[#716A64] hover:text-[#C65D36] hover:bg-white rounded-lg transition-colors cursor-pointer"
                    title="Download document"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttachmentToDelete(att)}
                    className="p-2 text-neutral-400 hover:text-red-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                    title="Remove document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Plot Details Edit Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 overscroll-contain"
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-2xl w-full shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0 flex items-center justify-between">
              <div>
                <h4 className="text-base sm:text-lg font-bold text-[#24211F]">Edit Plot & Boundary Details</h4>
                <p className="text-xs text-[#716A64] mt-0.5">
                  Update land geometry, orientation, buffer setbacks, and geotechnical conditions.
                </p>
              </div>
            </div>

            {/* Modal Body with internal scrolling */}
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs overscroll-contain">
              {/* Parcel Geometry */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#C65D36] uppercase tracking-wider text-[11px] block">
                    Parcel Geometry & Dimensions
                  </span>
                  <InfoButton guidance={PLANNING_GUIDANCE.plotDimensions} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">
                        Total Land Area <span className="text-[#716A64] font-normal">(optional)</span>
                      </label>
                      <InfoButton guidance={PLANNING_GUIDANCE.plotArea} />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={area}
                        onChange={(e) => setArea(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="Leave blank if unknown"
                        className="min-w-0 flex-1 px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                      />
                      <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value as 'sq. ft.' | 'sq. m.')}
                        className="px-2.5 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F] font-semibold shrink-0"
                      >
                        <option value="sq. ft.">sq. ft.</option>
                        <option value="sq. m.">sq. m.</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">
                      Length ({unit === 'sq. ft.' ? 'ft' : 'm'})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={length}
                      onChange={(e) => setLength(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 60"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">
                      Width ({unit === 'sq. ft.' ? 'ft' : 'm'})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={width}
                      onChange={(e) => setWidth(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 40"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Plot Shape</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.plotShape} />
                    </div>
                    <select
                      value={shape}
                      onChange={(e) => setShape(e.target.value as PlotDetails['shape'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select plot shape</option>
                      <option value="Rectangular">Rectangular</option>
                      <option value="Square">Square</option>
                      <option value="Corner Plot">Corner Plot</option>
                      <option value="Irregular">Irregular</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Primary Facing</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.plotFacing} />
                    </div>
                    <select
                      value={facing}
                      onChange={(e) => setFacing(e.target.value as PlotDetails['facing'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select facing direction</option>
                      <option value="North">North</option>
                      <option value="North-East">North-East</option>
                      <option value="East">East</option>
                      <option value="South-East">South-East</option>
                      <option value="South">South</option>
                      <option value="South-West">South-West</option>
                      <option value="West">West</option>
                      <option value="North-West">North-West</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Road Facing Side</label>
                    <input
                      type="text"
                      value={roadFacingSide}
                      onChange={(e) => setRoadFacingSide(e.target.value)}
                      placeholder="e.g. East or Front & Left Corner"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Road Access Type</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.roadAccess} />
                    </div>
                    <input
                      type="text"
                      value={roadAccessType}
                      onChange={(e) => setRoadAccessType(e.target.value)}
                      placeholder="e.g. 12m Wide Sector Asphalt Road"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>
              </div>

              {/* Setbacks */}
              <div className="space-y-3 pt-3 border-t border-[#E5DDD5]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#C65D36] uppercase tracking-wider text-[11px] block">
                    Statutory Buffer Setbacks
                  </span>
                  <InfoButton guidance={PLANNING_GUIDANCE.setbacks} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Front Setback</label>
                    <input
                      type="text"
                      value={frontSetback}
                      onChange={(e) => setFrontSetback(e.target.value)}
                      placeholder="e.g. 15 ft / 4.5m"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Side Setbacks</label>
                    <input
                      type="text"
                      value={sideSetbacks}
                      onChange={(e) => setSideSetbacks(e.target.value)}
                      placeholder="e.g. 5 ft Left / 8 ft Right"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#24211F] mb-1">Rear Setback</label>
                    <input
                      type="text"
                      value={rearSetback}
                      onChange={(e) => setRearSetback(e.target.value)}
                      placeholder="e.g. 10 ft / 3m"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>
              </div>

              {/* Site Profile & Classification */}
              <div className="space-y-3 pt-3 border-t border-[#E5DDD5]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#C65D36] uppercase tracking-wider text-[11px] block">
                    Site Profile & Geotechnical Conditions
                  </span>
                  <InfoButton guidance={PLANNING_GUIDANCE.soilInvestigation} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Zoning & Land Type</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.landClassification} />
                    </div>
                    <select
                      value={landType}
                      onChange={(e) => setLandType(e.target.value as PlotDetails['landType'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select zoning classification</option>
                      <option value="Residential">Residential</option>
                      <option value="Agricultural">Agricultural</option>
                      <option value="Mixed-Use">Mixed-Use</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Other">Other</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Title & Ownership</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.ownershipStatus} />
                    </div>
                    <select
                      value={ownershipStatus}
                      onChange={(e) => setOwnershipStatus(e.target.value as PlotDetails['ownershipStatus'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select ownership status</option>
                      <option value="Owned">Owned (Clear Freehold)</option>
                      <option value="Leased">Leased</option>
                      <option value="In Process of Purchase">In Process of Purchase</option>
                      <option value="Not Acquired Yet">Not Acquired Yet</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Topography & Terrain</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.topography} />
                    </div>
                    <select
                      value={terrain}
                      onChange={(e) => setTerrain(e.target.value as PlotDetails['terrain'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select terrain</option>
                      <option value="Flat / Level">Flat / Level</option>
                      <option value="Gently Sloped">Gently Sloped</option>
                      <option value="Steep Hillside">Steep Hillside</option>
                      <option value="Uneven / Contoured">Uneven / Contoured</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Drainage Condition</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.drainage} />
                    </div>
                    <select
                      value={drainage}
                      onChange={(e) => setDrainage(e.target.value as PlotDetails['drainage'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select drainage status</option>
                      <option value="Well-drained">Well-drained</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Prone to Waterlogging">Prone to Waterlogging</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Soil Investigation</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.soilInvestigation} />
                    </div>
                    <select
                      value={soilInfo}
                      onChange={(e) => setSoilInfo(e.target.value as PlotDetails['soilInfo'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select soil report status</option>
                      <option value="Known">Known</option>
                      <option value="Assessment Report Available">Assessment Report Available</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Soil Classification / Notes</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.soilNotes} />
                    </div>
                    <input
                      type="text"
                      value={soilNotes}
                      onChange={(e) => setSoilNotes(e.target.value)}
                      placeholder="e.g. Red Sandy Loam, SBC ~ 180 kN/sq.m"
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>
              </div>

              {/* Grid & Utilities */}
              <div className="space-y-3 pt-3 border-t border-[#E5DDD5]">
                <span className="font-bold text-[#C65D36] uppercase tracking-wider text-[11px] block">
                  Grid & Service Connections
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Water Source</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.waterSource} />
                    </div>
                    <select
                      value={waterAvailability}
                      onChange={(e) => setWaterAvailability(e.target.value as PlotDetails['waterAvailability'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select water availability</option>
                      <option value="Municipal Connection Available">Municipal Connection Available</option>
                      <option value="Borewell on Site">Borewell on Site</option>
                      <option value="Water Tanker Required">Water Tanker Required</option>
                      <option value="Connection Pending">Connection Pending</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#24211F]">Power Grid Connection</label>
                      <InfoButton guidance={PLANNING_GUIDANCE.powerGrid} />
                    </div>
                    <select
                      value={electricityAvailability}
                      onChange={(e) => setElectricityAvailability(e.target.value as PlotDetails['electricityAvailability'])}
                      className="w-full px-3 py-2 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                    >
                      <option value="">Select power availability</option>
                      <option value="3-Phase Grid Connected">3-Phase Grid Connected</option>
                      <option value="Single-Phase Grid Connected">Single-Phase Grid Connected</option>
                      <option value="Nearby Transformer / Pole">Nearby Transformer / Pole</option>
                      <option value="Off-Grid / Solar Required">Off-Grid / Solar Required</option>
                      <option value="Pending Connection">Pending Connection</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Modal Buttons inside scrollable/sticky footer */}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  Save Plot Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Confirmation Modal */}
      <ConfirmModal
        isOpen={showDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified plot and boundary details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowDiscardConfirm(false)}
      />

      {/* Document Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={attachmentToDelete !== null}
        title="Remove Document?"
        message={`Are you sure you want to remove "${attachmentToDelete?.name}"? The local file will be permanently removed.`}
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteAttachment}
        onCancel={() => setAttachmentToDelete(null)}
      />

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  )
}
