import { useState, useRef } from 'react'
import type { FC, FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Upload,
  ShieldCheck,
  FileText,
  Edit2,
  Eye,
  Download,
  AlertCircle
} from 'lucide-react'
import type {
  HouseType,
  ArchitecturalStyle,
  Project,
  PlotDetails,
  FloorConfig,
  RoomType,
  RoomItem,
  SiteAttachment
} from '../../types/project'
import {
  getAllCountries,
  getStatesForCountry,
  getCitiesForState,
  getCountryName,
  getStateName,
  getPostalLabel,
  validatePostalCode,
  formatAddress,
  SUPPORTED_CURRENCIES
} from '../../data/addressHelper'
import { DEFAULT_BUDGET_CATEGORIES } from '../../data/budgetCategories'
import { SearchableSelect } from '../common/SearchableSelect'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'
import { InfoButton } from '../common/InfoButton'
import { PLANNING_GUIDANCE } from '../../data/planningGuidance'
import { ConfirmModal } from '../common/ConfirmModal'
import { DocumentPreviewModal } from '../common/DocumentPreviewModal'
import {
  saveDocument,
  validateFile,
  downloadDocument,
  deleteStoredDocument,
  deleteProjectDocuments
} from '../../services/documentStorage'
import { generateProjectUuid } from '../../services/projectStorageSync'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { calculateBuildingProgram } from '../../utils/roomCalculations'
import { formatPlotAreaDisplay, formatDimensionsDisplay } from '../../utils/projectFormatting'
import { hasUnsavedProjectChanges } from '../../utils/projectChangeDetection'

interface CreateProjectWizardProps {
  onCancel: () => void
  onProjectCreated: (project: Project) => void | Promise<void>
  initialProject?: Project | null
}

const HOUSE_TYPES: { type: HouseType; tag: string }[] = [
  { type: 'Detached single-family house', tag: 'Private' },
  { type: 'Bungalow', tag: 'Spacious' },
  { type: 'Courtyard house', tag: 'Heritage' },
  { type: 'Duplex', tag: 'Multi-level' },
  { type: 'Townhouse / row house', tag: 'Urban' },
  { type: 'Semi-detached house', tag: 'Semi-private' },
  { type: 'Multi-generational house', tag: 'Family' },
  { type: 'Compact home', tag: 'Efficient' },
]

