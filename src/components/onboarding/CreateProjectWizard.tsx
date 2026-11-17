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
  X,
  Edit2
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

interface CreateProjectWizardProps {
  onCancel: () => void
  onProjectCreated: (project: Project) => void
}

const HOUSE_TYPES: { type: HouseType; description: string; tag: string }[] = [
  { type: 'Detached single-family house', description: 'Standalone residential home with private setback perimeters on all sides.', tag: 'Private' },
  { type: 'Bungalow', description: 'Low-profile or single/double level expansive home with wide verandas and gardens.', tag: 'Spacious' },
  { type: 'Courtyard house', description: 'Inward-oriented residence organized around central courtyards, trees and water kunds.', tag: 'Heritage' },
  { type: 'Duplex', description: 'Two vertical residential units connected by internal double-height stairs.', tag: 'Multi-level' },
  { type: 'Townhouse / row house', description: 'Multi-story urban home sharing side boundary or party walls.', tag: 'Urban' },
  { type: 'Semi-detached house', description: 'Paired single-family home joined to another on one side boundary.', tag: 'Semi-private' },
  { type: 'Multi-generational house', description: 'Zoned wings accommodating elderly parents, adult children and family spaces.', tag: 'Family' },
  { type: 'Compact home', description: 'Optimized high-efficiency footprint for smaller or constrained urban parcels.', tag: 'Efficient' },
]

