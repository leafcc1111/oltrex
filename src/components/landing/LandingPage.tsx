import type { FC } from 'react'
import {
  Compass,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
  Clock,
  AlertTriangle,
} from 'lucide-react'

interface LandingPageProps {
  isAuthenticated: boolean
  onOpenSignIn: () => void
  onOpenSignUp: () => void
  onGoToDashboard: () => void
}

export const LandingPage: FC<LandingPageProps> = ({
  isAuthenticated,
  onOpenSignIn,
  onOpenSignUp,
  onGoToDashboard,
}) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white font-sans">
      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-neutral-200 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-extrabold text-sm tracking-widest shadow-xs">
              O
            </div>
            <span className="font-extrabold tracking-wider text-base text-neutral-900">
              OLTREX
            </span>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-neutral-600">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-neutral-900 transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-neutral-900 transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-neutral-900 transition-colors cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('benefits')}
              className="hover:text-neutral-900 transition-colors cursor-pointer"
            >
              For Homeowners & Contractors
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-neutral-900 transition-colors cursor-pointer"
            >
              About OLTREX
            </button>
          </nav>

          {/* Right Header CTAs */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer group"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="px-2.5 sm:px-3.5 py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold text-neutral-700 hover:text-neutral-900 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={onOpenSignUp}
                  className="px-3.5 sm:px-4 py-2 min-h-[40px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── 1. Hero Section ── */}
      <section className="relative pt-12 pb-14 sm:pt-20 sm:pb-24 overflow-hidden border-b border-neutral-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200 text-[11px] sm:text-xs font-medium max-w-full">
            <span className="w-2 h-2 rounded-full bg-neutral-900 animate-pulse shrink-0" />
            <span>Architectural Planning &amp; Construction Management Platform</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-neutral-900 leading-[1.12]">
            Build with architectural precision.
            <br />
            <span className="text-neutral-500 font-normal">
              From site plot to contractor tender.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-neutral-500 leading-relaxed">
            OLTREX is the unified digital platform connecting homeowners with professional civil contractors.
            Define spatial requirements, configure rooms, tender published briefs, and compare itemized quotations in one structured environment.
          </p>

          <div className="flex flex-col min-[380px]:flex-row flex-wrap items-stretch min-[380px]:items-center justify-center gap-2.5 sm:gap-3 pt-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="px-6 py-3 min-h-[44px] bg-neutral-900 hover:bg-black text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm cursor-pointer inline-flex items-center justify-center gap-2 group"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenSignUp}
                  className="px-6 py-3 min-h-[44px] bg-neutral-900 hover:bg-black text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm cursor-pointer inline-flex items-center justify-center gap-2 group"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="px-6 py-3 min-h-[44px] bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center"
                >
                  Explore Features
                </button>
              </>
            )}
          </div>
        </div>

        {/* Minimalist Interface Mockup Preview */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-14">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-2.5 sm:p-4 shadow-xl">
            <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden text-left">
              {/* Window Header */}
              <div className="px-3.5 sm:px-4 py-3 border-b border-neutral-200 bg-neutral-50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-neutral-300 shrink-0" />
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-neutral-300 shrink-0" />
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-neutral-300 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-mono text-neutral-400 ml-1.5 sm:ml-2 truncate">oltrex.studio/workspace</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white text-neutral-700 border border-neutral-200 shrink-0">
                  Tender Preview
                </span>
              </div>

              {/* Mock Grid */}
              <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">1. Spatial Brief</div>
                  <div className="text-xs font-bold text-neutral-900">Residential Villa (3,200 sq.ft)</div>
                  <div className="text-[11px] text-neutral-500">2 Floors &bull; 8 Configured Rooms &bull; Plot Setbacks Defined</div>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">2. Marketplace Bids</div>
                  <div className="text-xs font-bold text-neutral-900">3 Verified Contractor Bids</div>
                  <div className="text-[11px] text-neutral-500">BOQ Itemized &bull; Civil, RCC, Masonry &bull; ₹1.68 Cr – ₹1.92 Cr</div>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">3. Execution Stages</div>
                  <div className="text-xs font-bold text-neutral-900">Single-Winner Award</div>
                  <div className="text-[11px] text-neutral-500">Atomic Selection &bull; Contract Lock &bull; Milestone Verification</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. The Problem Section ── */}
      <section className="py-14 sm:py-20 border-b border-neutral-200 bg-neutral-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8 sm:mb-12">
            <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded bg-white text-neutral-700 border border-neutral-200">
              The Problem
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 mt-3">
              Why construction coordination breaks down.
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 mt-2 leading-relaxed">
              Traditional residential construction is plagued by communication gaps, vague estimates, and disjointed workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800">
                <FileSpreadsheet className="w-4 h-4 stroke-[2]" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Fragmented Project Planning</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Plot dimensions, setbacks, and room layouts end up scattered across emails, spreadsheets, and lost messaging threads.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800">
                <Compass className="w-4 h-4 stroke-[2]" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Opaque Contractor Discovery</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Homeowners rely on word-of-mouth without structured portfolios, verified licenses, or standard quality benchmarks.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800">
                <AlertTriangle className="w-4 h-4 stroke-[2]" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Unclear Quotations &amp; Scope</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Lump-sum contractor estimates lack material breakdowns, making it impossible to evaluate fair pricing or scope exclusions.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800">
                <Clock className="w-4 h-4 stroke-[2]" />
              </div>
              <h3 className="text-sm font-bold text-neutral-900">Delays &amp; Poor Progress Visibility</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Without a single source of truth for milestone schedules, disagreements and cost overruns derail construction timelines.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Our Solution Section ── */}
      <section className="py-14 sm:py-20 border-b border-neutral-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8 sm:mb-12">
            <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded bg-neutral-100 text-neutral-700 border border-neutral-200">
              Our Solution
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 mt-3">
              An integrated platform for construction management.
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 mt-2 leading-relaxed">
              OLTREX unifies spatial planning, contractor tendering, transparent quotations, and milestone coordination into one structured workspace.
            </p>
          </div>

          <div className="p-5 sm:p-8 bg-neutral-50 rounded-2xl border border-neutral-200 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="space-y-2">
              <div className="text-base font-bold text-neutral-900">Structured Planning</div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Define site parameters, setbacks, floor layouts, and room configurations before publishing your tender.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-base font-bold text-neutral-900">Itemized BOQ Bidding</div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Contractors submit detailed line items with unit rates, materials, and durations, eliminating hidden surprise costs.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-base font-bold text-neutral-900">Accountability</div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Clear contract awarding and structured progress tracking keep homeowners and contractors aligned every step of the way.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Core Features Section ── */}
      <section id="features" className="py-14 sm:py-20 border-b border-neutral-200 bg-neutral-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded bg-white text-neutral-700 border border-neutral-200">
              Core Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 mt-3">
              Built for every stage of residential construction.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Feature 1 */}
            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center text-xs font-bold">
                  1
                </div>
                <h3 className="text-base font-bold text-neutral-900">Project Planning &amp; Briefs</h3>
              </div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Configure your plot dimensions, soil notes, utility access, and floor-by-floor room layouts. Specify architectural style and target budgets with structured data.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center text-xs font-bold">
                  2
                </div>
                <h3 className="text-base font-bold text-neutral-900">Contractor Directory</h3>
              </div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Discover registered civil, structural, and finishing specialists. Review verified credentials, years of experience, operating cities, and portfolio highlights.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center text-xs font-bold">
                  3
                </div>
                <h3 className="text-base font-bold text-neutral-900">Quotation Submission &amp; Comparison</h3>
              </div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Contractors submit itemized Bill of Quantities (BOQ). Homeowners compare bids side-by-side: price, scope of work, materials, and estimated construction duration.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 bg-white rounded-2xl border border-neutral-200 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center text-xs font-bold">
                  4
                </div>
                <h3 className="text-base font-bold text-neutral-900">Milestone &amp; Progress Tracking</h3>
              </div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Follow structured construction phases—from Substructure and RCC Framing to Brickwork and MEP. Log milestones with completion dates and verification evidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. How It Works Section ── */}
      <section id="how-it-works" className="py-14 sm:py-20 border-b border-neutral-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded bg-neutral-100 text-neutral-700 border border-neutral-200">
              Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 mt-3">
              How OLTREX Works
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 mt-2">
              A transparent 4-step journey connecting architectural briefs with contractor execution.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-5 rounded-2xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-neutral-400">01</div>
              <h4 className="text-sm font-bold text-neutral-900">Define Brief</h4>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Homeowner inputs site plot dimensions, setbacks, room requirements, and budget parameters.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-neutral-400">02</div>
              <h4 className="text-sm font-bold text-neutral-900">Publish Tender</h4>
              <p className="text-xs text-neutral-500 leading-relaxed">
                The project brief is published to verified contractors in the specified operating region.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-neutral-400">03</div>
              <h4 className="text-sm font-bold text-neutral-900">Compare Bids</h4>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Contractors submit itemized quotes. The homeowner compares scope, rates, and materials side-by-side.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-neutral-400">04</div>
              <h4 className="text-sm font-bold text-neutral-900">Award &amp; Track</h4>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Single-winner contract award locks the quotation and initiates milestone progress tracking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Separate User Benefits Section ── */}
      <section id="benefits" className="py-14 sm:py-20 border-b border-neutral-200 bg-neutral-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded bg-white text-neutral-700 border border-neutral-200">
              Designed For Both Sides
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 mt-3">
              Distinct Portals. Shared Clarity.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Homeowner Card */}
            <div className="p-5 sm:p-8 bg-white rounded-2xl border border-neutral-200 space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">
                  H
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">For Homeowners</h3>
                  <p className="text-xs text-neutral-500">Plan, tender, and oversee your build with confidence.</p>
                </div>
              </div>

              <ul className="space-y-3 text-xs text-neutral-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  <span><strong>Structured Architectural Briefs:</strong> Clarify room sizes, plot boundaries, and specifications upfront.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  <span><strong>Transparent Quotation Comparison:</strong> Compare line-by-line itemized rates rather than opaque lump sums.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  <span><strong>Document Organization:</strong> Centralize blueprints, site reports, and sanction records in one workspace.</span>
                </li>
              </ul>
            </div>

            {/* Contractor Card */}
            <div className="p-5 sm:p-8 bg-white rounded-2xl border border-neutral-200 space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold">
                  C
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">For Contractors</h3>
                  <p className="text-xs text-neutral-500">Discover verified tenders and submit competitive bids.</p>
                </div>
              </div>

              <ul className="space-y-3 text-xs text-neutral-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  <span><strong>Verified Project Opportunities:</strong> Access real homeowner briefs with defined budgets and timelines.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  <span><strong>Standardized BOQ Quoting:</strong> Submit detailed bids with material grades, duration, and trade categories.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                  <span><strong>Verified Business Profile:</strong> Showcase specializations, license credentials, and project highlights publicly.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. About OLTREX Section ── */}
      <section id="about" className="py-14 sm:py-20 border-b border-neutral-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6 text-center">
          <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded bg-neutral-100 text-neutral-700 border border-neutral-200">
            About OLTREX
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
            Engineered for Construction Transparency.
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 max-w-2xl mx-auto leading-relaxed">
            OLTREX was built to replace informal handshakes and loose paperwork with rigorous architectural structure.
            Whether you are designing your first home or expanding your civil contracting firm, OLTREX provides the reliable foundation for successful execution.
          </p>
        </div>
      </section>

      {/* ── 8. Final CTA Section ── */}
      <section className="py-14 sm:py-20 bg-neutral-900 text-white text-center">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
            Ready to organize your construction project?
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-xl mx-auto leading-relaxed">
            Create your account today. Access dedicated Homeowner and Contractor portals under one verified profile.
          </p>
          <div className="pt-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="px-6 py-3 bg-white text-neutral-900 hover:bg-neutral-100 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSignUp}
                className="px-6 py-3 bg-white text-neutral-900 hover:bg-neutral-100 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <span>Get Started with OLTREX</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-8 sm:py-12 pb-[max(2rem,env(safe-area-inset-bottom))] bg-white border-t border-neutral-200 text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <div className="w-6 h-6 rounded bg-neutral-900 text-white flex items-center justify-center font-bold text-xs">
              O
            </div>
            <span className="font-bold text-neutral-900">OLTREX</span>
            <span className="text-neutral-400">&bull; Architectural Planning &amp; Construction Marketplace</span>
          </div>

          <div className="flex items-center gap-6 text-neutral-500">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-neutral-900 cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-neutral-900 cursor-pointer"
            >
              Workflow
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-neutral-900 cursor-pointer"
            >
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