const ARCHITECTURAL_STYLES: ArchitecturalStyle[] = [
  'Modern minimalist',
  'Contemporary',
  'Traditional',
  'Scandinavian',
  'Industrial',
  'Mediterranean',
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

const ROOM_TYPE_OPTIONS: RoomType[] = [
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

export const CreateProjectWizard: FC<CreateProjectWizardProps> = ({
  onCancel,
  onProjectCreated,
  initialProject,
}) => {
  const isEditing = Boolean(initialProject)
  const [currentStep, setCurrentStep] = useState<number>(1)
  const totalSteps = 4
  const formRef = useRef<HTMLDivElement>(null)

  // STEP 1: IDENTITY & STRUCTURED ADDRESS
  const [name, setName] = useState(initialProject?.name || '')
  const [clientName, setClientName] = useState(initialProject?.clientName || '')
  const [description, setDescription] = useState(initialProject?.description || '')
  const [countryCode, setCountryCode] = useState(initialProject?.address?.countryCode || '')
  const [countryName, setCountryName] = useState(initialProject?.address?.countryName || '')
  const [stateCode, setStateCode] = useState(initialProject?.address?.stateCode || '')
  const [stateName, setStateName] = useState(initialProject?.address?.stateName || '')
  const [city, setCity] = useState(initialProject?.address?.city || '')
  const [isManualCity, setIsManualCity] = useState(false)
  const [locality, setLocality] = useState(initialProject?.address?.locality || '')
  const [streetAddress, setStreetAddress] = useState(initialProject?.address?.streetAddress || '')
  const [postalCode, setPostalCode] = useState(initialProject?.address?.postalCode || '')

  // STEP 2: PLOT & SITE DETAILS
  const [plotArea, setPlotArea] = useState<number | ''>(
    initialProject ? (initialProject.plotDetails?.area || initialProject.plotDetails?.areaSqFt || '') : ''
  )
  const [plotUnit, setPlotUnit] = useState<'sq. ft.' | 'sq. m.'>(
    initialProject?.plotDetails?.unit || 'sq. ft.'
  )
  const [plotLength, setPlotLength] = useState<number | ''>(
    initialProject?.plotDetails?.length ?? ''
  )
  const [plotWidth, setPlotWidth] = useState<number | ''>(
    initialProject?.plotDetails?.width ?? ''
  )
  const [plotShape, setPlotShape] = useState<PlotDetails['shape'] | ''>(
    initialProject?.plotDetails?.shape || ''
  )
  const [facing, setFacing] = useState<PlotDetails['facing'] | ''>(
    initialProject?.plotDetails?.facing || ''
  )
  const [roadFacingSide, setRoadFacingSide] = useState(
    initialProject?.plotDetails?.roadFacingSide || ''
  )
  const [roadAccessType, setRoadAccessType] = useState(
    initialProject?.plotDetails?.roadAccessType || ''
  )
  const [landType, setLandType] = useState<PlotDetails['landType'] | ''>(
    initialProject?.plotDetails?.landType || ''
  )
  const [ownershipStatus, setOwnershipStatus] = useState<PlotDetails['ownershipStatus'] | ''>(
    initialProject?.plotDetails?.ownershipStatus || ''
  )
  const [terrain, setTerrain] = useState<PlotDetails['terrain'] | ''>(
    initialProject?.plotDetails?.terrain || ''
  )
  const [soilInfo, setSoilInfo] = useState<PlotDetails['soilInfo'] | ''>(
    initialProject?.plotDetails?.soilInfo || ''
  )
  const [soilNotes, setSoilNotes] = useState(
    initialProject?.plotDetails?.soilNotes || ''
  )
  const [drainage, setDrainage] = useState<PlotDetails['drainage'] | ''>(
    initialProject?.plotDetails?.drainage || ''
  )
  const [waterAvailability, setWaterAvailability] = useState<PlotDetails['waterAvailability'] | ''>(
    initialProject?.plotDetails?.waterAvailability || ''
  )
  const [electricityAvailability, setElectricityAvailability] = useState<PlotDetails['electricityAvailability'] | ''>(
    initialProject?.plotDetails?.electricityAvailability || ''
  )
  const [attachments, setAttachments] = useState<SiteAttachment[]>(
    initialProject?.plotDetails?.attachments || []
  )

  // STEP 3: HOUSE CONFIGURATION & ROOM PLANNING
  const [houseType, setHouseType] = useState<HouseType | ''>(
    initialProject?.houseType || ''
  )
  const [architecturalStyle, setArchitecturalStyle] = useState<ArchitecturalStyle | ''>(
    initialProject?.architecturalStyle || ''
  )

  // Floor-by-floor configuration
  const [floors, setFloors] = useState<FloorConfig[]>(
    initialProject?.floorsConfig || []
  )

  // New room modal / inline addition state
  const [activeFloorIndex, setActiveFloorIndex] = useState<number>(0)
  const [newRoomType, setNewRoomType] = useState<RoomType | ''>('')
  const [newRoomName, setNewRoomName] = useState('')
  const [newRoomLength, setNewRoomLength] = useState<number | ''>('')
  const [newRoomWidth, setNewRoomWidth] = useState<number | ''>('')
  const [newRoomQuantity, setNewRoomQuantity] = useState<number>(1)
  const [editingRoom, setEditingRoom] = useState<{ floorIdx: number; room: RoomItem } | null>(null)

  // STEP 4: REVIEW & TARGET BUDGET
  const [targetBudget, setTargetBudget] = useState<number | ''>(
    initialProject ? (initialProject.targetBudget || initialProject.budget || '') : ''
  )
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>(
    initialProject?.currency?.code || 'INR'
  )

  // Permanent project UUID for this wizard session (retained across all steps and retries)
  const [sessionProjectId] = useState<string>(() =>
    initialProject ? initialProject.id : generateProjectUuid()
  )
  const projectIdRef = useRef<string>(sessionProjectId)

  // Modals & Protection State
  const [showDiscardModal, setShowDiscardModal] = useState(false)
  const [floorToDelete, setFloorToDelete] = useState<number | null>(null)
  const [roomToDelete, setRoomToDelete] = useState<{ floorIdx: number; roomId: string } | null>(null)
  const [attachmentToDelete, setAttachmentToDelete] = useState<SiteAttachment | null>(null)
  const [previewAttachment, setPreviewAttachment] = useState<SiteAttachment | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useModalScrollLock(Boolean(editingRoom))

  // Validation errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Country, State, City options
  const countryOptions = getAllCountries().map((c) => ({
    value: c.code,
    label: `${c.flag ? c.flag + ' ' : ''}${c.name}`,
    sub: c.code,
  }))

  const stateOptions = countryCode ? getStatesForCountry(countryCode).map((s) => ({
    value: s.code,
    label: s.name,
    sub: s.code,
  })) : []

  const cityOptions = (countryCode && stateCode) ? getCitiesForState(countryCode, stateCode).map((c) => ({
    value: c.name,
    label: c.name,
  })) : []

  // Auto-calculate plot area when length & width entered
  const handleDimensionChange = (len: number | '', wid: number | '') => {
    setPlotLength(len)
    setPlotWidth(wid)
    if (typeof len === 'number' && len > 0 && typeof wid === 'number' && wid > 0) {
      setPlotArea(Math.round(len * wid))
    }
  }

  // Country selection change
  const handleCountryChange = (newCode: string) => {
    setCountryCode(newCode)
    setCountryName(getCountryName(newCode))
    setStateCode('')
    setStateName('')
    setCity('')
    setIsManualCity(false)
    if (errors.countryCode) setErrors((prev) => ({ ...prev, countryCode: '' }))
    if (errors.stateName) setErrors((prev) => ({ ...prev, stateName: '' }))
    if (errors.city) setErrors((prev) => ({ ...prev, city: '' }))
  }

  // State selection change
  const handleStateChange = (newCode: string) => {
    setStateCode(newCode)
    setStateName(getStateName(countryCode, newCode))
    setCity('')
    setIsManualCity(false)
    if (errors.stateName) setErrors((prev) => ({ ...prev, stateName: '' }))
    if (errors.city) setErrors((prev) => ({ ...prev, city: '' }))
  }

  // Floor management
  const handleAddFloor = () => {
    const floorNumber = floors.length + 1
    const newFloor: FloorConfig = {
      id: `fl-${Date.now()}`,
      floorKey: `level-${floorNumber}`,
      name: floorNumber === 1 ? 'Ground Floor' : floorNumber === 2 ? 'First Floor' : `Upper Level ${floorNumber - 1}`,
      rooms: [],
    }
    const updatedFloors = [...floors, newFloor]
    setFloors(updatedFloors)
    setActiveFloorIndex(updatedFloors.length - 1)
  }

  const handleRemoveFloor = (index: number) => {
    if (floors.length <= 1) {
      setFloors([])
      setActiveFloorIndex(0)
      return
    }
    const updated = floors.filter((_, idx) => idx !== index)
    setFloors(updated)
    if (activeFloorIndex >= updated.length) {
      setActiveFloorIndex(updated.length - 1)
    }
  }

  const handleFloorNameChange = (index: number, newName: string) => {
    const updated = [...floors]
    updated[index].name = newName
    setFloors(updated)
  }

  // Room management
  const handleAddRoomToFloor = (floorIdx: number) => {
    if (!newRoomType) return
    const customTitle = newRoomName.trim() || newRoomType
    const newRoom: RoomItem = {
      id: `rm-${Date.now()}`,
      type: newRoomType,
      customName: customTitle,
      quantity: Math.max(1, newRoomQuantity || 1),
      lengthFt: typeof newRoomLength === 'number' ? newRoomLength : undefined,
      widthFt: typeof newRoomWidth === 'number' ? newRoomWidth : undefined,
    }

    const updated = [...floors]
    updated[floorIdx].rooms.push(newRoom)
    setFloors(updated)
    setNewRoomName('')
    setNewRoomLength('')
    setNewRoomWidth('')
    setNewRoomType('')
    setNewRoomQuantity(1)
  }

  const handleRemoveRoom = (floorIdx: number, roomId: string) => {
    const updated = [...floors]
    updated[floorIdx].rooms = updated[floorIdx].rooms.filter((r) => r.id !== roomId)
    setFloors(updated)
  }

  const handleUpdateRoom = (e: FormEvent) => {
    e.preventDefault()
    if (!editingRoom) return
    const updated = [...floors]
    const fIdx = editingRoom.floorIdx
    updated[fIdx].rooms = updated[fIdx].rooms.map((r) =>
      r.id === editingRoom.room.id ? editingRoom.room : r
    )
    setFloors(updated)
    setEditingRoom(null)
  }

  // Document Upload & Storage handling
  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadError(null)
    const validation = validateFile(file)
    if (!validation.isValid) {
      setUploadError(validation.error || 'Invalid file format or size')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    try {
      setIsUploading(true)
      const targetProjectId = initialProject ? initialProject.id : projectIdRef.current
      const savedDoc = await saveDocument(targetProjectId, file, { deferCloudUpload: true })
      setAttachments((prev) => [...prev, savedDoc])
    } catch (err: any) {
      console.error('Failed to store document in IndexedDB:', err)
      setUploadError(err.message || 'Failed to save document to local storage.')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDownloadAttachment = async (att: SiteAttachment) => {
    const ok = await downloadDocument(att.id, att.name, att.storagePath)
    if (!ok) {
      alert('Could not download file. Local binary data may not be available.')
    }
  }

  const handleConfirmDeleteAttachment = async () => {
    if (!attachmentToDelete) return
    try {
      await deleteStoredDocument(attachmentToDelete.id)
      setAttachments((prev) => prev.filter((a) => a.id !== attachmentToDelete.id))
      setAttachmentToDelete(null)
    } catch (err: any) {
      console.error('Failed to delete file from local storage:', err)
      setUploadError(err.message || 'Failed to remove file from local storage. Document metadata was kept intact.')
      setAttachmentToDelete(null)
    }
  }

  // Compute room statistics using shared function
  const buildingProgram = calculateBuildingProgram(floors)
  const totalFloorsCount = buildingProgram.totalFloors
  const totalRooms = buildingProgram.totalRooms
  const totalBedrooms = buildingProgram.totalBedrooms
  const totalBathrooms = buildingProgram.totalBathrooms

  // Step validation
  const validateStep = (step: number) => {
    const errs: { [key: string]: string } = {}
    if (step === 1) {
      if (!name.trim()) errs.name = 'Project name is required'
      if (!clientName.trim()) errs.clientName = 'Client or homeowner name is required'
      if (!countryCode) errs.countryCode = 'Please select a country'
      if (!stateName.trim()) errs.stateName = 'State / region is required'
      if (!city.trim()) errs.city = 'City / town is required'

      const pinValidation = validatePostalCode(postalCode, countryCode)
      if (!pinValidation.isValid && pinValidation.error) {
        errs.postalCode = pinValidation.error
      }
    }
    // Step 2 is fully optional - plot area can be left empty
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(totalSteps, prev + 1))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Complete Unsaved Changes Check
  const getCurrentWizardState = () => ({
    name,
    clientName,
    description,
    address: {
      countryCode,
      countryName,
      stateCode,
      stateName,
      city,
      locality,
      streetAddress,
      postalCode,
    },
    houseType,
    architecturalStyle,
    targetBudget,
    currency: { code: selectedCurrencyCode },
    plotDetails: {
      area: plotArea,
      unit: plotUnit,
      length: plotLength,
      width: plotWidth,
      shape: plotShape,
      facing,
      roadFacingSide,
      roadAccessType,
      landType,
      ownershipStatus,
      terrain,
      soilInfo,
      soilNotes,
      drainage,
      waterAvailability,
      electricityAvailability,
      attachments,
    },
    floorsConfig: floors,
    milestones: initialProject?.milestones || [],
    team: initialProject?.team || [],
  })

  const hasUnsavedChanges = () => {
    return hasUnsavedProjectChanges(initialProject, getCurrentWizardState())
  }

  const handleAttemptCancel = () => {
    if (hasUnsavedChanges()) {
      setShowDiscardModal(true)
    } else {
      onCancel()
    }
  }

  const handleConfirmDiscard = async () => {
    setShowDiscardModal(false)
    // Clean up uploaded files if user discards a brand new draft
    if (!isEditing && attachments.length > 0) {
      try {
        await deleteProjectDocuments(projectIdRef.current)
      } catch (err) {
        console.warn('Failed to clean up draft documents on discard:', err)
      }
    }
    onCancel()
  }

  // Create Project Submission
  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (isSubmitting) return
    if (!validateStep(1)) {
      setCurrentStep(1)
      return
    }

    setSubmitError(null)
    setIsSubmitting(true)

    const selectedCurrency = SUPPORTED_CURRENCIES.find((c) => c.code === selectedCurrencyCode) || {
      code: 'INR',
      symbol: '₹',
      name: 'Indian Rupee (INR)',
    }

    const formattedAddressStr = formatAddress({
      streetAddress,
      locality,
      city,
      stateName,
      countryName,
      postalCode,
      postalLabel: getPostalLabel(countryCode),
    })

    const numericPlotArea = typeof plotArea === 'number' && plotArea > 0 ? plotArea : undefined
    const numericTargetBudget = typeof targetBudget === 'number' && targetBudget > 0 ? targetBudget : undefined

    const finalProjectId = initialProject ? initialProject.id : projectIdRef.current

    const newProject: Project = {
      id: finalProjectId,
      ownerId: initialProject?.ownerId,
      name: name.trim(),
      clientName: clientName.trim(),
      description: description.trim(),
      address: {
        countryCode,
        countryName,
        stateCode,
        stateName,
        city: city.trim(),
        locality: locality.trim(),
        streetAddress: streetAddress.trim(),
        postalCode: postalCode.trim(),
        postalLabel: getPostalLabel(countryCode),
      },
      status: initialProject ? initialProject.status : 'In Planning',
      houseType: houseType as HouseType,
      architecturalStyle: architecturalStyle as ArchitecturalStyle,
      floorsConfig: floors,
      plotDetails: {
        area: numericPlotArea,
        unit: plotUnit,
        length: typeof plotLength === 'number' ? plotLength : undefined,
        width: typeof plotWidth === 'number' ? plotWidth : undefined,
        shape: (plotShape || undefined) as PlotDetails['shape'],
        facing: (facing || undefined) as PlotDetails['facing'],
        roadFacingSide: roadFacingSide.trim() || undefined,
        roadAccessType: roadAccessType.trim() || undefined,
        landType: (landType || undefined) as PlotDetails['landType'],
        ownershipStatus: (ownershipStatus || undefined) as PlotDetails['ownershipStatus'],
        terrain: (terrain || undefined) as PlotDetails['terrain'],
        soilInfo: (soilInfo || undefined) as PlotDetails['soilInfo'],
        soilNotes: soilNotes.trim() || undefined,
        drainage: (drainage || undefined) as PlotDetails['drainage'],
        waterAvailability: (waterAvailability || undefined) as PlotDetails['waterAvailability'],
        electricityAvailability: (electricityAvailability || undefined) as PlotDetails['electricityAvailability'],
        attachments,
        dimensions: plotLength && plotWidth ? `${plotLength} ft × ${plotWidth} ft` : undefined,
        areaSqFt: numericPlotArea ? (plotUnit === 'sq. ft.' ? numericPlotArea : Math.round(numericPlotArea * 10.764)) : undefined,
        frontSetback: initialProject?.plotDetails?.frontSetback,
        rearSetback: initialProject?.plotDetails?.rearSetback,
        sideSetbacks: initialProject?.plotDetails?.sideSetbacks,
        maxGroundCoverage: initialProject?.plotDetails?.maxGroundCoverage,
        zoningCode: initialProject?.plotDetails?.zoningCode,
        fsiFar: initialProject?.plotDetails?.fsiFar,
      },
      targetBudget: numericTargetBudget,
      currency: selectedCurrency,
      budgetCategories: initialProject?.budgetCategories || DEFAULT_BUDGET_CATEGORIES,
      budgetLineItems: initialProject?.budgetLineItems || [],
      milestones: initialProject?.milestones || [],
      team: initialProject?.team || [],
      createdAt: initialProject ? initialProject.createdAt : new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      targetCompletionDate: initialProject?.targetCompletionDate,
      visibility: initialProject?.visibility || 'draft',
      publishedAt: initialProject?.publishedAt,
      awardedContractorId: initialProject?.awardedContractorId,
      awardedContractorName: initialProject?.awardedContractorName,
      isSampleData: false,
      location: formattedAddressStr,
      plotAreaSqFt: numericPlotArea ? (plotUnit === 'sq. ft.' ? numericPlotArea : Math.round(numericPlotArea * 10.764)) : undefined,
      floors: totalFloorsCount > 0 ? `${totalFloorsCount} Floor${totalFloorsCount > 1 ? 's' : ''}` : undefined,
      budget: numericTargetBudget,
      spentBudget: initialProject ? initialProject.spentBudget : 0,
    }

    try {
      await onProjectCreated(newProject)
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to save project. Your project data and ID have been preserved so you can retry.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="max-w-4xl mx-auto px-0 sm:px-4 lg:px-6 py-1 sm:py-6 lg:py-10"
      ref={formRef}
      onKeyDown={(e) => handleEnterKeyNavigation(e, formRef.current)}
      data-form-container="true"
    >
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5 sm:mb-8 pb-3.5 sm:pb-5 border-b border-[#E5DDD5]">
        <button
          type="button"
          onClick={handleAttemptCancel}
          className="inline-flex items-center gap-1.5 sm:gap-2 min-h-[40px] sm:min-h-0 text-[13px] sm:text-[14px] font-semibold text-[#716A64] hover:text-[#24211F] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{isEditing ? 'Exit to Workspace' : 'Exit to Portfolio'}</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[12px] sm:text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
            Step {currentStep} of {totalSteps}
          </span>
        </div>
      </div>

      {/* Step Tracker Indicator */}
      <div className="mb-6 sm:mb-10">
        {/* Compact Mobile Step Indicator */}
        <div className="sm:hidden space-y-2.5">
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentStep >= num ? 'bg-[#C65D36]' : 'bg-[#E5DDD5]'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#24211F]">
              {currentStep}.{' '}
              {currentStep === 1
                ? 'Identity & Location'
                : currentStep === 2
                ? 'Plot & Site Details'
                : currentStep === 3
                ? 'House & Room Planning'
                : isEditing
                ? 'Review & Save'
                : 'Review & Create'}
            </span>
            <span className="text-[#716A64] font-mono">
              {currentStep}/{totalSteps}
            </span>
          </div>
        </div>

        {/* Tablet & Desktop 4-Column Step Tracker */}
        <div className="hidden sm:grid grid-cols-4 gap-3">
          {[
            { num: 1, label: 'Identity & Location' },
            { num: 2, label: 'Plot & Site Details' },
            { num: 3, label: 'House & Room Planning' },
            { num: 4, label: isEditing ? 'Review & Save' : 'Review & Create' },
          ].map((s) => (
            <div key={s.num} className="space-y-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentStep >= s.num ? 'bg-[#C65D36]' : 'bg-[#E5DDD5]'
                }`}
              />
              <span
                className={`text-[13px] font-semibold block truncate ${
                  currentStep >= s.num ? 'text-[#24211F]' : 'text-[#716A64]'
                }`}
              >
                {s.num}. {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 lg:p-11 shadow-[0_2px_8px_rgba(36,33,31,0.04)]">

        {/* ========================================================================= */}
        {/* STEP 1: PROJECT IDENTITY & STRUCTURED ADDRESS */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-5 sm:space-y-7">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#24211F] tracking-tight">Project Identity & Location</h2>
              <p className="text-xs sm:text-[15px] text-[#716A64] mt-1.5 leading-relaxed">
                Establish the project title, homeowner name, and complete structured geographical address.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-[14px] font-semibold text-[#24211F]">
                  Project Name <span className="text-[#C65D36]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (errors.name) setErrors((prev) => ({ ...prev, name: '' }))
                  }}
                  placeholder="e.g. The Malabar Courtyard House or Vasant Vihar Residence"
                  className={`w-full px-4 py-2.5 text-[14px] bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all ${
                    errors.name ? 'border-red-400 bg-red-50/20' : 'border-[#E5DDD5]'
                  }`}
                />
                {errors.name && <p className="text-[13px] text-red-600 mt-1">{errors.name}</p>}
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block text-[14px] font-semibold text-[#24211F]">
                  Client / Homeowner Name <span className="text-[#C65D36]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value)
                    if (errors.clientName) setErrors((prev) => ({ ...prev, clientName: '' }))
                  }}
                  placeholder="e.g. Rajesh & Ananya Kothari"
                  className={`w-full px-4 py-2.5 text-[14px] bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all ${
                    errors.clientName ? 'border-red-400 bg-red-50/20' : 'border-[#E5DDD5]'
                  }`}
                />
                {errors.clientName && <p className="text-[13px] text-red-600 mt-1">{errors.clientName}</p>}
              </div>

              {/* Country Selection */}
              <div className="space-y-2">
                <SearchableSelect
                  label="Country"
                  required
                  value={countryCode}
                  options={countryOptions}
                  onChange={handleCountryChange}
                  placeholder="Select a country..."
                  error={errors.countryCode}
                />
              </div>

              {/* State / Province Selection */}
              <div className="space-y-2">
                <SearchableSelect
                  label="State / Province / Region"
                  required
                  value={stateCode}
                  options={stateOptions}
                  onChange={handleStateChange}
                  placeholder="Select state / province..."
                  disabled={stateOptions.length === 0}
                  error={errors.stateName}
                />
              </div>

              {/* City / Town Selection */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <label className="block text-[14px] font-semibold text-[#24211F]">
                    City / Town <span className="text-[#C65D36]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsManualCity(!isManualCity)}
                    className="text-[12px] sm:text-[13px] font-semibold text-[#C65D36] hover:text-[#A94A2B] hover:underline cursor-pointer"
                  >
                    {isManualCity ? 'Select from list' : 'City not listed? Enter manually'}
                  </button>
                </div>

                {isManualCity ? (
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value)
                      if (errors.city) setErrors((prev) => ({ ...prev, city: '' }))
                    }}
                    placeholder="Enter city or town name"
                    className={`w-full px-4 py-2.5 text-[14px] bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all ${
                      errors.city ? 'border-red-400 bg-red-50/20' : 'border-[#E5DDD5]'
                    }`}
                  />
                ) : (
                  <SearchableSelect
                    value={city}
                    options={cityOptions}
                    onChange={(c) => {
                      setCity(c)
                      if (errors.city) setErrors((prev) => ({ ...prev, city: '' }))
                    }}
                    placeholder="Select city / town..."
                    disabled={cityOptions.length === 0}
                    error={errors.city}
                  />
                )}
                {errors.city && <p className="text-[13px] text-red-600 mt-1">{errors.city}</p>}
              </div>

              {/* PIN / ZIP / Postal Code */}
              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-[#24211F]">
                  {getPostalLabel(countryCode)} <span className="text-[#C65D36]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => {
                    setPostalCode(e.target.value)
                    if (errors.postalCode) setErrors((prev) => ({ ...prev, postalCode: '' }))
                  }}
                  placeholder={countryCode === 'IN' ? '6-digit PIN (e.g. 402201)' : 'Postal / ZIP code'}
                  className={`w-full px-4 py-2.5 text-[14px] bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all font-mono font-medium ${
                    errors.postalCode ? 'border-red-400 bg-red-50/20' : 'border-[#E5DDD5]'
                  }`}
                />
                {errors.postalCode && <p className="text-[13px] text-red-600 mt-1">{errors.postalCode}</p>}
              </div>

              {/* Locality / Area (optional) */}
              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-[#24211F]">
                  Locality / Neighborhood <span className="text-[#716A64] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Awas Beach Corridor or Jubilee Hills"
                  className="w-full px-4 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                />
              </div>

              {/* Street Address (optional) */}
              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-[#24211F]">
                  Street / Plot Address <span className="text-[#716A64] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="e.g. Plot No. 18, Chondi Road"
                  className="w-full px-4 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all"
                />
              </div>

              {/* Brief Description */}
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-[14px] font-semibold text-[#24211F]">
                  Project Vision & Aspirations <span className="text-[#716A64] font-normal">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your architectural vision, climatic priorities, natural light preferences, or family spatial needs..."
                  className="w-full px-4 py-3 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] transition-all leading-relaxed"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: PLOT & SITE DETAILS */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6 sm:space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#24211F] tracking-tight">Plot & Site Details</h2>
              <p className="text-xs sm:text-[15px] text-[#716A64] mt-1.5 leading-relaxed">
                Enter site dimensions, physical orientation, terrain, and utility infrastructure readiness.
              </p>
            </div>

            {/* Disclaimer Alert */}
            <div className="p-4 rounded-xl bg-[#F6E7DF]/60 border border-[#F6E7DF] flex items-start gap-3 text-[14px] text-[#A94A2B]">
              <ShieldCheck className="w-5 h-5 shrink-0 text-[#C65D36] mt-0.5" />
              <p className="leading-relaxed">
                <strong className="font-bold">Planning Disclaimer:</strong> OLTREX assists in architectural planning and data organization.
                We do not claim to verify legal land ownership title, geotechnical soil suitability, or statutory municipal construction feasibility.
              </p>
            </div>

            {/* Section A: Plot Geometry & Area */}
            <div className="space-y-4">
              <h3 className="text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                1. Plot Dimensions & Boundaries
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <label className="block text-[14px] font-semibold text-[#24211F]">
                        Plot Area <span className="text-[#716A64] font-normal">(optional)</span>
                      </label>
                      <InfoButton guidance={PLANNING_GUIDANCE.plotArea} />
                    </div>
                    {plotArea !== '' && (
                      <button
                        type="button"
                        onClick={() => setPlotArea('')}
                        className="text-[12px] text-[#C65D36] hover:underline cursor-pointer"
                      >
                        Not known yet
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      step={50}
                      value={plotArea}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : ''
                        setPlotArea(val)
                      }}
                      placeholder="e.g. 5000 (or leave empty)"
                      className="min-w-0 flex-1 px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] font-mono font-medium"
                    />
                    <select
                      value={plotUnit}
                      onChange={(e) => setPlotUnit(e.target.value as 'sq. ft.' | 'sq. m.')}
                      className="px-3 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] font-semibold cursor-pointer shrink-0"
                    >
                      <option value="sq. ft.">sq. ft.</option>
                      <option value="sq. m.">sq. m.</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">
                      Length ({plotUnit === 'sq. ft.' ? 'ft' : 'm'}) <span className="text-[#716A64] font-normal">(optional)</span>
                    </label>
                    <InfoButton guidance={PLANNING_GUIDANCE.plotDimensions} />
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={plotLength}
                    onChange={(e) => handleDimensionChange(e.target.value ? Number(e.target.value) : '', plotWidth)}
                    placeholder="e.g. 80"
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] font-mono font-medium"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">
                      Width ({plotUnit === 'sq. ft.' ? 'ft' : 'm'}) <span className="text-[#716A64] font-normal">(optional)</span>
                    </label>
                    <InfoButton guidance={PLANNING_GUIDANCE.plotDimensions} />
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={plotWidth}
                    onChange={(e) => handleDimensionChange(plotLength, e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 60"
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36] font-mono font-medium"
                  />
                </div>
              </div>

              {plotLength && plotWidth && (
                <p className="text-[13px] text-[#24211F] bg-[#F6E7DF]/40 px-3.5 py-2 rounded-lg border border-[#F6E7DF] font-medium">
                  Calculated area from dimensions: <strong className="font-mono text-[#C65D36] font-bold">{Number(plotLength) * Number(plotWidth)} {plotUnit}</strong>
                </p>
              )}
            </div>

            {/* Section B: Shape, Orientation & Road Access */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <label className="block text-[14px] font-semibold text-[#24211F]">Plot Shape</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.plotShape} />
                </div>
                <select
                  value={plotShape}
                  onChange={(e) => setPlotShape(e.target.value as PlotDetails['shape'])}
                  className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                >
                  <option value="">Select plot shape...</option>
                  <option value="Rectangular">Rectangular</option>
                  <option value="Square">Square</option>
                  <option value="Corner Plot">Corner Plot (Dual Road)</option>
                  <option value="Irregular">Irregular</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <label className="block text-[14px] font-semibold text-[#24211F]">Primary Solar Facing</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.plotFacing} />
                </div>
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value as PlotDetails['facing'])}
                  className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                >
                  <option value="">Select facing orientation...</option>
                  <option value="North">North (Even indirect daylight)</option>
                  <option value="South">South (Maximum daylight solar gain)</option>
                  <option value="East">East (Morning sunrise)</option>
                  <option value="West">West (Afternoon / sunset orientation)</option>
                  <option value="North-East">North-East (Vastu / Feng Shui preferred)</option>
                  <option value="North-West">North-West</option>
                  <option value="South-East">South-East</option>
                  <option value="South-West">South-West</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <label className="block text-[14px] font-semibold text-[#24211F]">Road Facing Side</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.roadAccess} />
                </div>
                <select
                  value={roadFacingSide}
                  onChange={(e) => setRoadFacingSide(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                >
                  <option value="">Select road facing side...</option>
                  <option value="North">North Side</option>
                  <option value="South">South Side</option>
                  <option value="East">East Side</option>
                  <option value="West">West Side</option>
                  <option value="North & West">North & West (Corner)</option>
                  <option value="South & East">South & East (Corner)</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <label className="block text-[14px] font-semibold text-[#24211F]">Road Access Width / Type</label>
                  <InfoButton guidance={PLANNING_GUIDANCE.roadAccess} />
                </div>
                <input
                  type="text"
                  value={roadAccessType}
                  onChange={(e) => setRoadAccessType(e.target.value)}
                  placeholder="e.g. 30 ft municipal road"
                  className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F]"
                />
              </div>
            </div>

            {/* Section C: Land Ownership & Site Conditions */}
            <div className="space-y-4 pt-2">
              <h3 className="text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                2. Land Profile & Geotechnical Conditions
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Land Zoning / Type</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.landClassification} />
                  </div>
                  <select
                    value={landType}
                    onChange={(e) => setLandType(e.target.value as PlotDetails['landType'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select land zoning / type...</option>
                    <option value="Residential">Residential</option>
                    <option value="Agricultural">Agricultural (Conversion in process)</option>
                    <option value="Mixed-Use">Mixed-Use</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Other">Other</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Ownership Status</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.ownershipStatus} />
                  </div>
                  <select
                    value={ownershipStatus}
                    onChange={(e) => setOwnershipStatus(e.target.value as PlotDetails['ownershipStatus'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select ownership status...</option>
                    <option value="Owned">Owned (Title Deed in Hand)</option>
                    <option value="In Process of Purchase">In Process of Purchase</option>
                    <option value="Leased">Leased / Long-term</option>
                    <option value="Not Acquired Yet">Not Acquired Yet</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Site Terrain</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.topography} />
                  </div>
                  <select
                    value={terrain}
                    onChange={(e) => setTerrain(e.target.value as PlotDetails['terrain'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select terrain profile...</option>
                    <option value="Flat / Level">Flat / Level</option>
                    <option value="Gently Sloped">Gently Sloped (2-5%)</option>
                    <option value="Steep Hillside">Steep Hillside</option>
                    <option value="Uneven / Contoured">Uneven / Contoured</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Soil Profile Status</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.soilInvestigation} />
                  </div>
                  <select
                    value={soilInfo}
                    onChange={(e) => setSoilInfo(e.target.value as PlotDetails['soilInfo'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select soil profile status...</option>
                    <option value="Assessment Report Available">Assessment Report Available</option>
                    <option value="Known">Known (Prior construction nearby)</option>
                    <option value="Unknown">Unknown (Investigation pending)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Drainage & Water Runoff</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.drainage} />
                  </div>
                  <select
                    value={drainage}
                    onChange={(e) => setDrainage(e.target.value as PlotDetails['drainage'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select drainage status...</option>
                    <option value="Well-drained">Well-drained (Natural slope away from plinth)</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Prone to Waterlogging">Low-lying / Prone to Waterlogging</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>
              </div>

              {soilInfo && soilInfo !== 'Unknown' && (
                <div className="space-y-2">
                  <label className="block text-[14px] font-semibold text-[#24211F]">Soil Stratum Notes</label>
                  <input
                    type="text"
                    value={soilNotes}
                    onChange={(e) => setSoilNotes(e.target.value)}
                    placeholder="e.g. Red gravelly soil over solid basalt at 2.5m depth"
                    className="w-full px-4 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F]"
                  />
                </div>
              )}
            </div>

            {/* Section D: Utilities Infrastructure */}
            <div className="space-y-4 pt-2">
              <h3 className="text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                3. Utilities & Grid Connectivity
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Water Availability</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.waterSource} />
                  </div>
                  <select
                    value={waterAvailability}
                    onChange={(e) => setWaterAvailability(e.target.value as PlotDetails['waterAvailability'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select water connectivity...</option>
                    <option value="Municipal Connection Available">Municipal Mains Supply Available</option>
                    <option value="Borewell on Site">Existing Borewell on Site</option>
                    <option value="Water Tanker Required">Water Tanker Required</option>
                    <option value="Connection Pending">Connection Pending Application</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-[14px] font-semibold text-[#24211F]">Electricity Connection</label>
                    <InfoButton guidance={PLANNING_GUIDANCE.powerGrid} />
                  </div>
                  <select
                    value={electricityAvailability}
                    onChange={(e) => setElectricityAvailability(e.target.value as PlotDetails['electricityAvailability'])}
                    className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#E5DDD5] rounded-xl focus:outline-none text-[#24211F] cursor-pointer"
                  >
                    <option value="">Select power connectivity...</option>
                    <option value="3-Phase Grid Connected">3-Phase Permanent Grid Connected</option>
                    <option value="Single-Phase Grid Connected">Single-Phase Grid Connected</option>
                    <option value="Nearby Transformer / Pole">Nearby Transformer / Line Tap Required</option>
                    <option value="Off-Grid / Solar Required">Off-Grid / Solar + Storage Mandated</option>
                    <option value="Pending Connection">Connection Pending</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section E: Site Attachments / Survey Documents */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                    4. Site Surveys & Document Uploads
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#716A64]">
                    Attach boundary surveys, contour plots, soil reports, or title deeds (PDF, PNG, JPG, WEBP, SVG &bull; Max 20MB). Stored locally in your browser.
                  </p>
                </div>
                <div className="shrink-0 w-full sm:w-auto">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileInputChange}
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.svg"
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-[13px] font-semibold text-[#C65D36] bg-[#F6E7DF] hover:bg-[#F6E7DF]/80 rounded-lg border border-[#F6E7DF] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isUploading ? 'Saving...' : 'Attach Document'}</span>
                  </button>
                </div>
              </div>

              {uploadError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-[13px]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {attachments.length === 0 ? (
                <div className="p-7 border border-dashed border-[#E5DDD5] rounded-2xl text-center text-[14px] text-[#716A64]">
                  No survey attachments uploaded yet. You can attach contour plans or photos now or in the workspace.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="p-3.5 bg-white border border-[#E5DDD5] rounded-xl flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div className="flex items-center gap-3 truncate">
                        <FileText className="w-5 h-5 text-[#C65D36] shrink-0" />
                        <div className="truncate">
                          <span className="text-[14px] font-bold text-[#24211F] block truncate">{att.name}</span>
                          <span className="text-[12px] text-[#716A64] font-mono">{att.size} &bull; Uploaded {att.uploadedAt}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewAttachment(att)}
                          className="p-1.5 text-[#716A64] hover:text-[#C65D36] rounded-lg transition-colors cursor-pointer"
                          title="Preview document"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadAttachment(att)}
                          className="p-1.5 text-[#716A64] hover:text-[#24211F] rounded-lg transition-colors cursor-pointer"
                          title="Download original file"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAttachmentToDelete(att)}
                          className="p-1.5 text-[#716A64] hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                          title="Delete attachment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: HOUSE CONFIGURATION & ROOM PLANNING */}
        {/* ========================================================================= */}
        {currentStep === 3 && (
          <div className="space-y-6 sm:space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#24211F] tracking-tight">House Configuration & Room Planning</h2>
              <p className="text-xs sm:text-[15px] text-[#716A64] mt-1.5 leading-relaxed">
                Select your building typology, architectural style, and configure your building floor by floor.
              </p>
            </div>

            {/* 1. House Type Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                  1. House Typology
                </label>
                <span className="text-[13px] text-[#716A64]">Select one typology</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {HOUSE_TYPES.map((item) => {
                  const gKey = TYPOLOGY_GUIDANCE_MAP[item.type]
                  const guidance = gKey ? PLANNING_GUIDANCE[gKey] : undefined
                  return (
                    <div
                      key={item.type}
                      onClick={() => setHouseType(item.type)}
                      className={`p-4 rounded-xl border text-left cursor-pointer transition-all duration-180 flex flex-col justify-between gap-2.5 ${
                        houseType === item.type
                          ? 'border-[#C65D36] bg-[#F6E7DF]/35 ring-2 ring-[#C65D36]'
                          : 'border-[#E5DDD5] bg-white hover:border-[#C65D36]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[14px] font-bold text-[#24211F]">{item.type}</span>
                        {guidance && (
                          <span onClick={(e) => e.stopPropagation()}>
                            <InfoButton guidance={guidance} />
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F6F3EE] text-[#716A64] border border-[#E5DDD5]">
                          {item.tag}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 2. Architectural Style Selection */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="block text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                  2. Architectural Style
                </label>
                <span className="text-[13px] text-[#716A64]">Select design aesthetics</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {ARCHITECTURAL_STYLES.map((style) => {
                  const gKey = STYLE_GUIDANCE_MAP[style]
                  const guidance = gKey ? PLANNING_GUIDANCE[gKey] : undefined
                  return (
                    <div
                      key={style}
                      onClick={() => setArchitecturalStyle(style)}
                      className={`p-4 rounded-xl border text-left cursor-pointer transition-all duration-180 flex items-center justify-between gap-2 ${
                        architecturalStyle === style
                          ? 'border-[#C65D36] bg-[#F6E7DF]/35 ring-2 ring-[#C65D36]'
                          : 'border-[#E5DDD5] bg-white hover:border-[#C65D36]'
                      }`}
                    >
                      <span className="text-[15px] font-bold text-[#24211F]">{style}</span>
                      {guidance && (
                        <span onClick={(e) => e.stopPropagation()}>
                          <InfoButton guidance={guidance} />
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 3. Automatic Room & Floor Statistics Bar */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#24211F] text-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div>
                  <span className="text-[11px] sm:text-[12px] uppercase tracking-wider text-[#F6E7DF] font-bold block mb-1">
                    Building Program Summary
                  </span>
                  <span className="text-base sm:text-xl lg:text-2xl font-extrabold text-white">
                    {totalFloorsCount} Floor Level{totalFloorsCount > 1 ? 's' : ''} • {totalBedrooms} Bedrooms • {totalBathrooms} Bathrooms
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 sm:px-3.5 py-1.5 rounded-lg bg-[#3A3532] text-[#F6E7DF] font-mono text-xs sm:text-[14px] font-bold">
                    Total Rooms: {totalRooms}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Floor-by-Floor Management & Room Allocation */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                    3. Floor-wise Room Allocation
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#716A64]">Add or rename floors, and allocate specific rooms per floor.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddFloor}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-[13px] sm:text-[14px] font-bold text-white bg-[#24211F] hover:bg-[#3A3532] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Add Floor Level</span>
                </button>
              </div>

              {/* Floor Tabs */}
              {floors.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 border-b border-[#E5DDD5]">
                  {floors.map((floor, idx) => (
                    <button
                      key={floor.id}
                      type="button"
                      onClick={() => setActiveFloorIndex(idx)}
                      className={`px-3.5 sm:px-4 py-2.5 min-h-[42px] sm:min-h-0 text-[13px] sm:text-[14px] font-semibold rounded-t-xl transition-all duration-150 flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        activeFloorIndex === idx
                          ? 'bg-white border-t-2 border-t-[#C65D36] border-l border-r border-[#E5DDD5] text-[#24211F] shadow-xs'
                          : 'text-[#716A64] hover:text-[#24211F] hover:bg-[#F6E7DF]/30'
                      }`}
                    >
                      <span>{floor.name}</span>
                      <span className="text-[12px] px-2 py-0.5 rounded-full bg-[#E5DDD5] text-[#24211F] font-mono font-bold">
                        {floor.rooms.reduce((acc, r) => acc + (r.quantity || 1), 0)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Active Floor Content or Empty State */}
              {floors.length === 0 ? (
                <div className="p-6 sm:p-10 border border-dashed border-[#E5DDD5] rounded-2xl text-center space-y-3 bg-[#F6F3EE]/40">
                  <p className="text-[15px] font-semibold text-[#24211F]">No floor levels configured yet.</p>
                  <p className="text-xs sm:text-[14px] text-[#716A64] max-w-md mx-auto">
                    Click &quot;Add Floor Level&quot; above to organize your building spaces, levels, and individual rooms.
                  </p>
                </div>
              ) : floors[activeFloorIndex] && (
                <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 space-y-5 sm:space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5DDD5]">
                    <div className="flex-1 max-w-sm">
                      <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1.5">
                        Floor Name
                      </label>
                      <input
                        type="text"
                        value={floors[activeFloorIndex].name}
                        onChange={(e) => handleFloorNameChange(activeFloorIndex, e.target.value)}
                        className="w-full px-3.5 py-2 text-[14px] font-bold text-[#24211F] bg-[#F6F3EE] border border-[#E5DDD5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setFloorToDelete(activeFloorIndex)}
                      className="text-[13px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Floor</span>
                    </button>
                  </div>

                  {/* Rooms list on this floor */}
                  <div className="space-y-3">
                    <span className="text-[14px] font-bold text-[#24211F] block">
                      Rooms on {floors[activeFloorIndex].name} ({floors[activeFloorIndex].rooms.reduce((acc, r) => acc + (r.quantity || 1), 0)})
                    </span>

                    {floors[activeFloorIndex].rooms.length === 0 ? (
                      <p className="text-[14px] text-[#716A64] py-4 text-center">No rooms allocated to this floor yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {floors[activeFloorIndex].rooms.map((room) => (
                          <div
                            key={room.id}
                            className="p-4 bg-[#F6F3EE] rounded-xl border border-[#E5DDD5] flex items-center justify-between gap-3 text-[14px]"
                          >
                            <div>
                              <span className="font-bold text-[#24211F] block text-[15px]">{room.customName}</span>
                              <div className="text-[12px] text-[#716A64] flex items-center gap-2 mt-1 flex-wrap">
                                <span className="bg-[#F6E7DF] px-2 py-0.5 rounded-md text-[#C65D36] font-semibold">
                                  {room.type}
                                </span>
                                <span className="font-semibold text-[#24211F]">Quantity: {room.quantity || 1}</span>
                                {room.lengthFt && room.widthFt && (
                                  <span className="font-mono text-[#716A64]">
                                    • Dimensions: {room.lengthFt} ft × {room.widthFt} ft
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setEditingRoom({ floorIdx: activeFloorIndex, room: { ...room } })}
                                className="p-1.5 text-[#716A64] hover:text-[#C65D36] rounded-lg transition-colors cursor-pointer"
                                title="Edit room"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRoomToDelete({ floorIdx: activeFloorIndex, roomId: room.id })}
                                className="p-1.5 text-[#716A64] hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                                title="Remove room"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Inline Add Room form */}
                  <div className="pt-4 sm:pt-5 border-t border-[#E5DDD5] bg-[#F6F3EE]/60 p-4 sm:p-5 rounded-xl space-y-3.5">
                    <span className="text-[14px] font-bold text-[#C65D36] block">
                      + Add a Room to {floors[activeFloorIndex].name}
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1">Room Type</label>
                        <select
                          value={newRoomType}
                          onChange={(e) => setNewRoomType(e.target.value as RoomType)}
                          className="w-full px-3 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-lg text-[#24211F] cursor-pointer"
                        >
                          <option value="">Select room type...</option>
                          {ROOM_TYPE_OPTIONS.map((rt) => (
                            <option key={rt} value={rt}>{rt}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1">Custom Name / Label</label>
                        <input
                          type="text"
                          value={newRoomName}
                          onChange={(e) => setNewRoomName(e.target.value)}
                          placeholder="e.g. Master Bedroom"
                          className="w-full px-3 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-lg text-[#24211F]"
                        />
                      </div>

                      <div className="flex gap-2">
                        <div className="flex-1 min-w-0">
                          <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1">Length (ft)</label>
                          <input
                            type="number"
                            min={0}
                            value={newRoomLength}
                            onChange={(e) => setNewRoomLength(e.target.value ? Number(e.target.value) : '')}
                            placeholder="16"
                            className="w-full px-3 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-lg text-[#24211F] font-mono"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1">Width (ft)</label>
                          <input
                            type="number"
                            min={0}
                            value={newRoomWidth}
                            onChange={(e) => setNewRoomWidth(e.target.value ? Number(e.target.value) : '')}
                            placeholder="14"
                            className="w-full px-3 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-lg text-[#24211F] font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1">Quantity</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={newRoomQuantity}
                          onChange={(e) => setNewRoomQuantity(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-lg text-[#24211F] font-mono font-bold"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-1 flex items-end">
                        <button
                          type="button"
                          onClick={() => handleAddRoomToFloor(activeFloorIndex)}
                          className="w-full py-2.5 min-h-[44px] lg:min-h-0 text-[14px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-lg transition-colors cursor-pointer"
                        >
                          Add Room
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: REVIEW & CREATE PROJECT */}
        {/* ========================================================================= */}
        {currentStep === 4 && (
          <div className="space-y-6 sm:space-y-7">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#24211F] tracking-tight">Review Project Brief</h2>
              <p className="text-xs sm:text-[15px] text-[#716A64] mt-1.5 leading-relaxed">
                Confirm your site details and architectural spatial program before initializing the workspace.
              </p>
            </div>

            {/* Review Cards Grid */}
            <div className="space-y-4 sm:space-y-5">
              {/* Card 1: Identity & Location */}
              <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD5]">
                  <h3 className="text-[12px] sm:text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                    1. Identity & Location
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-[13px] sm:text-[14px] text-[#C65D36] hover:underline flex items-center gap-1.5 font-bold cursor-pointer py-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 text-[13px] sm:text-[14px]">
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Project Name</span>
                    <span className="font-bold text-[#24211F] text-sm sm:text-base block mt-1 break-words">{name || 'Untitled Project'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Homeowner / Client</span>
                    <span className="font-semibold text-[#24211F] block mt-1 break-words">{clientName || 'Not specified'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">City & State</span>
                    <span className="font-semibold text-[#24211F] block mt-1 break-words">
                      {city || stateName ? `${city || ''}${city && stateName ? ', ' : ''}${stateName || ''}` : 'Not specified'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Country & {getPostalLabel(countryCode)}</span>
                    <span className="font-semibold text-[#24211F] block mt-1 break-words">
                      {countryName || postalCode ? `${countryName || ''}${countryName && postalCode ? ' • ' : ''}${postalCode || ''}` : 'Not specified'}
                    </span>
                  </div>
                </div>

                {description && (
                  <p className="text-[13px] sm:text-[14px] text-[#716A64] pt-3 border-t border-[#E5DDD5]/50 italic leading-relaxed break-words">
                    "{description}"
                  </p>
                )}
              </div>

              {/* Card 2: Plot & Site Details */}
              <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD5]">
                  <h3 className="text-[12px] sm:text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                    2. Plot & Site Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-[13px] sm:text-[14px] text-[#C65D36] hover:underline flex items-center gap-1.5 font-bold cursor-pointer py-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 text-[13px] sm:text-[14px]">
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Plot Area</span>
                    <span className="font-bold text-[#24211F] text-sm sm:text-base block mt-1 font-mono">
                      {formatPlotAreaDisplay(plotArea, plotUnit)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Plot Dimensions</span>
                    <span className="font-semibold text-[#24211F] block mt-1 font-mono">
                      {formatDimensionsDisplay(plotLength, plotWidth, plotUnit === 'sq. ft.' ? 'ft' : 'm')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Facing Orientation</span>
                    <span className="font-semibold text-[#24211F] block mt-1">{facing ? `${facing} facing` : 'Not specified'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Road Access</span>
                    <span className="font-semibold text-[#24211F] block mt-1 break-words">
                      {roadFacingSide || roadAccessType ? `${roadFacingSide || 'Primary'} ${roadAccessType ? `(${roadAccessType})` : ''}` : 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: House Typology & Spatial Allocation */}
              <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5DDD5]">
                  <h3 className="text-[12px] sm:text-[13px] uppercase tracking-wider font-bold text-[#C65D36]">
                    3. House Configuration & Room Program
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="text-[13px] sm:text-[14px] text-[#C65D36] hover:underline flex items-center gap-1.5 font-bold cursor-pointer py-1 shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 text-[13px] sm:text-[14px]">
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">House Typology</span>
                    <span className="font-bold text-[#24211F] block mt-1 break-words">{houseType || 'Not selected'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Architectural Style</span>
                    <span className="font-bold text-[#24211F] block mt-1 break-words">{architecturalStyle || 'Not selected'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Total Floors</span>
                    <span className="font-bold text-[#24211F] block mt-1">
                      {totalFloorsCount > 0 ? `${totalFloorsCount} Floor Level${totalFloorsCount > 1 ? 's' : ''}` : 'No floors configured'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[#716A64] uppercase text-[11px] sm:text-[12px] font-bold block">Bedrooms / Bathrooms</span>
                    <span className="font-bold text-[#24211F] block mt-1">{totalBedrooms} Beds • {totalBathrooms} Baths • {totalRooms} Total Rooms</span>
                  </div>
                </div>

                {/* Floor summaries breakdown */}
                <div className="pt-3 border-t border-[#E5DDD5]/60 space-y-3">
                  <span className="text-[12px] uppercase tracking-wider font-bold text-[#716A64] block">Detailed Room Program by Floor</span>
                  {floors.length === 0 ? (
                    <p className="text-[13px] text-[#716A64] italic">No floor levels or rooms configured yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                      {floors.map((fl) => {
                        const floorRoomTotal = fl.rooms.reduce((acc, r) => acc + (r.quantity || 1), 0)
                        return (
                          <div key={fl.id} className="p-3.5 sm:p-4 rounded-xl bg-[#F6F3EE] border border-[#E5DDD5] space-y-2.5">
                            <div className="flex items-center justify-between pb-1.5 border-b border-[#E5DDD5]">
                              <span className="font-bold text-[#24211F]">{fl.name}</span>
                              <span className="text-[12px] font-semibold text-[#716A64] font-mono">
                                {floorRoomTotal} Room{floorRoomTotal !== 1 ? 's' : ''}
                              </span>
                            </div>
                            {fl.rooms.length > 0 ? (
                              <div className="space-y-1.5">
                                {fl.rooms.map((r) => (
                                  <div key={r.id} className="text-[13px] flex flex-wrap items-center justify-between gap-1.5 text-[#24211F] py-0.5">
                                    <div className="min-w-0">
                                      <span className="font-semibold">{r.customName}</span>
                                      <span className="text-[#716A64] text-[12px] ml-1.5">({r.type})</span>
                                    </div>
                                    <div className="text-[12px] text-[#716A64] font-mono flex items-center gap-2 shrink-0">
                                      <span className="font-semibold text-[#24211F]">Qty: {r.quantity || 1}</span>
                                      {r.lengthFt && r.widthFt && (
                                        <span>• {r.lengthFt} ft × {r.widthFt} ft</span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[13px] text-[#716A64] italic">No rooms added to this floor</p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Initial Project Target Budget Notice */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F3EE] border border-[#E5DDD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[15px] font-bold text-[#24211F]">Target Budget & Currency</h4>
                    <InfoButton guidance={PLANNING_GUIDANCE.targetBudget} />
                  </div>
                  <p className="text-[13px] text-[#716A64] mt-1">
                    {targetBudget ? `Target allocation set to ${selectedCurrencyCode} ${Number(targetBudget).toLocaleString()}` : 'Optional. You can leave this unset and manage costs in the Workspace Budget module.'}
                  </p>
                </div>

                <div className="flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2.5 w-full sm:w-auto">
                  <select
                    value={selectedCurrencyCode}
                    onChange={(e) => setSelectedCurrencyCode(e.target.value)}
                    className="px-3 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-bold cursor-pointer shrink-0"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(e.target.value ? Number(e.target.value) : '')}
                    placeholder="Optional budget"
                    className="w-full min-[380px]:flex-1 min-w-0 sm:w-44 px-3.5 py-2.5 sm:py-2 text-[14px] bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-mono font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* BOTTOM ACTION BAR */}
        {/* ========================================================================= */}
        {submitError && (
          <div className="mt-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-[13px] text-red-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-[#E5DDD5] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 w-full sm:w-auto">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handleBack}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 min-h-[44px] sm:min-h-0 text-[13px] sm:text-[14px] font-bold text-[#24211F] hover:bg-[#F6E7DF]/40 rounded-xl transition-colors border border-[#E5DDD5] cursor-pointer disabled:opacity-60"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleAttemptCancel}
              disabled={isSubmitting}
              className="sm:hidden flex-1 px-4 py-2.5 min-h-[44px] text-[13px] font-semibold text-[#716A64] hover:text-[#24211F] hover:bg-[#F6F3EE] rounded-xl border border-[#E5DDD5]/70 transition-colors cursor-pointer disabled:opacity-60"
            >
              Cancel
            </button>
          </div>

          <div className="flex items-center gap-3.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleAttemptCancel}
              disabled={isSubmitting}
              className="hidden sm:inline-flex px-5 py-2.5 text-[14px] font-semibold text-[#716A64] hover:text-[#24211F] transition-colors cursor-pointer disabled:opacity-60"
            >
              Cancel
            </button>

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={handleNext}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] sm:min-h-0 text-[14px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 min-h-[44px] sm:min-h-0 text-[14px] sm:text-[15px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4 stroke-[2.5] shrink-0" />
                <span>
                  {isSubmitting
                    ? 'Saving...'
                    : isEditing
                    ? 'Save Changes'
                    : 'Create Project & Open Workspace'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Room Edit Modal */}
        {editingRoom && (
          <div className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
            <div className="bg-white rounded-2xl border border-[#E5DDD5] p-4 sm:p-7 max-w-md w-full shadow-2xl space-y-5 text-[14px] max-h-[90dvh] overflow-y-auto overscroll-contain">
              <div className="border-b border-[#E5DDD5] pb-3.5">
                <h4 className="text-lg sm:text-xl font-bold text-[#24211F]">Edit Room Specification</h4>
                <p className="text-[13px] text-[#716A64] mt-1">Modify room name, category, or floor dimensions.</p>
              </div>

              <form onSubmit={handleUpdateRoom} className="space-y-4">
                <div>
                  <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1.5">Room Type</label>
                  <select
                    value={editingRoom.room.type}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        room: { ...editingRoom.room, type: e.target.value as RoomType },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-medium cursor-pointer"
                  >
                    {ROOM_TYPE_OPTIONS.map((rt) => (
                      <option key={rt} value={rt}>{rt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1.5">Custom Room Name</label>
                  <input
                    type="text"
                    required
                    value={editingRoom.room.customName}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        room: { ...editingRoom.room, customName: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1.5">Length (ft)</label>
                    <input
                      type="number"
                      min={0}
                      value={editingRoom.room.lengthFt ?? ''}
                      onChange={(e) =>
                        setEditingRoom({
                          ...editingRoom,
                          room: {
                            ...editingRoom.room,
                            lengthFt: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1.5">Width (ft)</label>
                    <input
                      type="number"
                      min={0}
                      value={editingRoom.room.widthFt ?? ''}
                      onChange={(e) =>
                        setEditingRoom({
                          ...editingRoom,
                          room: {
                            ...editingRoom.room,
                            widthFt: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] uppercase tracking-wider font-bold text-[#716A64] mb-1.5">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={editingRoom.room.quantity}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        room: {
                          ...editingRoom.room,
                          quantity: Math.max(1, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-[#24211F] font-mono"
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-3.5 border-t border-[#E5DDD5]">
                  <button
                    type="button"
                    onClick={() => setEditingRoom(null)}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-[14px] font-semibold text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-[14px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Protection & Action Confirmation Modals */}
        <ConfirmModal
          isOpen={showDiscardModal}
          title="Discard Unsaved Changes?"
          message="You have unsaved changes in this project setup. Are you sure you want to discard your progress and exit?"
          confirmLabel="Discard Changes"
          cancelLabel="Keep Editing"
          variant="danger"
          onConfirm={handleConfirmDiscard}
          onCancel={() => setShowDiscardModal(false)}
        />

        <ConfirmModal
          isOpen={floorToDelete !== null}
          title="Delete Floor Level"
          message="Are you sure you want to delete this floor? All rooms on this floor will also be removed."
          confirmLabel="Confirm Delete"
          cancelLabel="Cancel"
          variant="danger"
          onConfirm={() => {
            if (floorToDelete !== null) {
              handleRemoveFloor(floorToDelete)
              setFloorToDelete(null)
            }
          }}
          onCancel={() => setFloorToDelete(null)}
        />

        <ConfirmModal
          isOpen={roomToDelete !== null}
          title="Delete Room"
          message="Are you sure you want to delete this room?"
          confirmLabel="Confirm Delete"
          cancelLabel="Cancel"
          variant="danger"
          onConfirm={() => {
            if (roomToDelete) {
              handleRemoveRoom(roomToDelete.floorIdx, roomToDelete.roomId)
              setRoomToDelete(null)
            }
          }}
          onCancel={() => setRoomToDelete(null)}
        />

        <ConfirmModal
          isOpen={attachmentToDelete !== null}
          title="Delete Attachment"
          message={`Are you sure you want to delete "${attachmentToDelete?.name}"?`}
          confirmLabel="Confirm Delete"
          cancelLabel="Cancel"
          variant="danger"
          onConfirm={handleConfirmDeleteAttachment}
          onCancel={() => setAttachmentToDelete(null)}
        />

        <DocumentPreviewModal
          attachment={previewAttachment}
          onClose={() => setPreviewAttachment(null)}
        />
      </div>
    </div>
  )
}