const ARCHITECTURAL_STYLES: { style: ArchitecturalStyle; description: string }[] = [
  { style: 'Modern minimalist', description: 'Pure geometric massing, exposed board-formed concrete, clean planes and frameless glass.' },
  { style: 'Contemporary', description: 'Dynamic spatial flow, sustainable materials, integrated solar shading and layered terraces.' },
  { style: 'Traditional', description: 'Vernacular regional architecture, courtyards, carved stone or timber pillars, and sloped clay roofs.' },
  { style: 'Scandinavian', description: 'Light timber framing, warm minimalist interiors, expansive thermal glazing and Passivhaus standards.' },
  { style: 'Industrial', description: 'Exposed structural steel, high ceilings, brick masonry, polished concrete and steel mullions.' },
  { style: 'Mediterranean', description: 'Textured lime plaster, stone arches, terracotta tile roofs, and drought-tolerant courtyard gardens.' },
]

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
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1)
  const totalSteps = 4
  const formRef = useRef<HTMLDivElement>(null)

  // STEP 1: IDENTITY & STRUCTURED ADDRESS
  const [name, setName] = useState('')
  const [clientName, setClientName] = useState('')
  const [description, setDescription] = useState('')
  const [countryCode, setCountryCode] = useState('IN')
  const [countryName, setCountryName] = useState('India')
  const [stateCode, setStateCode] = useState('MH')
  const [stateName, setStateName] = useState('Maharashtra')
  const [city, setCity] = useState('Alibaug')
  const [isManualCity, setIsManualCity] = useState(false)
  const [locality, setLocality] = useState('')
  const [streetAddress, setStreetAddress] = useState('')
  const [postalCode, setPostalCode] = useState('402201')

  // STEP 2: PLOT & SITE DETAILS
  const [plotArea, setPlotArea] = useState<number>(6000)
  const [plotUnit, setPlotUnit] = useState<'sq. ft.' | 'sq. m.'>('sq. ft.')
  const [plotLength, setPlotLength] = useState<number | ''>(80)
  const [plotWidth, setPlotWidth] = useState<number | ''>(75)
  const [plotShape, setPlotShape] = useState<PlotDetails['shape']>('Rectangular')
  const [facing, setFacing] = useState<PlotDetails['facing']>('North')
  const [roadFacingSide, setRoadFacingSide] = useState('North')
  const [roadAccessType, setRoadAccessType] = useState('30 ft asphalt road')
  const [landType, setLandType] = useState<PlotDetails['landType']>('Residential')
  const [ownershipStatus, setOwnershipStatus] = useState<PlotDetails['ownershipStatus']>('Owned')
  const [terrain, setTerrain] = useState<PlotDetails['terrain']>('Flat / Level')
  const [soilInfo, setSoilInfo] = useState<PlotDetails['soilInfo']>('Known')
  const [soilNotes, setSoilNotes] = useState('Standard clay loam with sound bearing capacity')
  const [drainage, setDrainage] = useState<PlotDetails['drainage']>('Well-drained')
  const [waterAvailability, setWaterAvailability] = useState<PlotDetails['waterAvailability']>('Municipal Connection Available')
  const [electricityAvailability, setElectricityAvailability] = useState<PlotDetails['electricityAvailability']>('3-Phase Grid Connected')
  const [attachments, setAttachments] = useState<SiteAttachment[]>([
    { id: 'mock-att-1', name: 'Site_Boundary_Survey.pdf', size: '2.4 MB', type: 'application/pdf', uploadedAt: '2026-03-20' }
  ])

  // STEP 3: HOUSE CONFIGURATION & ROOM PLANNING
  const [houseType, setHouseType] = useState<HouseType>('Detached single-family house')
  const [architecturalStyle, setArchitecturalStyle] = useState<ArchitecturalStyle>('Contemporary')
  
  // Floor-by-floor configuration
  const [floors, setFloors] = useState<FloorConfig[]>([
    {
      id: 'fl-init-1',
      floorKey: 'ground',
      name: 'Ground Floor',
      rooms: [
        { id: 'r-1', type: 'Living room', customName: 'Formal Living Room', quantity: 1, lengthFt: 22, widthFt: 18 },
        { id: 'r-2', type: 'Dining room', customName: 'Dining Room', quantity: 1, lengthFt: 16, widthFt: 14 },
        { id: 'r-3', type: 'Kitchen', customName: 'Modular Kitchen', quantity: 1, lengthFt: 14, widthFt: 12 },
        { id: 'r-4', type: 'Bedroom', customName: 'Guest Bedroom', quantity: 1, lengthFt: 16, widthFt: 14 },
        { id: 'r-5', type: 'Attached bathroom', customName: 'Guest Bath', quantity: 1, lengthFt: 9, widthFt: 7 },
        { id: 'r-6', type: 'Common bathroom', customName: 'Powder Room', quantity: 1, lengthFt: 7, widthFt: 5 },
        { id: 'r-7', type: 'Parking', customName: '2-Car Covered Portico', quantity: 1, lengthFt: 24, widthFt: 18 },
      ],
    },
    {
      id: 'fl-init-2',
      floorKey: 'first',
      name: 'First Floor',
      rooms: [
        { id: 'rm-8', type: 'Bedroom', customName: 'Primary Master Suite', quantity: 1, lengthFt: 22, widthFt: 18 },
        { id: 'rm-9', type: 'Attached bathroom', customName: 'Master Ensuite with Sunken Tub', quantity: 1, lengthFt: 12, widthFt: 10 },
        { id: 'rm-10', type: 'Bedroom', customName: 'Children Bedroom', quantity: 1, lengthFt: 16, widthFt: 15 },
        { id: 'rm-11', type: 'Attached bathroom', customName: 'Ensuite Bath', quantity: 1, lengthFt: 9, widthFt: 7 },
        { id: 'rm-12', type: 'Family lounge', customName: 'Private Family Lounge', quantity: 1, lengthFt: 16, widthFt: 14 },
        { id: 'rm-13', type: 'Balcony', customName: 'Covered Balcony Deck', quantity: 1, lengthFt: 20, widthFt: 8 },
      ],
    },
  ])

  // New room modal / inline addition state
  const [activeFloorIndex, setActiveFloorIndex] = useState<number>(0)
  const [newRoomType, setNewRoomType] = useState<RoomType>('Bedroom')
  const [newRoomName, setNewRoomName] = useState('')
  const [newRoomLength, setNewRoomLength] = useState<number | ''>('')
  const [newRoomWidth, setNewRoomWidth] = useState<number | ''>('')
  const [editingRoom, setEditingRoom] = useState<{ floorIdx: number; room: RoomItem } | null>(null)

  // STEP 4: REVIEW & TARGET BUDGET
  const [targetBudget, setTargetBudget] = useState<number>(25000000)
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>('INR')

  // Validation errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Country, State, City options
  const countryOptions = getAllCountries().map((c) => ({
    value: c.code,
    label: `${c.flag ? c.flag + ' ' : ''}${c.name}`,
    sub: c.code,
  }))

  const stateOptions = getStatesForCountry(countryCode).map((s) => ({
    value: s.code,
    label: s.name,
    sub: s.code,
  }))

  const cityOptions = getCitiesForState(countryCode, stateCode).map((c) => ({
    value: c.name,
    label: c.name,
  }))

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
    
    // Reset state & city
    const states = getStatesForCountry(newCode)
    if (states.length > 0) {
      setStateCode(states[0].code)
      setStateName(states[0].name)
      const cities = getCitiesForState(newCode, states[0].code)
      if (cities.length > 0) {
        setCity(cities[0].name)
        setIsManualCity(false)
      } else {
        setCity('')
        setIsManualCity(true)
      }
    } else {
      setStateCode('')
      setStateName('')
      setCity('')
      setIsManualCity(true)
    }
  }

  // State selection change
  const handleStateChange = (newCode: string) => {
    setStateCode(newCode)
    setStateName(getStateName(countryCode, newCode))
    
    // Reset city
    const cities = getCitiesForState(countryCode, newCode)
    if (cities.length > 0) {
      setCity(cities[0].name)
      setIsManualCity(false)
    } else {
      setCity('')
      setIsManualCity(true)
    }
  }

  // Floor management
  const handleAddFloor = () => {
    const floorNumber = floors.length + 1
    const newFloor: FloorConfig = {
      id: `fl-${Date.now()}`,
      floorKey: `level-${floorNumber}`,
      name: floorNumber === 3 ? 'Second Floor' : `Upper Level ${floorNumber - 1}`,
      rooms: [
        { id: `rm-${Date.now()}-1`, type: 'Bedroom', customName: 'Bedroom Suite', quantity: 1, lengthFt: 16, widthFt: 14 },
        { id: `rm-${Date.now()}-2`, type: 'Attached bathroom', customName: 'Ensuite Bath', quantity: 1, lengthFt: 9, widthFt: 7 },
      ],
    }
    setFloors([...floors, newFloor])
    setActiveFloorIndex(floors.length)
  }

  const handleRemoveFloor = (index: number) => {
    if (floors.length <= 1) return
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
      quantity: 1,
      lengthFt: typeof newRoomLength === 'number' ? newRoomLength : undefined,
      widthFt: typeof newRoomWidth === 'number' ? newRoomWidth : undefined,
    }

    const updated = [...floors]
    updated[floorIdx].rooms.push(newRoom)
    setFloors(updated)
    setNewRoomName('')
    setNewRoomLength('')
    setNewRoomWidth('')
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

  // Upload simulation
  const handleMockUpload = () => {
    const mockFile: SiteAttachment = {
      id: `att-${Date.now()}`,
      name: `Site_Document_${attachments.length + 1}.pdf`,
      size: `${(Math.random() * 3 + 1).toFixed(1)} MB`,
      type: 'application/pdf',
      uploadedAt: new Date().toISOString().split('T')[0],
    }
    setAttachments([...attachments, mockFile])
  }

  const handleRemoveAttachment = (id: string) => {
    setAttachments(attachments.filter((a) => a.id !== id))
  }

  // Compute room statistics
  const totalFloorsCount = floors.length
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
    } else if (step === 2) {
      if (!plotArea || plotArea <= 0) errs.plotArea = 'Please enter a valid plot area'
    } else if (step === 3) {
      if (floors.length === 0) errs.floors = 'At least one floor must be configured'
    }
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

  // Create Project Submission
  const handleSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      return
    }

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

    const newProject: Project = {
      id: `proj-${Date.now().toString(36)}`,
      name: name.trim(),
      clientName: clientName.trim(),
      description: description.trim() || `${houseType} residence in ${city}, ${stateName} configured across ${totalFloorsCount} floor level${totalFloorsCount > 1 ? 's' : ''}.`,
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
      status: 'In Planning',
      houseType,
      architecturalStyle,
      floorsConfig: floors,
      plotDetails: {
        area: plotArea,
        unit: plotUnit,
        length: typeof plotLength === 'number' ? plotLength : undefined,
        width: typeof plotWidth === 'number' ? plotWidth : undefined,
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
        // Legacy compatibility
        dimensions: plotLength && plotWidth ? `${plotLength} ft x ${plotWidth} ft` : `${Math.round(Math.sqrt(plotArea))} ft x ${Math.round(Math.sqrt(plotArea))} ft`,
        areaSqFt: plotUnit === 'sq. ft.' ? plotArea : Math.round(plotArea * 10.764),
        frontSetback: '18 ft',
        rearSetback: '15 ft',
        sideSetbacks: '10 ft each',
        maxGroundCoverage: '45%',
        zoningCode: 'R-1 Residential',
        fsiFar: '1.25',
      },
      targetBudget: targetBudget || 25000000,
      currency: selectedCurrency,
      budgetCategories: DEFAULT_BUDGET_CATEGORIES,
      budgetLineItems: [
        { id: `bli-${Date.now()}-1`, categoryId: 'cat-04', categoryName: 'Architectural and design fees', name: 'Comprehensive Master Planning & Working Drawings', plannedAllocation: Math.round(targetBudget * 0.08), estimatedCost: Math.round(targetBudget * 0.08), actualExpense: 0, status: 'Pending' },
        { id: `bli-${Date.now()}-2`, categoryId: 'cat-05', categoryName: 'Engineering and professional fees', name: 'Structural & MEP Engineering Consultation', plannedAllocation: Math.round(targetBudget * 0.04), estimatedCost: Math.round(targetBudget * 0.04), actualExpense: 0, status: 'Pending' },
        { id: `bli-${Date.now()}-3`, categoryId: 'cat-06', categoryName: 'Permits and approvals', name: 'Municipal Sanctions & Environmental Clearances', plannedAllocation: Math.round(targetBudget * 0.03), estimatedCost: Math.round(targetBudget * 0.03), actualExpense: 0, status: 'Pending' },
        { id: `bli-${Date.now()}-4`, categoryId: 'cat-07', categoryName: 'Excavation and foundation', name: 'Earthwork, Footings & Plinth Masonry', plannedAllocation: Math.round(targetBudget * 0.16), estimatedCost: Math.round(targetBudget * 0.16), actualExpense: 0, status: 'Pending' },
        { id: `bli-${Date.now()}-5`, categoryId: 'cat-08', categoryName: 'Structural work and concrete', name: 'RCC Superstructure, Slabs & Beams', plannedAllocation: Math.round(targetBudget * 0.28), estimatedCost: Math.round(targetBudget * 0.28), actualExpense: 0, status: 'Pending' },
        { id: `bli-${Date.now()}-6`, categoryId: 'cat-22', categoryName: 'Contingency', name: 'Project Contingency Reserve (10%)', plannedAllocation: Math.round(targetBudget * 0.10), estimatedCost: Math.round(targetBudget * 0.10), actualExpense: 0, status: 'Pending' },
      ],
      milestones: [
        { id: `m-${Date.now()}-1`, title: 'Topographical Survey & Site Demarcation', phase: 'Planning', status: 'In Progress', targetDate: new Date().toISOString().split('T')[0], notes: 'Site boundary verification' },
        { id: `m-${Date.now()}-2`, title: 'Concept Architecture & Room Schematics', phase: 'Design', status: 'Upcoming', targetDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0] },
        { id: `m-${Date.now()}-3`, title: 'Building Authority Permit Sanction', phase: 'Permits', status: 'Upcoming', targetDate: new Date(Date.now() + 75 * 86400000).toISOString().split('T')[0] },
        { id: `m-${Date.now()}-4`, title: 'Civil Foundation Groundbreaking', phase: 'Civil Work', status: 'Upcoming', targetDate: new Date(Date.now() + 115 * 86400000).toISOString().split('T')[0] },
      ],
      team: [
        { id: `t-${Date.now()}-1`, name: 'Studio Lead Architect', role: 'Principal Architect', company: 'OLTREX Architecture Atelier', email: 'architect@oltrex.design', phone: '+91 98200 00000', status: 'Active' },
        { id: `t-${Date.now()}-2`, name: clientName, role: 'Property Owner / Client', company: 'Private Homeowner', email: 'owner@contact.com', phone: '+91 98000 00000', status: 'Active' },
      ],
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      // Fallbacks for backwards compatibility
      location: formattedAddressStr,
      plotAreaSqFt: plotUnit === 'sq. ft.' ? plotArea : Math.round(plotArea * 10.764),
      floors: `${totalFloorsCount} Floor${totalFloorsCount > 1 ? 's' : ''}`,
      budget: targetBudget,
      spentBudget: 0,
    }

    onProjectCreated(newProject)
  }

  return (
    <div 
      className="max-w-4xl mx-auto px-4 sm:px-6 py-8"
      ref={formRef}
      onKeyDown={(e) => handleEnterKeyNavigation(e, formRef.current)}
      data-form-container="true"
    >
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#E5DED2]">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#576059] hover:text-[#262B27] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-serif uppercase tracking-wider text-[#AD8B5E]">
            Step {currentStep} of {totalSteps}
          </span>
        </div>
      </div>

      {/* Step Tracker Indicator */}
      <div className="mb-8">
        <div className="grid grid-cols-4 gap-2">
          {[
            { num: 1, label: 'Identity & Location' },
            { num: 2, label: 'Plot & Site Details' },
            { num: 3, label: 'House & Room Planning' },
            { num: 4, label: 'Review & Create' },
          ].map((s) => (
            <div key={s.num} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  currentStep >= s.num ? 'bg-[#29483D]' : 'bg-[#E5DED2]'
                }`}
              />
              <span
                className={`text-[11px] font-medium block truncate ${
                  currentStep >= s.num ? 'text-[#29483D] font-semibold' : 'text-[#838E85]'
                }`}
              >
                {s.num}. {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-[#FAF8F5] rounded-2xl border border-[#E5DED2] p-6 sm:p-10 shadow-xs">
        
        {/* ========================================================================= */}
        {/* STEP 1: PROJECT IDENTITY & STRUCTURED ADDRESS */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-serif font-semibold text-[#262B27]">Project Identity & Location</h2>
              <p className="text-xs text-[#576059] mt-1">
                Establish the project title, homeowner name, and complete structured geographical address.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">
                  Project Name <span className="text-red-600">*</span>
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
                  className={`w-full px-3.5 py-2.5 text-xs bg-white border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] transition-colors ${
                    errors.name ? 'border-red-400 bg-red-50/20' : 'border-[#E5DED2]'
                  }`}
                />
                {errors.name && <p className="text-[11px] text-red-600 mt-1">{errors.name}</p>}
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">
                  Client / Homeowner Name <span className="text-red-600">*</span>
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
                  className={`w-full px-3.5 py-2.5 text-xs bg-white border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] transition-colors ${
                    errors.clientName ? 'border-red-400 bg-red-50/20' : 'border-[#E5DED2]'
                  }`}
                />
                {errors.clientName && <p className="text-[11px] text-red-600 mt-1">{errors.clientName}</p>}
              </div>

              {/* Country Selection */}
              <div className="space-y-1.5">
                <SearchableSelect
                  label="Country"
                  required
                  value={countryCode}
                  options={countryOptions}
                  onChange={handleCountryChange}
                  placeholder="Search and select country..."
                  error={errors.countryCode}
                />
              </div>

              {/* State / Province Selection */}
              <div className="space-y-1.5">
                <SearchableSelect
                  label="State / Province / Region"
                  required
                  value={stateCode}
                  options={stateOptions}
                  onChange={handleStateChange}
                  placeholder="Select state/province..."
                  disabled={stateOptions.length === 0}
                  error={errors.stateName}
                />
              </div>

              {/* City / Town Selection */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-[#262B27]">
                    City / Town <span className="text-red-600">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsManualCity(!isManualCity)}
                    className="text-[11px] text-[#AD8B5E] hover:underline"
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
                    className={`w-full px-3.5 py-2.5 text-xs bg-white border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] transition-colors ${
                      errors.city ? 'border-red-400 bg-red-50/20' : 'border-[#E5DED2]'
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
                    placeholder="Search city/town..."
                    disabled={cityOptions.length === 0}
                    error={errors.city}
                  />
                )}
                {errors.city && <p className="text-[11px] text-red-600 mt-1">{errors.city}</p>}
              </div>

              {/* PIN / ZIP / Postal Code */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">
                  {getPostalLabel(countryCode)} <span className="text-red-600">*</span>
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
                  className={`w-full px-3.5 py-2.5 text-xs bg-white border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] transition-colors font-mono ${
                    errors.postalCode ? 'border-red-400 bg-red-50/20' : 'border-[#E5DED2]'
                  }`}
                />
                {errors.postalCode && <p className="text-[11px] text-red-600 mt-1">{errors.postalCode}</p>}
              </div>

              {/* Locality / Area (optional) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">
                  Locality / Neighborhood <span className="text-neutral-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Awas Beach Corridor or Jubilee Hills"
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D]"
                />
              </div>

              {/* Street Address (optional) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">
                  Street / Plot Address <span className="text-neutral-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="e.g. Plot No. 18, Chondi Road"
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D]"
                />
              </div>

              {/* Brief Description */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">
                  Project Vision & Aspirations <span className="text-neutral-400 font-normal">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your design aspirations, climatic preferences, natural light priorities, or family lifestyle needs..."
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] leading-relaxed"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: PLOT & SITE DETAILS (A: Plot Info, Survey, Utilities) */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-serif font-semibold text-[#262B27]">Plot & Site Details</h2>
              <p className="text-xs text-[#576059] mt-1">
                Enter site dimensions, physical orientation, terrain, and utility infrastructure readiness.
              </p>
            </div>

            {/* Disclaimer Alert */}
            <div className="p-3.5 rounded-xl bg-[#DCE5DC]/40 border border-[#DCE5DC] flex items-start gap-2.5 text-xs text-[#29483D]">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#29483D] mt-0.5" />
              <p className="leading-relaxed">
                <strong>Planning Disclaimer:</strong> OLTREX assists in architectural planning and data organization. 
                We do not claim to verify legal land ownership title, geotechnical soil suitability, or statutory municipal construction feasibility.
              </p>
            </div>

            {/* Section A: Plot Geometry & Area */}
            <div className="space-y-4">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                1. Plot Dimensions & Boundaries
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">
                    Plot Area <span className="text-red-600">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={100}
                      step={50}
                      required
                      value={plotArea}
                      onChange={(e) => setPlotArea(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] font-mono"
                    />
                    <select
                      value={plotUnit}
                      onChange={(e) => setPlotUnit(e.target.value as 'sq. ft.' | 'sq. m.')}
                      className="px-2.5 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                    >
                      <option value="sq. ft.">sq. ft.</option>
                      <option value="sq. m.">sq. m.</option>
                    </select>
                  </div>
                  {errors.plotArea && <p className="text-[11px] text-red-600 mt-1">{errors.plotArea}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">
                    Length ({plotUnit === 'sq. ft.' ? 'ft' : 'm'}) <span className="text-neutral-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={plotLength}
                    onChange={(e) => handleDimensionChange(e.target.value ? Number(e.target.value) : '', plotWidth)}
                    placeholder="e.g. 80"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">
                    Width ({plotUnit === 'sq. ft.' ? 'ft' : 'm'}) <span className="text-neutral-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={plotWidth}
                    onChange={(e) => handleDimensionChange(plotLength, e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 75"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D] focus:border-[#29483D] font-mono"
                  />
                </div>
              </div>

              {plotLength && plotWidth && (
                <p className="text-[11px] text-[#29483D] bg-[#DCE5DC]/30 px-3 py-1.5 rounded-md border border-[#DCE5DC]">
                  Calculated area from dimensions: <strong className="font-mono">{Number(plotLength) * Number(plotWidth)} {plotUnit}</strong>
                </p>
              )}
            </div>

            {/* Section B: Shape, Orientation & Road Access */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">Plot Shape</label>
                <select
                  value={plotShape}
                  onChange={(e) => setPlotShape(e.target.value as PlotDetails['shape'])}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                >
                  <option value="Rectangular">Rectangular</option>
                  <option value="Square">Square</option>
                  <option value="Corner Plot">Corner Plot (Dual Road)</option>
                  <option value="Irregular">Irregular</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">Primary Solar Facing</label>
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value as PlotDetails['facing'])}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                >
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

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">Road Facing Side</label>
                <select
                  value={roadFacingSide}
                  onChange={(e) => setRoadFacingSide(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                >
                  <option value="North">North Side</option>
                  <option value="South">South Side</option>
                  <option value="East">East Side</option>
                  <option value="West">West Side</option>
                  <option value="North & West">North & West (Corner)</option>
                  <option value="South & East">South & East (Corner)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#262B27]">Road Access Width / Type</label>
                <input
                  type="text"
                  value={roadAccessType}
                  onChange={(e) => setRoadAccessType(e.target.value)}
                  placeholder="e.g. 30 ft municipal asphalt road"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                />
              </div>
            </div>

            {/* Section C: Land Ownership & Site Conditions */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                2. Land Profile & Geotechnical Conditions
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Land Zoning / Type</label>
                  <select
                    value={landType}
                    onChange={(e) => setLandType(e.target.value as PlotDetails['landType'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
                    <option value="Residential">Residential</option>
                    <option value="Agricultural">Agricultural (Conversion in process)</option>
                    <option value="Mixed-Use">Mixed-Use</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Other">Other</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Ownership Status</label>
                  <select
                    value={ownershipStatus}
                    onChange={(e) => setOwnershipStatus(e.target.value as PlotDetails['ownershipStatus'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
                    <option value="Owned">Owned (Title Deed in Hand)</option>
                    <option value="In Process of Purchase">In Process of Purchase</option>
                    <option value="Leased">Leased / Long-term</option>
                    <option value="Not Acquired Yet">Not Acquired Yet</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Site Terrain</label>
                  <select
                    value={terrain}
                    onChange={(e) => setTerrain(e.target.value as PlotDetails['terrain'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
                    <option value="Flat / Level">Flat / Level</option>
                    <option value="Gently Sloped">Gently Sloped (2-5%)</option>
                    <option value="Steep Hillside">Steep Hillside</option>
                    <option value="Uneven / Contoured">Uneven / Contoured</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Soil Profile Status</label>
                  <select
                    value={soilInfo}
                    onChange={(e) => setSoilInfo(e.target.value as PlotDetails['soilInfo'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
                    <option value="Assessment Report Available">Assessment Report Available</option>
                    <option value="Known">Known (Prior construction on neighboring plot)</option>
                    <option value="Unknown">Unknown (Soil investigation pending)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Drainage & Water Runoff</label>
                  <select
                    value={drainage}
                    onChange={(e) => setDrainage(e.target.value as PlotDetails['drainage'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
                    <option value="Well-drained">Well-drained (Natural slope away from plinth)</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Prone to Waterlogging">Low-lying / Prone to Monsoon Waterlogging</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>
              </div>

              {soilInfo !== 'Unknown' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Soil Stratum Notes</label>
                  <input
                    type="text"
                    value={soilNotes}
                    onChange={(e) => setSoilNotes(e.target.value)}
                    placeholder="e.g. Red gravelly soil over solid basalt at 2.5m depth"
                    className="w-full px-3.5 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  />
                </div>
              )}
            </div>

            {/* Section D: Utilities Infrastructure */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                3. Utilities & Grid Connectivity
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Water Availability</label>
                  <select
                    value={waterAvailability}
                    onChange={(e) => setWaterAvailability(e.target.value as PlotDetails['waterAvailability'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
                    <option value="Municipal Connection Available">Municipal Mains Supply Available</option>
                    <option value="Borewell on Site">Existing Borewell on Site</option>
                    <option value="Water Tanker Required">Water Tanker Required</option>
                    <option value="Connection Pending">Connection Pending Application</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#262B27]">Electricity Connection</label>
                  <select
                    value={electricityAvailability}
                    onChange={(e) => setElectricityAvailability(e.target.value as PlotDetails['electricityAvailability'])}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5DED2] rounded-lg focus:outline-none text-[#262B27]"
                  >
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
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                    4. Site Surveys & Document Uploads
                  </h3>
                  <p className="text-[11px] text-[#576059]">Attach contour maps, Google Earth KMZ, or soil bore test PDFs.</p>
                </div>
                <button
                  type="button"
                  onClick={handleMockUpload}
                  className="px-3 py-1.5 text-xs font-medium text-[#29483D] bg-[#DCE5DC]/50 hover:bg-[#DCE5DC] rounded-lg border border-[#DCE5DC] transition-colors flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Attach Document</span>
                </button>
              </div>

              {attachments.length === 0 ? (
                <div className="p-6 border border-dashed border-[#E5DED2] rounded-xl text-center text-xs text-neutral-400">
                  No survey attachments uploaded yet. You can attach contour plans or photos now or in the workspace.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="p-3 bg-white border border-[#E5DED2] rounded-lg flex items-center justify-between gap-2 shadow-xs"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <FileText className="w-4 h-4 text-[#AD8B5E] shrink-0" />
                        <div className="truncate">
                          <span className="text-xs font-medium text-[#262B27] block truncate">{att.name}</span>
                          <span className="text-[10px] text-neutral-400 font-mono">{att.size} • Uploaded {att.uploadedAt}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        className="p-1 text-neutral-400 hover:text-red-600 rounded transition-colors"
                        title="Delete attachment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-serif font-semibold text-[#262B27]">House Configuration & Room Planning</h2>
              <p className="text-xs text-[#576059] mt-1">
                Select your building typology, architectural style, and configure your building floor by floor.
              </p>
            </div>

            {/* 1. House Type Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                  1. House Typology
                </label>
                <span className="text-xs text-neutral-400">Select one typology</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {HOUSE_TYPES.map((item) => (
                  <div
                    key={item.type}
                    onClick={() => setHouseType(item.type)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      houseType === item.type
                        ? 'border-[#29483D] bg-[#DCE5DC]/30 ring-1 ring-[#29483D]'
                        : 'border-[#E5DED2] bg-white hover:border-[#AD8B5E]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-[#262B27]">{item.type}</span>
                      <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-[#FAF8F5] text-[#29483D] border border-[#E5DED2]">
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#576059] leading-relaxed line-clamp-2">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Architectural Style Selection */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                  2. Architectural Style
                </label>
                <span className="text-xs text-neutral-400">Select intended aesthetic language</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ARCHITECTURAL_STYLES.map((item) => (
                  <div
                    key={item.style}
                    onClick={() => setArchitecturalStyle(item.style)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      architecturalStyle === item.style
                        ? 'border-[#29483D] bg-[#DCE5DC]/30 ring-1 ring-[#29483D]'
                        : 'border-[#E5DED2] bg-white hover:border-[#AD8B5E]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#262B27] block mb-1">{item.style}</span>
                    <p className="text-[11px] text-[#576059] leading-relaxed line-clamp-2">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Automatic Room & Floor Statistics Bar */}
            <div className="p-4 rounded-xl bg-[#29483D] text-[#F5F2EA] shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#DCE5DC] block">Building Program Summary</span>
                  <span className="font-serif text-base font-semibold text-white">
                    {totalFloorsCount} Floor Level{totalFloorsCount > 1 ? 's' : ''} • {totalBedrooms} Bedrooms • {totalBathrooms} Bathrooms
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded bg-[#1F382F] text-[#DCE5DC]">
                    Total Rooms: {totalRooms}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Floor-by-Floor Management & Room Allocation */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                    3. Floor-wise Room Allocation
                  </h3>
                  <p className="text-[11px] text-[#576059]">Add or rename floors, and allocate specific rooms per floor.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddFloor}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Floor Level</span>
                </button>
              </div>

              {/* Floor Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#E5DED2]">
                {floors.map((floor, idx) => (
                  <button
                    key={floor.id}
                    type="button"
                    onClick={() => setActiveFloorIndex(idx)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-t-lg transition-all flex items-center gap-2 whitespace-nowrap ${
                      activeFloorIndex === idx
                        ? 'bg-white border-t border-l border-r border-[#E5DED2] text-[#29483D] font-bold shadow-xs'
                        : 'text-[#576059] hover:text-[#262B27] hover:bg-[#DCE5DC]/40'
                    }`}
                  >
                    <span>{floor.name}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#E5DED2] text-[#262B27] font-mono">
                      {floor.rooms.length}
                    </span>
                  </button>
                ))}
              </div>

              {/* Active Floor Content */}
              {floors[activeFloorIndex] && (
                <div className="bg-white rounded-xl border border-[#E5DED2] p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5DED2]">
                    <div className="flex-1 max-w-sm">
                      <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">
                        Floor Name
                      </label>
                      <input
                        type="text"
                        value={floors[activeFloorIndex].name}
                        onChange={(e) => handleFloorNameChange(activeFloorIndex, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold text-[#262B27] bg-[#FAF8F5] border border-[#E5DED2] rounded-md focus:outline-none focus:ring-1 focus:ring-[#29483D]"
                      />
                    </div>

                    {floors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFloor(activeFloorIndex)}
                        className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 self-start sm:self-auto px-2 py-1 rounded hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Floor</span>
                      </button>
                    )}
                  </div>

                  {/* Rooms list on this floor */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold text-[#262B27] block">
                      Rooms on {floors[activeFloorIndex].name} ({floors[activeFloorIndex].rooms.length})
                    </span>

                    {floors[activeFloorIndex].rooms.length === 0 ? (
                      <p className="text-xs text-neutral-400 py-3 text-center">No rooms allocated to this floor yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {floors[activeFloorIndex].rooms.map((room) => (
                          <div
                            key={room.id}
                            className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E5DED2] flex items-center justify-between gap-3 text-xs"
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
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setEditingRoom({ floorIdx: activeFloorIndex, room: { ...room } })}
                                className="p-1 text-[#576059] hover:text-[#29483D] rounded transition-colors"
                                title="Edit room"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveRoom(activeFloorIndex, room.id)}
                                className="p-1 text-neutral-400 hover:text-red-600 rounded transition-colors"
                                title="Remove room"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Inline Add Room form */}
                  <div className="pt-4 border-t border-[#E5DED2] bg-[#FAF8F5]/60 p-4 rounded-xl space-y-3">
                    <span className="text-xs font-semibold text-[#29483D] block">
                      + Add a Room to {floors[activeFloorIndex].name}
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Room Type</label>
                        <select
                          value={newRoomType}
                          onChange={(e) => setNewRoomType(e.target.value as RoomType)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                        >
                          {ROOM_TYPE_OPTIONS.map((rt) => (
                            <option key={rt} value={rt}>{rt}</option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Custom Name / Label</label>
                        <input
                          type="text"
                          value={newRoomName}
                          onChange={(e) => setNewRoomName(e.target.value)}
                          placeholder="e.g. Master Bedroom"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                        />
                      </div>

                      <div className="sm:col-span-1 flex gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Length (ft)</label>
                          <input
                            type="number"
                            min={0}
                            value={newRoomLength}
                            onChange={(e) => setNewRoomLength(e.target.value ? Number(e.target.value) : '')}
                            placeholder="16"
                            className="w-full px-2 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-md text-[#262B27] font-mono"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Width (ft)</label>
                          <input
                            type="number"
                            min={0}
                            value={newRoomWidth}
                            onChange={(e) => setNewRoomWidth(e.target.value ? Number(e.target.value) : '')}
                            placeholder="14"
                            className="w-full px-2 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-md text-[#262B27] font-mono"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-1 flex items-end">
                        <button
                          type="button"
                          onClick={() => handleAddRoomToFloor(activeFloorIndex)}
                          className="w-full py-1.5 text-xs font-semibold text-white bg-[#29483D] hover:bg-[#1F382F] rounded-md transition-colors"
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
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-serif font-semibold text-[#262B27]">Review Project Brief</h2>
              <p className="text-xs text-[#576059] mt-1">
                Confirm your site details and architectural spatial program before initializing the workspace.
              </p>
            </div>

            {/* Review Cards Grid */}
            <div className="space-y-4">
              {/* Card 1: Identity & Location */}
              <div className="bg-white rounded-xl border border-[#E5DED2] p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E5DED2]">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                    1. Identity & Location
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs text-[#29483D] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Project Name</span>
                    <span className="font-semibold text-[#262B27] text-sm block mt-0.5">{name}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Homeowner / Client</span>
                    <span className="font-medium text-[#262B27] block mt-0.5">{clientName}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">City & State</span>
                    <span className="font-medium text-[#262B27] block mt-0.5">{city}, {stateName}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Country & {getPostalLabel(countryCode)}</span>
                    <span className="font-medium text-[#262B27] block mt-0.5">{countryName} • {postalCode}</span>
                  </div>
                </div>

                {description && (
                  <p className="text-xs text-[#576059] pt-2 border-t border-[#E5DED2]/40 italic">
                    "{description}"
                  </p>
                )}
              </div>

              {/* Card 2: Plot & Site Details */}
              <div className="bg-white rounded-xl border border-[#E5DED2] p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E5DED2]">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                    2. Plot & Site Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-xs text-[#29483D] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Plot Area</span>
                    <span className="font-semibold text-[#262B27] text-sm block mt-0.5">
                      {plotArea.toLocaleString()} {plotUnit}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Facing Orientation</span>
                    <span className="font-medium text-[#262B27] block mt-0.5">{facing} facing</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Terrain & Drainage</span>
                    <span className="font-medium text-[#262B27] block mt-0.5">{terrain} • {drainage}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Road Access</span>
                    <span className="font-medium text-[#262B27] block mt-0.5">{roadFacingSide} ({roadAccessType})</span>
                  </div>
                </div>
              </div>

              {/* Card 3: House Typology & Spatial Allocation */}
              <div className="bg-white rounded-xl border border-[#E5DED2] p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E5DED2]">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#AD8B5E]">
                    3. House Configuration & Room Program
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="text-xs text-[#29483D] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">House Typology</span>
                    <span className="font-semibold text-[#262B27] block mt-0.5">{houseType}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Architectural Style</span>
                    <span className="font-semibold text-[#262B27] block mt-0.5">{architecturalStyle}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Total Floors</span>
                    <span className="font-semibold text-[#262B27] block mt-0.5">{totalFloorsCount} Floor Levels</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] block">Bedrooms / Bathrooms</span>
                    <span className="font-semibold text-[#262B27] block mt-0.5">{totalBedrooms} Beds • {totalBathrooms} Baths</span>
                  </div>
                </div>

                {/* Floor summaries breakdown */}
                <div className="pt-2 border-t border-[#E5DED2]/60 space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">Floor Breakdown</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {floors.map((fl) => (
                      <div key={fl.id} className="p-2.5 rounded bg-[#FAF8F5] border border-[#E5DED2]">
                        <span className="font-semibold text-[#262B27] block text-xs">{fl.name}</span>
                        <p className="text-[11px] text-[#576059] truncate mt-0.5">
                          {fl.rooms.map((r) => r.customName).join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Initial Project Target Budget Notice */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DED2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-[#262B27]">Target Budget & Currency</h4>
                  <p className="text-[11px] text-[#576059] mt-0.5">
                    Set your target capital. You will manage line items, categories, and contractor commitments in the separate Workspace Budget module.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedCurrencyCode}
                    onChange={(e) => setSelectedCurrencyCode(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-lg text-[#262B27] font-semibold"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min={100000}
                    step={100000}
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(Number(e.target.value))}
                    className="w-36 px-2.5 py-1.5 text-xs bg-white border border-[#E5DED2] rounded-lg text-[#262B27] font-mono font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* BOTTOM ACTION BAR */}
        {/* ========================================================================= */}
        <div className="mt-8 pt-5 border-t border-[#E5DED2] flex items-center justify-between">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#262B27] hover:bg-[#DCE5DC]/50 rounded-lg transition-colors border border-[#E5DED2]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-medium text-[#576059] hover:text-[#262B27] transition-colors"
            >
              Cancel
            </button>

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
              >
                <Check className="w-4 h-4" />
                <span>Create Project & Open Workspace</span>
              </button>
            )}
          </div>
        </div>

        {/* Room Edit Modal */}
        {editingRoom && (
          <div className="fixed inset-0 z-50 bg-[#262B27]/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E5DED2] p-6 max-w-sm w-full shadow-xl space-y-4 text-xs">
              <div className="border-b border-[#E5DED2] pb-3">
                <h4 className="text-sm font-serif font-semibold text-[#262B27]">Edit Room Specification</h4>
                <p className="text-[11px] text-[#576059]">Modify room name, category, or floor dimensions.</p>
              </div>

              <form onSubmit={handleUpdateRoom} className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Room Type</label>
                  <select
                    value={editingRoom.room.type}
                    onChange={(e) =>
                      setEditingRoom({
                        ...editingRoom,
                        room: { ...editingRoom.room, type: e.target.value as RoomType },
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                  >
                    {ROOM_TYPE_OPTIONS.map((rt) => (
                      <option key={rt} value={rt}>{rt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Custom Room Name</label>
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
                    className="w-full px-2.5 py-1.5 bg-white border border-[#E5DED2] rounded-md text-[#262B27]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Length (ft)</label>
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
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5DED2] rounded-md text-[#262B27] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Width (ft)</label>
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
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5DED2] rounded-md text-[#262B27] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 mb-1">Quantity</label>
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
                    className="w-full px-2.5 py-1.5 bg-white border border-[#E5DED2] rounded-md text-[#262B27] font-mono"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5DED2]">
                  <button
                    type="button"
                    onClick={() => setEditingRoom(null)}
                    className="px-3 py-1.5 text-xs text-[#576059] hover:bg-[#FAF8F5] rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
