export interface FieldGuidance {
  title: string
  what: string
  why?: string
  example?: string
}

export const PLANNING_GUIDANCE: Record<string, FieldGuidance> = {
  // -------------------------------------------------------------
  // PROJECT IDENTITY & LOCATION GUIDANCE
  // -------------------------------------------------------------
  projectName: {
    title: 'Project Name',
    what: 'A recognisable title for your home project. You can change this at any time.',
    why: 'Helps you identify and organize this project across your dashboard and planning documents.',
    example: 'e.g. Greenview Family Residence or Sunset Hill Villa',
  },
  clientName: {
    title: 'Homeowner or Client Name',
    what: 'The name of the property owner, family, or client commissioning the build.',
    why: 'Used on title blocks, budget reports, and contractor agreements.',
    example: 'e.g. Rajesh & Priya Sharma',
  },
  projectAddress: {
    title: 'Project Location & Address',
    what: 'The geographic location of your construction site, including country, state, city, and local area.',
    why: 'Determines local municipal building bylaws, setback rules, climate conditions, and material delivery access.',
    example: 'e.g. Baner, Pune, Maharashtra, 411045',
  },
  projectVision: {
    title: 'Project Vision & Notes',
    what: 'A brief description of your goals, family needs, or architectural preferences for your home.',
    why: 'Gives your architect and engineers a clear picture of what kind of living spaces you value most.',
    example: 'e.g. A peaceful two-story home with ample sunlight, an open kitchen, and a courtyard garden.',
  },

  // -------------------------------------------------------------
  // PLOT & SITE GUIDANCE
  // -------------------------------------------------------------
  plotArea: {
    title: 'Plot Area',
    what: 'The total surface area of your land in square feet or square meters. You can leave this blank if you do not know it yet.',
    why: 'Helps calculate how big your house can be and how much open yard space will remain.',
    example: 'e.g. 3,200 sq. ft. or 300 sq. m.',
  },
  plotDimensions: {
    title: 'Plot Dimensions (Length & Width)',
    what: 'The front-to-back length and side-to-side width of your property boundaries.',
    why: 'Allows planners to place building walls, driveways, and gardens accurately on the site.',
    example: 'e.g. Length: 64 ft, Width: 50 ft',
  },
  plotShape: {
    title: 'Plot Shape',
    what: 'The general shape of your land parcel (such as rectangular, square, corner, or irregular).',
    why: 'Corner plots offer two street entrances, while irregular plots may require customized room angles or garden buffers.',
    example: 'e.g. Rectangular or Corner Plot',
  },
  plotFacing: {
    title: 'Main Facing Direction',
    what: 'The cardinal direction your main gate or primary front entrance faces.',
    why: 'Important for natural morning sunlight, cross breezes, keeping hot afternoon heat out, and traditional directional planning.',
    example: 'e.g. East or North-East',
  },
  roadAccess: {
    title: 'Road Access & Street Width',
    what: 'The width and type of street in front of your plot connecting to the main road.',
    why: 'Construction vehicles like concrete mixer trucks need enough road width to reach your site without obstruction.',
    example: 'e.g. 30 ft paved municipal road',
  },
  setbacks: {
    title: 'Boundary Buffer Clearances (Setbacks)',
    what: 'The mandatory open space required between your exterior walls and your legal boundary lines.',
    why: 'Provides open room for fresh air, sunlight, rainwater drainage, and fire safety access around your house.',
    example: 'e.g. Front: 12 ft, Sides: 5 ft, Rear: 8 ft',
  },
  landClassification: {
    title: 'Land Zoning / Category',
    what: 'The official zoning classification of your land (such as Residential or Converted Non-Agricultural).',
    why: 'Municipal authorities require residential zoning before issuing legal building permits.',
    example: 'e.g. Residential (R-1)',
  },
  ownershipStatus: {
    title: 'Land Ownership Status',
    what: 'The legal tenure under which you currently hold the property.',
    why: 'Clear registered ownership is necessary before securing building approvals and home construction loans.',
    example: 'e.g. Owned (Registered Deed)',
  },
  topography: {
    title: 'Ground Slope / Terrain',
    what: 'The slope or elevation profile of the land surface (such as flat, gently sloping, or stepped).',
    why: 'Sloped plots may require retaining walls or earth leveling before the building foundation can be poured.',
    example: 'e.g. Flat / Level or Gentle slope',
  },
  soilInvestigation: {
    title: 'Soil Strength & Foundation Status',
    what: 'Whether a soil test report has been conducted to measure the firmness and bearing strength of the ground.',
    why: 'Tells structural engineers how deep and wide your concrete footings need to be to prevent sinking or cracking.',
    example: 'e.g. Known (Firm gravelly soil) or Investigation Pending',
  },
  soilNotes: {
    title: 'Soil Characteristics Notes',
    what: 'Any details known about the ground beneath your plot, such as hard rock depth, red soil, or black cotton clay.',
    why: 'Helps structural consultants choose between simple isolated footings, deep pile foundations, or raft slabs.',
    example: 'e.g. Hard basalt rock found at 6 ft depth',
  },
  drainage: {
    title: 'Stormwater & Monsoon Drainage',
    what: 'How rainwater flows off the plot during heavy rains and monsoons.',
    why: 'Good drainage ensures water slopes naturally away from your home so basements and foundations stay dry.',
    example: 'e.g. Well-drained with natural slope to storm gutter',
  },
  waterSource: {
    title: 'Water Supply Availability',
    what: 'The source of water accessible at the site for building work and daily living.',
    why: 'Curing concrete and brickwork requires plenty of clean water throughout the construction period.',
    example: 'e.g. Municipal piped water connection or on-site borewell',
  },
  powerGrid: {
    title: 'Electricity Connection',
    what: 'The electrical power connection available at your site boundary.',
    why: 'Heavy tools like concrete hoists, welding machines, and drill rigs need reliable temporary construction electricity.',
    example: 'e.g. 3-Phase Grid Connected',
  },
  siteDocuments: {
    title: 'Site Survey & Property Documents',
    what: 'Digital copies of your boundary surveys, contour maps, soil reports, or title deeds.',
    why: 'Keeps your site documentation organized in your browser so you can preview and download them anytime.',
    example: 'e.g. Boundary_Survey_2026.pdf (PDF, PNG, JPG, up to 20 MB)',
  },

  // -------------------------------------------------------------
  // HOUSE TYPOLOGY GUIDANCE
  // -------------------------------------------------------------
  typology_detached: {
    title: 'Detached Single-Family House',
    what: 'A standalone private house built on its own plot with open garden space on all four sides.',
    why: 'Provides maximum privacy, independent structure, and complete freedom to design your layout.',
    example: 'Best for independent family villas on medium to large plots.',
  },
  typology_semi_detached: {
    title: 'Semi-Detached House',
    what: 'A private home that shares one side wall with an adjoining neighbor home.',
    why: 'Lowers construction wall costs and fits well on narrower plots while still keeping private front, side, and rear yards.',
    example: 'Great for paired family homes and suburban plots.',
  },
  typology_townhouse: {
    title: 'Townhouse / Row House',
    what: 'A multi-story home built side-by-side in a row, sharing side walls with neighbors.',
    why: 'Makes very efficient use of narrow urban street frontage with multiple vertical levels.',
    example: 'Ideal for city neighborhoods with narrow plot widths.',
  },
  typology_duplex: {
    title: 'Duplex Residence',
    what: 'A two-story single-family home connected by an internal staircase.',
    why: 'Creates a clear separation between active ground-floor living areas and quiet upper-level family bedrooms.',
    example: 'Popular for modern family homes with living downstairs and private bedrooms upstairs.',
  },
  typology_bungalow: {
    title: 'Single-Story Bungalow',
    what: 'A spacious home with all main living and sleeping rooms located on a single ground floor level.',
    why: 'Provides easy universal living with no stairs, seamless access to garden verandas, and easy maintenance.',
    example: 'Great for families with young children, seniors, or expansive suburban plots.',
  },
  typology_multi_gen: {
    title: 'Multi-Generational House',
    what: 'A home specifically planned with separate suites for grandparents, parents, and children under one roof.',
    why: 'Balances family togetherness with personal privacy by providing dedicated bedroom suites and shared kitchens.',
    example: 'Ideal for extended families living together.',
  },
  typology_courtyard: {
    title: 'Courtyard House',
    what: 'A home organized around a central open-air patio, green garden, or water feature.',
    why: 'Brings natural daylight and cooling breezes directly into the center of the house while keeping street noise out.',
    example: 'A classic architectural design that stays naturally cool in warm climates.',
  },
  typology_compact: {
    title: 'Compact / Micro Home',
    what: 'An efficiently engineered floor plan designed to make the most out of every square foot.',
    why: 'Reduces building costs, lowers electricity and cooling bills, and simplifies cleaning and upkeep.',
    example: 'Well-suited for small city parcels or secondary guest cottages.',
  },

  // -------------------------------------------------------------
  // ARCHITECTURAL STYLE GUIDANCE
  // -------------------------------------------------------------
  style_modern_minimalist: {
    title: 'Modern Minimalist',
    what: 'Clean geometric shapes, flat rooflines, large floor-to-ceiling windows, and uncluttered open spaces.',
    why: 'Maximizes natural light and creates a calm, contemporary living environment connected to your garden.',
    example: 'Smooth walls, glass railings, clean rectangular planes, and black metal window frames.',
  },
  style_contemporary: {
    title: 'Contemporary',
    what: 'A fresh, dynamic design blending open-plan living with modern materials like wood, glass, and stone.',
    why: 'Highly flexible and climate-friendly, making it easy to add solar panels, shaded balconies, and terrace gardens.',
    example: 'Warm exterior timber panels, natural stone feature walls, and wide sliding patio doors.',
  },
  style_traditional: {
    title: 'Traditional / Regional',
    what: 'Classic heritage styling inspired by local architecture, using carved wood, regional stone, and sloped clay roofs.',
    why: 'Time-tested designs that naturally handle regional rains, intense sun, and humidity with covered porches and verandas.',
    example: 'Sloped terracotta tile roofs, shaded verandas, wooden pillars, and exposed brickwork.',
  },
  style_scandinavian: {
    title: 'Scandinavian Modern',
    what: 'Warm, cozy interior design focusing on natural light-colored woods, bright spaces, and simple functional lines.',
    why: 'Creates an inviting, warm family atmosphere with practical built-in storage and low energy usage.',
    example: 'Light oak floors, soft neutral wall colors, pitched ceilings, and warm ambient lighting.',
  },
  style_industrial: {
    title: 'Industrial Modern',
    what: 'Features exposed structural elements like steel beams, high ceilings, brick accent walls, and concrete floors.',
    why: 'Gives expansive open loft spaces with high durability, easy cleaning, and striking visual character.',
    example: 'Dark metal trusses, polished concrete floors, and wide warehouse-style windows.',
  },
  style_mediterranean: {
    title: 'Mediterranean Villa',
    what: 'Warm coastal styling with textured plaster walls, red clay barrel tile roofs, and arched doorways.',
    why: 'Thick masonry walls keep indoor spaces cool during summer heat, while shaded patios offer pleasant outdoor dining.',
    example: 'Textured cream stucco, arched doorways, wrought-iron railings, and terracotta patio tiles.',
  },

  // -------------------------------------------------------------
  // FLOORS & ROOM ALLOCATION GUIDANCE
  // -------------------------------------------------------------
  floorLevel: {
    title: 'Floor Level Management',
    what: 'A structural level of your house (such as Ground Floor, First Floor, or Terrace Level).',
    why: 'Organizing your house floor-by-floor lets you group related rooms and keep track of vertical plumbing and wiring.',
    example: 'e.g. Ground Floor or Upper Family Level',
  },
  roomAllocation: {
    title: 'Floor Room Allocation',
    what: 'The list of functional spaces allocated to a specific floor level.',
    why: 'Ensures every member of your family has the living, sleeping, and utility spaces they need on the right level.',
    example: 'e.g. 2 Bedrooms and 1 Kitchen on Ground Floor',
  },
  roomType: {
    title: 'Room Category / Type',
    what: 'The functional classification of the space (such as Bedroom, Kitchen, Living Room, or Balcony).',
    why: 'Helps OLTREX calculate accurate bedroom and bathroom counts for your total home summary.',
    example: 'e.g. Bedroom or Attached bathroom',
  },
  roomCustomName: {
    title: 'Custom Room Name',
    what: 'The unique label or name you give to this specific room.',
    why: 'Distinguishes between similar rooms across the house so family members and contractors know which space is which.',
    example: 'e.g. Master Suite, Guest Room, or Kids Study',
  },
  roomDimensions: {
    title: 'Room Dimensions (Length & Width)',
    what: 'The interior wall-to-wall measurements of the room in feet.',
    why: 'Helps you visualize furniture layout (like bed size, dining table, or sofa clearance) and calculates usable square footage.',
    example: 'e.g. 16 ft length × 14 ft width',
  },
  roomQuantity: {
    title: 'Room Quantity',
    what: 'How many identical rooms of this type and size exist on this floor.',
    why: 'Entering a quantity of 2 represents two distinct rooms without creating confusing duplicated cards.',
    example: 'e.g. Quantity: 2 for two identical children bedrooms',
  },

  // -------------------------------------------------------------
  // CONSTRUCTION MILESTONE GUIDANCE
  // -------------------------------------------------------------
  milestoneTitle: {
    title: 'Milestone Title',
    what: 'A short, clear name for a key construction stage or deliverable.',
    why: 'Acts as an agreed checklist item for inspecting completed work before making contractor stage payments.',
    example: 'e.g. Foundation Plinth Casting or First Floor Roof Slab',
  },
  milestonePhase: {
    title: 'Construction Phase',
    what: 'The broad stage of the building process (such as Foundation, Structure, Utilities, or Finishes).',
    why: 'Ensures construction tasks follow the proper sequence so work is not scheduled before its foundation is ready.',
    example: 'e.g. Structural Framing & Masonry',
  },
  milestoneCustomPhase: {
    title: 'Custom Construction Phase',
    what: 'A custom building stage tailored to specialized work on your home.',
    why: 'Useful for unique installations like swimming pools, solar canopies, home elevators, or custom landscaping.',
    example: 'e.g. Solar Energy Installation & Inverter Setup',
  },
  milestoneStatus: {
    title: 'Milestone Status',
    what: 'The current state of work for this deliverable: Upcoming, In Progress, or Completed.',
    why: 'Gives everyone a quick look at what work is currently happening on site and what is coming next.',
    example: 'e.g. "In Progress" means contractors are actively working on it today.',
  },
  milestoneTargetDate: {
    title: 'Target Completion Date',
    what: 'The expected finish date or quarter for this milestone.',
    why: 'Keeps your building schedule on track and helps coordinate material orders before they are needed.',
    example: 'e.g. 15 Oct 2026 or Q3 2026',
  },
  milestoneNotes: {
    title: 'Inspection & Quality Notes',
    what: 'Specific checks or quality steps required before approving this stage.',
    why: 'Ensures building standards are verified (such as concrete curing checks or waterproofing tests) before closing walls.',
    example: 'e.g. Waterproofing pond test required for 48 hours before laying floor tiles.',
  },

  // -------------------------------------------------------------
  // TEAM & STAKEHOLDER GUIDANCE
  // -------------------------------------------------------------
  teamName: {
    title: 'Team Member Name / Company',
    what: 'The full name of the professional, contractor, or firm working on your project.',
    why: 'Keeps your project directory organized with clear ownership for each part of the build.',
    example: 'e.g. Summit Structural Engineers or BuildCraft Contractors',
  },
  teamRole: {
    title: 'Role / Specialization',
    what: 'The primary trade or engineering discipline of this team member.',
    why: 'Clarifies who is responsible for structural calculations, architectural drawings, electrical lines, or civil work.',
    example: 'e.g. Principal Architect or General Civil Contractor',
  },
  teamContact: {
    title: 'Contact Details (Email & Phone)',
    what: 'Direct phone number and email address for site coordination.',
    why: 'Ensures quick communication during critical site visits, material deliveries, or urgent inspections.',
    example: 'e.g. +91 98765 43210 & engineer@example.com',
  },
  teamStatus: {
    title: 'Engagement Status',
    what: 'Whether this professional is actively contracted on site or acting as an occasional advisor.',
    why: 'Helps distinguish between everyday site contacts and specialists who are called in only for specific stages.',
    example: 'e.g. Active Team Member',
  },

  // -------------------------------------------------------------
  // BUDGET & FINANCIAL GUIDANCE
  // -------------------------------------------------------------
  targetBudget: {
    title: 'Target Construction Budget',
    what: 'The total estimated money you have planned for designing, permitting, and building your home.',
    why: 'Sets a clear spending guideline so you and your builder stay within financial limits as design details evolve.',
    example: 'e.g. ₹1,80,00,000 ($215,000)',
  },
  budgetCategory: {
    title: 'Budget Category',
    what: 'A major cost group for your build, such as Foundation, Masonry, Plumbing, Electrical, or Interior Finishes.',
    why: 'Prevents budget surprises by tracking spending across each construction phase separately.',
    example: 'e.g. Electrical wiring, panels & fixtures',
  },
  budgetLineItem: {
    title: 'Budget Line Item',
    what: 'A specific expense item with its estimated cost and actual amount spent to date.',
    why: 'Helps track exact purchases, contractor milestone invoices, and ongoing site disbursements.',
    example: 'e.g. Ready-mix concrete batching (M25 grade)',
  },
}
