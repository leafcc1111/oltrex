import type { Project } from '../types/project'
import { DEFAULT_BUDGET_CATEGORIES } from './budgetCategories'

export const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'proj-malabar-01',
    name: 'The Malabar Courtyard House',
    clientName: 'Rajesh & Ananya Kothari',
    description: 'A coastal residence in Alibaug organized around a central rainwater kund and mature frangipani courtyard. Features laterite stone masonry, exposed concrete slabs, and deep wrap-around verandas to catch Arabian Sea breezes.',
    address: {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      city: 'Alibaug',
      locality: 'Awas Beach Road',
      streetAddress: 'Plot 18, Chondi-Awas Corridor',
      postalCode: '402201',
      postalLabel: 'PIN Code',
    },
    status: 'Under Construction',
    houseType: 'Courtyard house',
    architecturalStyle: 'Traditional',
    targetBudget: 42000000, // ₹4.20 Crore
    currency: {
      code: 'INR',
      symbol: '₹',
      name: 'Indian Rupee (INR)',
    },
    isSampleData: true,
    createdAt: '2026-01-15',
    updatedAt: '2026-03-28',
    targetCompletionDate: '2026-12-20',
    plotDetails: {
      area: 9200,
      unit: 'sq. ft.',
      length: 115,
      width: 80,
      shape: 'Rectangular',
      facing: 'West',
      roadFacingSide: 'West',
      roadAccessType: '30 ft asphalt coastal road',
      landType: 'Residential',
      ownershipStatus: 'Owned',
      terrain: 'Flat / Level',
      soilInfo: 'Assessment Report Available',
      soilNotes: 'Coastal sand-silt over dense basalt rock strata at 2.4m depth.',
      drainage: 'Well-drained',
      waterAvailability: 'Borewell on Site',
      electricityAvailability: '3-Phase Grid Connected',
      attachments: [
        { id: 'att-1', name: 'Site_Contour_Laser_Survey_2026.pdf', size: '4.2 MB', type: 'application/pdf', uploadedAt: '2026-01-18' },
        { id: 'att-2', name: 'Soil_Borehole_Test_Report.pdf', size: '2.8 MB', type: 'application/pdf', uploadedAt: '2026-01-22' },
      ],
      // Legacy compatibility
      dimensions: '80 ft x 115 ft',
      areaSqFt: 9200,
      frontSetback: '20 ft',
      rearSetback: '15 ft',
      sideSetbacks: '12 ft each',
      maxGroundCoverage: '40%',
      zoningCode: 'R-2 Low Density Coastal',
      fsiFar: '1.20',
    },
    floorsConfig: [
      {
        id: 'fl-1',
        floorKey: 'ground',
        name: 'Ground Floor (Veranda & Living Level)',
        rooms: [
          { id: 'rm-1', type: 'Living room', customName: 'Central Courtyard & Formal Baithak', quantity: 1, lengthFt: 28, widthFt: 22, notes: 'Direct opening to central reflection pool' },
          { id: 'rm-2', type: 'Dining room', customName: 'Veranda Dining Pavilion', quantity: 1, lengthFt: 18, widthFt: 14 },
          { id: 'rm-3', type: 'Kitchen', customName: 'Chef Kitchen & Spice Scullery', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-4', type: 'Bedroom', customName: 'Ground Guest Suite', quantity: 1, lengthFt: 18, widthFt: 16 },
          { id: 'rm-5', type: 'Attached bathroom', customName: 'Garden Bath with Open Sky Shower', quantity: 1, lengthFt: 12, widthFt: 10 },
          { id: 'rm-6', type: 'Common bathroom', customName: 'Powder Room', quantity: 1, lengthFt: 8, widthFt: 6 },
          { id: 'rm-7', type: 'Storage room', customName: 'Pantry & Dry Storage', quantity: 1, lengthFt: 10, widthFt: 8 },
          { id: 'rm-8', type: 'Utility / laundry room', customName: 'Service Yard & Utility', quantity: 1, lengthFt: 12, widthFt: 8 },
          { id: 'rm-9', type: 'Parking', customName: '3-Car Covered Portico', quantity: 1, lengthFt: 30, widthFt: 20 },
        ],
      },
      {
        id: 'fl-2',
        floorKey: 'first',
        name: 'First Floor (Private Family Suites)',
        rooms: [
          { id: 'rm-10', type: 'Bedroom', customName: 'Master Suite with Sea-Facing Deck', quantity: 1, lengthFt: 24, widthFt: 18, notes: 'Includes walk-in louvered dressing room' },
          { id: 'rm-11', type: 'Attached bathroom', customName: 'Master Ensuite with Sunken Tub', quantity: 1, lengthFt: 14, widthFt: 12 },
          { id: 'rm-12', type: 'Bedroom', customName: 'Daughter Ensuite Bedroom', quantity: 1, lengthFt: 18, widthFt: 16 },
          { id: 'rm-13', type: 'Attached bathroom', customName: 'Ensuite Bath', quantity: 1, lengthFt: 10, widthFt: 8 },
          { id: 'rm-14', type: 'Bedroom', customName: 'Son Ensuite Bedroom', quantity: 1, lengthFt: 18, widthFt: 16 },
          { id: 'rm-15', type: 'Attached bathroom', customName: 'Ensuite Bath', quantity: 1, lengthFt: 10, widthFt: 8 },
          { id: 'rm-16', type: 'Study / home office', customName: 'Architectural Library / Studio', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-17', type: 'Balcony', customName: 'Wrap-Around Shaded Gallery', quantity: 1, lengthFt: 36, widthFt: 8 },
        ],
      },
      {
        id: 'fl-3',
        floorKey: 'terrace',
        name: 'Terrace & Solar Roof',
        rooms: [
          { id: 'rm-18', type: 'Terrace', customName: 'Sunset Gazebo Deck', quantity: 1, lengthFt: 32, widthFt: 20, notes: 'Planter boxes and clay tile waterproofing' },
        ],
      },
    ],
    budgetCategories: DEFAULT_BUDGET_CATEGORIES,
    budgetLineItems: [
      { id: 'bli-1', categoryId: 'cat-04', categoryName: 'Architectural and design fees', name: 'Comprehensive Master Planning & Working Drawings', plannedAllocation: 3200000, estimatedCost: 3200000, actualExpense: 3200000, status: 'Paid', notes: 'Design signoff completed' },
      { id: 'bli-2', categoryId: 'cat-05', categoryName: 'Engineering and professional fees', name: 'Structural, MEP & Geotechnical Engineering', plannedAllocation: 1400000, estimatedCost: 1400000, actualExpense: 1400000, status: 'Paid' },
      { id: 'bli-3', categoryId: 'cat-06', categoryName: 'Permits and approvals', name: 'Gram Panchayat & Coastal Collector Approvals', plannedAllocation: 850000, estimatedCost: 850000, actualExpense: 850000, status: 'Paid' },
      { id: 'bli-4', categoryId: 'cat-07', categoryName: 'Excavation and foundation', name: 'Raft Foundation & Plinth Masonry in Hard Rock', plannedAllocation: 5200000, estimatedCost: 5100000, actualExpense: 5050000, status: 'Paid' },
      { id: 'bli-5', categoryId: 'cat-08', categoryName: 'Structural work and concrete', name: 'RCC Framing & Exposed Concrete Ceilings', plannedAllocation: 8800000, estimatedCost: 8800000, actualExpense: 6200000, status: 'Committed' },
      { id: 'bli-6', categoryId: 'cat-09', categoryName: 'Walls and masonry', name: 'Alibaug Local Laterite Stone Dressing & AAC Infill', plannedAllocation: 3800000, estimatedCost: 3900000, actualExpense: 1800000, status: 'Committed' },
      { id: 'bli-7', categoryId: 'cat-11', categoryName: 'Doors and windows', name: 'Burma Teakwood Framed Pivot Doors & Low-E Glazing', plannedAllocation: 4400000, estimatedCost: 4400000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-8', categoryId: 'cat-12', categoryName: 'Plumbing', name: 'PEX Piping, Water Softener & Rainwater Harvesting', plannedAllocation: 2400000, estimatedCost: 2400000, actualExpense: 400000, status: 'Committed' },
      { id: 'bli-9', categoryId: 'cat-13', categoryName: 'Electrical work', name: '3-Phase Wiring, VRV Provisioning & Solar Inverter', plannedAllocation: 3100000, estimatedCost: 3100000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-10', categoryId: 'cat-22', categoryName: 'Contingency', name: 'Site Contingency Reserve (10%)', plannedAllocation: 4200000, estimatedCost: 4200000, actualExpense: 0, status: 'Pending' },
    ],
    milestones: [
      { id: 'm-1', title: 'Site Contour Survey & Soil Report', phase: 'Planning', status: 'Completed', targetDate: '2026-01-25', notes: 'Verified and signed off by structural engineer' },
      { id: 'm-2', title: 'Municipal Sanction & Collector NOC', phase: 'Permits', status: 'Completed', targetDate: '2026-02-28', notes: 'NOC issued' },
      { id: 'm-3', title: 'Foundation & Earth Retention', phase: 'Civil Work', status: 'Completed', targetDate: '2026-04-10' },
      { id: 'm-4', title: 'RCC Superstructure & Slab Casting', phase: 'Structure', status: 'In Progress', targetDate: '2026-07-15', notes: 'First-floor slab in progress' },
      { id: 'm-5', title: 'Laterite Stone Envelope & Veranda Carpentry', phase: 'Finishes', status: 'Upcoming', targetDate: '2026-09-30' },
      { id: 'm-6', title: 'Testing, Commissioning & Handover', phase: 'Handover', status: 'Upcoming', targetDate: '2026-12-20' },
    ],
    team: [
      { id: 't-1', name: 'Aarav Mehta', role: 'Principal Architect', company: 'Mehta Studio of Architecture', email: 'aarav@mehtastudio.in', phone: '+91 98200 11223', status: 'Active' },
      { id: 't-2', name: 'Girish Kulkarni', role: 'Structural Engineer', company: 'Kulkarni Structural Consultants', email: 'girish@kulkarnistruct.com', phone: '+91 98211 44556', status: 'Active' },
      { id: 't-3', name: 'Mahesh Patil', role: 'Civil Contractor / Site Engineer', company: 'Konkan Masterbuilders Pvt Ltd', email: 'patil@konkanbuilders.com', phone: '+91 94220 88990', status: 'Active' },
    ],
  },
  {
    id: 'proj-deodar-02',
    name: 'The Deodar Pavilion',
    clientName: 'Vikramaditya Singhania',
    description: 'A stepped hillside retreat nestled in Himalayan deodar cedar forests in Kasauli. Features exposed local schist stone, cantilevers in structural steel, and floor-to-ceiling double-glazed thermal panels facing mountain sunsets.',
    address: {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'HP',
      stateName: 'Himachal Pradesh',
      city: 'Kasauli',
      locality: 'Upper Mall Ridge',
      streetAddress: 'Pine Ridge Estate, Old Kalka Road',
      postalCode: '173204',
      postalLabel: 'PIN Code',
    },
    status: 'In Planning',
    houseType: 'Detached single-family house',
    architecturalStyle: 'Modern minimalist',
    targetBudget: 28000000, // ₹2.80 Crore
    currency: {
      code: 'INR',
      symbol: '₹',
      name: 'Indian Rupee (INR)',
    },
    isSampleData: true,
    createdAt: '2026-02-10',
    updatedAt: '2026-03-25',
    targetCompletionDate: '2027-04-15',
    plotDetails: {
      area: 6800,
      unit: 'sq. ft.',
      length: 85,
      width: 80,
      shape: 'Irregular',
      facing: 'South-West',
      roadFacingSide: 'North',
      roadAccessType: '24 ft hill road',
      landType: 'Residential',
      ownershipStatus: 'Owned',
      terrain: 'Steep Hillside',
      soilInfo: 'Assessment Report Available',
      soilNotes: 'Himalayan limestone bedrock with stable sandstone outcropping.',
      drainage: 'Well-drained',
      waterAvailability: 'Municipal Connection Available',
      electricityAvailability: '3-Phase Grid Connected',
      attachments: [
        { id: 'att-3', name: 'Hillside_Topographical_Survey.pdf', size: '5.1 MB', type: 'application/pdf', uploadedAt: '2026-02-12' },
      ],
      dimensions: '80 ft x 85 ft irregular',
      areaSqFt: 6800,
      frontSetback: '18 ft',
      rearSetback: '20 ft',
      sideSetbacks: '10 ft each',
      maxGroundCoverage: '35%',
      zoningCode: 'HP-Hill-Res-1',
      fsiFar: '0.90',
    },
    floorsConfig: [
      {
        id: 'fl-21',
        floorKey: 'ground',
        name: 'Lower Level (Living & Valley Overlook)',
        rooms: [
          { id: 'rm-21', type: 'Living room', customName: 'Great Room with Suspended Fireplace', quantity: 1, lengthFt: 24, widthFt: 20 },
          { id: 'rm-22', type: 'Dining room', customName: 'Dining Room with Panoramic Glazing', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-23', type: 'Kitchen', customName: 'Open Kitchen & Larder', quantity: 1, lengthFt: 14, widthFt: 12 },
          { id: 'rm-24', type: 'Common bathroom', customName: 'Powder Room', quantity: 1, lengthFt: 7, widthFt: 6 },
          { id: 'rm-25', type: 'Balcony', customName: 'Cantilevered Mountain Overlook Deck', quantity: 1, lengthFt: 28, widthFt: 10 },
        ],
      },
      {
        id: 'fl-22',
        floorKey: 'first',
        name: 'Upper Level (Suites & Study)',
        rooms: [
          { id: 'rm-26', type: 'Bedroom', customName: 'Primary Bedroom Suite', quantity: 1, lengthFt: 20, widthFt: 16 },
          { id: 'rm-27', type: 'Attached bathroom', customName: 'Forest-Facing Bath', quantity: 1, lengthFt: 12, widthFt: 10 },
          { id: 'rm-28', type: 'Bedroom', customName: 'Guest Suite', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-29', type: 'Attached bathroom', customName: 'Guest Bath', quantity: 1, lengthFt: 10, widthFt: 8 },
          { id: 'rm-30', type: 'Study / home office', customName: 'Writing Loft', quantity: 1, lengthFt: 14, widthFt: 12 },
        ],
      },
    ],
    budgetCategories: DEFAULT_BUDGET_CATEGORIES,
    budgetLineItems: [
      { id: 'bli-21', categoryId: 'cat-04', categoryName: 'Architectural and design fees', name: 'Hillside Architecture & Passivhaus Thermal Simulation', plannedAllocation: 2500000, estimatedCost: 2500000, actualExpense: 2500000, status: 'Paid' },
      { id: 'bli-22', categoryId: 'cat-05', categoryName: 'Engineering and professional fees', name: 'Geotechnical & Structural Steel Engineering', plannedAllocation: 1200000, estimatedCost: 1200000, actualExpense: 600000, status: 'Committed' },
      { id: 'bli-23', categoryId: 'cat-07', categoryName: 'Excavation and foundation', name: 'Soldier Piles, Step Retaining Walls & Rock Anchors', plannedAllocation: 4800000, estimatedCost: 4800000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-24', categoryId: 'cat-08', categoryName: 'Structural work and concrete', name: 'Structural Steelwork & Lightweight Concrete Decks', plannedAllocation: 7500000, estimatedCost: 7500000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-25', categoryId: 'cat-11', categoryName: 'Doors and windows', name: 'Schüco Thermally Broken Aluminium Glazing', plannedAllocation: 3800000, estimatedCost: 3800000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-26', categoryId: 'cat-22', categoryName: 'Contingency', name: 'Hilly Terrain Contingency (12%)', plannedAllocation: 3360000, estimatedCost: 3360000, actualExpense: 0, status: 'Pending' },
    ],
    milestones: [
      { id: 'm-21', title: 'Topographical Survey & Rock Core Testing', phase: 'Planning', status: 'Completed', targetDate: '2026-02-28' },
      { id: 'm-22', title: 'Town & Country Planning Clearance', phase: 'Permits', status: 'In Progress', targetDate: '2026-05-15', notes: 'Under second cycle review' },
      { id: 'm-23', title: 'Excavation & Rock Pinning', phase: 'Civil Work', status: 'Upcoming', targetDate: '2026-08-01' },
    ],
    team: [
      { id: 't-21', name: 'Siddharth Varma', role: 'Principal Architect', company: 'Varma Design Collaborative', email: 'siddharth@varmadesign.in', phone: '+91 98101 22334', status: 'Active' },
      { id: 't-22', name: 'Er. R. S. Thakur', role: 'Hillside Structural Consultant', company: 'Shimla Rock Engineering', email: 'thakur@shimlarock.in', phone: '+91 98160 55667', status: 'Active' },
    ],
  },
  {
    id: 'proj-amaltas-03',
    name: 'Amaltas Residence',
    clientName: 'Dr. Sunita & Arvind Reddy',
    description: 'A monolithic contemporary urban bungalow in Jubilee Hills, Hyderabad. Designed around a cascading courtyard featuring yellow amaltas blossoms, fluted Dholpur stone cladding, cantilevered shading pergolas, and smart low-energy HVAC.',
    address: {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'TG',
      stateName: 'Telangana',
      city: 'Hyderabad',
      locality: 'Jubilee Hills',
      streetAddress: 'Road No. 45, Nandagiri Hills',
      postalCode: '500033',
      postalLabel: 'PIN Code',
    },
    status: 'Permitting',
    houseType: 'Bungalow',
    architecturalStyle: 'Contemporary',
    targetBudget: 36000000, // ₹3.60 Crore
    currency: {
      code: 'INR',
      symbol: '₹',
      name: 'Indian Rupee (INR)',
    },
    isSampleData: true,
    createdAt: '2026-03-01',
    updatedAt: '2026-03-27',
    targetCompletionDate: '2027-02-28',
    plotDetails: {
      area: 7500,
      unit: 'sq. ft.',
      length: 100,
      width: 75,
      shape: 'Rectangular',
      facing: 'North-East',
      roadFacingSide: 'North-East',
      roadAccessType: '40 ft wide municipal avenue',
      landType: 'Residential',
      ownershipStatus: 'Owned',
      terrain: 'Flat / Level',
      soilInfo: 'Assessment Report Available',
      soilNotes: 'Dense Hyderabad red gravel over sheet granite.',
      drainage: 'Well-drained',
      waterAvailability: 'Municipal Connection Available',
      electricityAvailability: '3-Phase Grid Connected',
      attachments: [
        { id: 'att-5', name: 'GHMC_Approved_Site_Plan.pdf', size: '3.6 MB', type: 'application/pdf', uploadedAt: '2026-03-04' },
      ],
      dimensions: '75 ft x 100 ft',
      areaSqFt: 7500,
      frontSetback: '18 ft',
      rearSetback: '15 ft',
      sideSetbacks: '10 ft each',
      maxGroundCoverage: '45%',
      zoningCode: 'GHMC Residential R-1',
      fsiFar: '1.40',
    },
    floorsConfig: [
      {
        id: 'fl-31',
        floorKey: 'ground',
        name: 'Ground Floor (Public & Formal Spaces)',
        rooms: [
          { id: 'rm-31', type: 'Living room', customName: 'Formal Drawing Room', quantity: 1, lengthFt: 22, widthFt: 18 },
          { id: 'rm-32', type: 'Family lounge', customName: 'Family Lounge & Courtyard Garden', quantity: 1, lengthFt: 20, widthFt: 16 },
          { id: 'rm-33', type: 'Dining room', customName: 'Dining Room', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-34', type: 'Kitchen', customName: 'Wet & Dry Modular Kitchens', quantity: 1, lengthFt: 18, widthFt: 14 },
          { id: 'rm-35', type: 'Bedroom', customName: 'Parents Suite (Barrier-Free)', quantity: 1, lengthFt: 18, widthFt: 16 },
          { id: 'rm-36', type: 'Attached bathroom', customName: 'Accessible Ensuite Bathroom', quantity: 1, lengthFt: 12, widthFt: 9 },
          { id: 'rm-37', type: 'Common bathroom', customName: 'Guest Powder Room', quantity: 1, lengthFt: 7, widthFt: 6 },
          { id: 'rm-38', type: 'Parking', customName: 'Covered 3-Car Parking Port', quantity: 1, lengthFt: 28, widthFt: 20 },
        ],
      },
      {
        id: 'fl-32',
        floorKey: 'first',
        name: 'First Floor (Private Suites & Terrace)',
        rooms: [
          { id: 'rm-39', type: 'Bedroom', customName: 'Master Suite with Dresser', quantity: 1, lengthFt: 22, widthFt: 18 },
          { id: 'rm-40', type: 'Attached bathroom', customName: 'Master Ensuite with Jacuzzi', quantity: 1, lengthFt: 14, widthFt: 12 },
          { id: 'rm-41', type: 'Bedroom', customName: 'Son Bedroom Suite', quantity: 1, lengthFt: 18, widthFt: 16 },
          { id: 'rm-42', type: 'Attached bathroom', customName: 'Ensuite Bath', quantity: 1, lengthFt: 10, widthFt: 8 },
          { id: 'rm-43', type: 'Study / home office', customName: 'Consultation & Clinic Study', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-44', type: 'Balcony', customName: 'Amaltas Tree Canopy Balcony', quantity: 1, lengthFt: 22, widthFt: 8 },
        ],
      },
    ],
    budgetCategories: DEFAULT_BUDGET_CATEGORIES,
    budgetLineItems: [
      { id: 'bli-31', categoryId: 'cat-04', categoryName: 'Architectural and design fees', name: 'Comprehensive Architecture & Interior Turnkey Design', plannedAllocation: 2800000, estimatedCost: 2800000, actualExpense: 2800000, status: 'Paid' },
      { id: 'bli-32', categoryId: 'cat-06', categoryName: 'Permits and approvals', name: 'GHMC Building Sanction, Water & Fire NOC', plannedAllocation: 950000, estimatedCost: 950000, actualExpense: 750000, status: 'Committed' },
      { id: 'bli-33', categoryId: 'cat-07', categoryName: 'Excavation and foundation', name: 'Controlled Rock Blasting & Isolated Column Footings', plannedAllocation: 4600000, estimatedCost: 4600000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-34', categoryId: 'cat-08', categoryName: 'Structural work and concrete', name: 'Post-Tensioned Concrete Slab Framing', plannedAllocation: 8500000, estimatedCost: 8500000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-35', categoryId: 'cat-17', categoryName: 'Interior work and cabinetry', name: 'Architectural Veneer Joinery & Bespoke Furniture', plannedAllocation: 5500000, estimatedCost: 5500000, actualExpense: 0, status: 'Pending' },
      { id: 'bli-36', categoryId: 'cat-22', categoryName: 'Contingency', name: 'Statutory & Construction Contingency (10%)', plannedAllocation: 3600000, estimatedCost: 3600000, actualExpense: 0, status: 'Pending' },
    ],
    milestones: [
      { id: 'm-31', title: 'Architectural Concept & 3D Spatial Models', phase: 'Planning', status: 'Completed', targetDate: '2026-03-15' },
      { id: 'm-32', title: 'GHMC Building Permit Submission', phase: 'Permits', status: 'In Progress', targetDate: '2026-05-10', notes: 'Fee scrutiny in progress' },
      { id: 'm-33', title: 'Civil Contractor Tender Finalization', phase: 'Tender', status: 'Upcoming', targetDate: '2026-06-20' },
    ],
    team: [
      { id: 't-31', name: 'Pooja Reddy', role: 'Principal Architect', company: 'Deccan Architecture Atelier', email: 'pooja@deccanatelier.com', phone: '+91 94400 33445', status: 'Active' },
      { id: 't-32', name: 'B. V. Prasad', role: 'Structural Engineer', company: 'Prasad & Associates Structural Engineers', email: 'prasad@prasadstruct.in', phone: '+91 98490 77889', status: 'Active' },
    ],
  },
]

const STORAGE_KEY = 'oltrex_projects_store_v2'
const OLD_STORAGE_KEY = 'oltrex_projects_store_v1'

/**
 * Migrates any legacy project records to the modern structured format safely.
 */
function migrateProjectRecord(raw: any): Project {
  // If already structured
  if (raw.address && raw.floorsConfig && raw.budgetLineItems) {
    return raw as Project
  }

  // Migrate legacy record
  const legacy = raw as any
  
  return {
    id: legacy.id || `proj-${Date.now()}`,
    name: legacy.name || 'Untitled Residence',
    clientName: legacy.clientName || 'Homeowner',
    description: legacy.description || '',
    address: legacy.address || {
      countryCode: 'IN',
      countryName: 'India',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      city: legacy.location ? legacy.location.split(',')[0].trim() : 'Mumbai',
      locality: '',
      streetAddress: '',
      postalCode: '400001',
      postalLabel: 'PIN Code',
    },
    status: legacy.status || 'In Planning',
    houseType: (legacy.houseType as any) || 'Detached single-family house',
    architecturalStyle: (legacy.houseDesign?.architecturalStyle as any) || 'Contemporary',
    targetBudget: legacy.budget || 25000000,
    currency: {
      code: 'INR',
      symbol: '₹',
      name: 'Indian Rupee (INR)',
    },
    plotDetails: {
      area: legacy.plotAreaSqFt || 5000,
      unit: 'sq. ft.',
      length: 80,
      width: 65,
      shape: 'Rectangular',
      facing: legacy.plotDetails?.facing || 'North',
      roadFacingSide: 'North',
      roadAccessType: '30 ft municipal road',
      landType: 'Residential',
      ownershipStatus: 'Owned',
      terrain: 'Flat / Level',
      soilInfo: 'Known',
      drainage: 'Well-drained',
      waterAvailability: 'Municipal Connection Available',
      electricityAvailability: '3-Phase Grid Connected',
      attachments: [],
      ...legacy.plotDetails,
    },
    floorsConfig: legacy.floorsConfig || [
      {
        id: 'fl-default-1',
        floorKey: 'ground',
        name: 'Ground Floor',
        rooms: [
          { id: 'rm-def-1', type: 'Living room', customName: 'Living Room', quantity: 1, lengthFt: 20, widthFt: 16 },
          { id: 'rm-def-2', type: 'Kitchen', customName: 'Kitchen', quantity: 1, lengthFt: 14, widthFt: 12 },
          { id: 'rm-def-3', type: 'Bedroom', customName: 'Guest Bedroom', quantity: 1, lengthFt: 16, widthFt: 14 },
          { id: 'rm-def-4', type: 'Attached bathroom', customName: 'Guest Bath', quantity: 1, lengthFt: 9, widthFt: 7 },
        ],
      },
      {
        id: 'fl-default-2',
        floorKey: 'first',
        name: 'First Floor',
        rooms: [
          { id: 'rm-def-5', type: 'Bedroom', customName: 'Master Bedroom', quantity: 1, lengthFt: 20, widthFt: 16 },
          { id: 'rm-def-6', type: 'Attached bathroom', customName: 'Master Bath', quantity: 1, lengthFt: 12, widthFt: 9 },
          { id: 'rm-def-7', type: 'Balcony', customName: 'Terrace Balcony', quantity: 1, lengthFt: 18, widthFt: 8 },
        ],
      },
    ],
    budgetCategories: DEFAULT_BUDGET_CATEGORIES,
    budgetLineItems: (legacy.budgetItems || []).map((b: any, idx: number) => ({
      id: b.id || `bli-mig-${idx}`,
      categoryId: 'cat-08',
      categoryName: b.category || 'Structural work and concrete',
      name: b.name || 'Construction Line Item',
      plannedAllocation: b.allocated || 0,
      estimatedCost: b.allocated || 0,
      actualExpense: b.spent || 0,
      status: b.status || 'Pending',
    })),
    milestones: legacy.milestones || [],
    team: legacy.team || [],
    createdAt: legacy.createdAt || new Date().toISOString().split('T')[0],
    updatedAt: legacy.updatedAt || new Date().toISOString().split('T')[0],
    targetCompletionDate: legacy.targetCompletionDate || '2027-01-01',
    isSampleData: false,
  }
}

export function getStoredProjects(): Project[] {
  try {
    // Check v2 storage first
    const rawV2 = localStorage.getItem(STORAGE_KEY)
    if (rawV2) {
      const parsed = JSON.parse(rawV2)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(migrateProjectRecord)
      }
    }

    // Check v1 storage and migrate
    const rawV1 = localStorage.getItem(OLD_STORAGE_KEY)
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1)
      if (Array.isArray(parsedV1) && parsedV1.length > 0) {
        const migrated = parsedV1.map(migrateProjectRecord)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
        return migrated
      }
    }

    // Otherwise, seed with realistic Indian architectural sample records
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_PROJECTS))
    return SAMPLE_PROJECTS
  } catch (err) {
    console.error('Failed to load projects from localStorage:', err)
    return SAMPLE_PROJECTS
  }
}

export function saveStoredProjects(projects: Project[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch (err) {
    console.error('Failed to save projects to localStorage:', err)
  }
}
