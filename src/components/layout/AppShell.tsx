import { useState, useEffect } from 'react'
import type { FC, ReactNode } from 'react'
import {
  LayoutGrid,
  FolderKanban,
  HardHat,
  FileText,
  Clock,
  Award,
  Settings,
  Plus,
  LogOut,
  Menu,
  X,
  ArrowRightLeft,
  ChevronDown,
  Lock,
} from 'lucide-react'
import type { UserRole, UserProfile } from '../../types/profile'
import { UnderDevelopmentModal } from '../common/UnderDevelopmentModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'

export type NavigationTab =
  | 'overview'
  | 'projects'
  | 'contractors'
  | 'opportunities'
  | 'quotations'
  | 'awarded'
  | 'milestones'
  | 'profile'
  | 'finance'
  | 'team'

interface AppShellProps {
  currentTab: NavigationTab
  onSelectTab: (tab: NavigationTab) => void
  currentScreen?: 'dashboard' | 'create' | 'workspace' | 'edit'
  projectName?: string | null
  onNavigateHome: () => void
  onCreateProject: () => void
  totalProjects: number
  activeRole: UserRole
  activeProfile: UserProfile | null
  onRoleChange: (newRole: UserRole) => void
  onOpenRoleSelect: () => void
  onOpenProfile: () => void
  isAuthenticated: boolean
  userEmail?: string | null
  userDisplayName?: string | null
  userAvatarUrl?: string | null
  onOpenSignIn: () => void
  onOpenAccountStatus: () => void
  onSignOut: () => void
  onResetDemo?: () => void
  children: ReactNode
  rightPanel?: ReactNode
}

interface NavItem {
  id: NavigationTab
  label: string
  icon: typeof LayoutGrid
  count?: number
  isLocked: boolean
  lockMessage?: string
}

export const AppShell: FC<AppShellProps> = ({
  currentTab,
  onSelectTab,
  currentScreen,
  projectName,
  onNavigateHome,
  onCreateProject,
  totalProjects,
  activeRole,
  activeProfile,
  onRoleChange,
  onOpenRoleSelect: _onOpenRoleSelect,
  onOpenProfile,
  isAuthenticated,
  userEmail,
  userDisplayName,
  userAvatarUrl,
  onOpenSignIn,
  onOpenAccountStatus,
  onSignOut,
  onResetDemo,
  children,
  rightPanel,
}) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [personaMenuOpen, setPersonaMenuOpen] = useState(false)
  const [lockedModal, setLockedModal] = useState<{ title: string; message: string } | null>(null)

  useModalScrollLock(mobileSidebarOpen)

  useEffect(() => {
    if (!mobileSidebarOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSidebarOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mobileSidebarOpen])

  const isHomeowner = activeRole === 'homeowner'
  const profileDisplayName = activeProfile?.fullName || (isHomeowner ? 'Homeowner' : 'Contractor')

  // Exact 6-item navigation list per portal
  const homeownerNavItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid, isLocked: false },
    {
      id: 'projects',
      label: 'My Projects',
      icon: FolderKanban,
      count: totalProjects,
      isLocked: false,
    },
    { id: 'contractors', label: 'Find Contractors', icon: HardHat, isLocked: false },
    { id: 'quotations', label: 'Quotations', icon: FileText, isLocked: false },
    {
      id: 'milestones',
      label: 'Milestones & Progress',
      icon: Clock,
      isLocked: true,
      lockMessage:
        "This section is currently under development. We're working to introduce milestone and construction progress tracking in a future update.",
    },
    { id: 'profile', label: 'Profile & Settings', icon: Settings, isLocked: false },
  ]

  const contractorNavItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid, isLocked: false },
    {
      id: 'opportunities',
      label: 'Project Opportunities',
      icon: FolderKanban,
      isLocked: false,
    },
    { id: 'quotations', label: 'My Quotations', icon: FileText, isLocked: false },
    {
      id: 'awarded',
      label: 'Awarded Projects',
      icon: Award,
      isLocked: true,
      lockMessage:
        "This section is currently under development. Contracted project execution workflows will be available in an upcoming release.",
    },
    {
      id: 'milestones',
      label: 'Milestones & Work Progress',
      icon: Clock,
      isLocked: true,
      lockMessage:
        "This section is currently under development. We're working to introduce contractor work progress tracking in a future update.",
    },
    { id: 'profile', label: 'Business Profile & Settings', icon: Settings, isLocked: false },
  ]

  const navItems = isHomeowner ? homeownerNavItems : contractorNavItems

  const handleNavClick = (item: (typeof navItems)[0]) => {
    if (item.isLocked) {
      setMobileSidebarOpen(false)
      setLockedModal({
        title: item.label,
        message: item.lockMessage || 'This section is currently under development.',
      })
      return
    }
    onSelectTab(item.id)
    setMobileSidebarOpen(false)
  }

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FAFAFA] border-r border-neutral-200 text-neutral-900 select-none">
      {/* 1. Brand & Workspace Header */}
      <div className="p-4 sm:p-5 border-b border-neutral-200 bg-white">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onNavigateHome()
              setMobileSidebarOpen(false)
            }}
            className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-extrabold text-sm tracking-widest shadow-xs group-hover:bg-black transition-colors shrink-0">
              O
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold tracking-wider text-base text-neutral-900">OLTREX</span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                  {isHomeowner ? 'Homeowner' : 'Contractor'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 font-medium truncate">Architectural Planning</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation drawer"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 -mr-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Persona Switcher Pill */}
        <div className="relative mt-4">
          <button
            type="button"
            onClick={() => setPersonaMenuOpen(!personaMenuOpen)}
            className="w-full flex items-center justify-between p-2.5 sm:p-2 min-h-[44px] sm:min-h-0 rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-left transition-colors cursor-pointer"
            aria-expanded={personaMenuOpen}
          >
            <div className="flex items-center gap-2 truncate">
              <div className="w-5 h-5 rounded-md bg-neutral-900 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                {isHomeowner ? 'H' : 'C'}
              </div>
              <div className="truncate">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block leading-tight">
                  Active Persona
                </span>
                <span className="text-xs font-semibold text-neutral-800 truncate block leading-tight">
                  {isHomeowner ? 'Homeowner Portal' : 'Contractor Portal'}
                </span>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          </button>

          {personaMenuOpen && (
            <div className="absolute top-full left-0 right-0 mt-1.5 p-1 bg-white border border-neutral-200 rounded-xl shadow-lg z-50 animate-in fade-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => {
                  onRoleChange('homeowner')
                  setPersonaMenuOpen(false)
                  setMobileSidebarOpen(false)
                }}
                className={`w-full text-left px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer ${
                  isHomeowner ? 'bg-neutral-900 text-white font-semibold' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span>Homeowner Portal</span>
                {isHomeowner && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  onRoleChange('contractor')
                  setPersonaMenuOpen(false)
                  setMobileSidebarOpen(false)
                }}
                className={`w-full text-left px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer ${
                  !isHomeowner ? 'bg-neutral-900 text-white font-semibold' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span>Contractor Portal</span>
                {!isHomeowner && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Primary Navigation List (Exact logical order per specification) */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] uppercase tracking-wider font-semibold text-neutral-400">
          {isHomeowner ? 'Homeowner Portal' : 'Contractor Portal'}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentTab === item.id
          const isLocked = item.isLocked

          return (
            <button
              key={item.id}
              type="button"
              disabled={isLocked}
              aria-disabled={isLocked}
              onClick={() => handleNavClick(item)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] lg:min-h-0 rounded-xl text-xs font-medium transition-all ${
                isLocked
                  ? 'opacity-60 text-neutral-400 bg-neutral-100/50 cursor-not-allowed'
                  : isActive
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs cursor-pointer'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-neutral-500'}`} />
                <span className="truncate text-left">{item.label}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isLocked && (
                  <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-200/80 text-neutral-500">
                    <Lock className="w-2.5 h-2.5" />
                    <span>Soon</span>
                  </span>
                )}
                {item.count !== undefined && item.count > 0 && !isLocked && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                      isActive ? 'bg-neutral-800 text-neutral-200' : 'bg-neutral-200/70 text-neutral-700'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </div>
            </button>
          )
        })}

        {/* Quick Action Button for Homeowner */}
        {isHomeowner && (
          <div className="pt-4 px-1">
            <button
              type="button"
              onClick={() => {
                onCreateProject()
                setMobileSidebarOpen(false)
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] lg:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Project</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. Bottom User & Authentication Section */}
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-neutral-200 bg-white space-y-3">
        {isAuthenticated ? (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                Verified Account
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false)
                  onOpenAccountStatus()
                }}
                className="text-[11px] text-neutral-400 hover:text-neutral-800 underline cursor-pointer py-1"
              >
                Status
              </button>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-neutral-50 border border-neutral-200">
              {userAvatarUrl ? (
                <img
                  src={userAvatarUrl}
                  alt={userDisplayName || 'User'}
                  className="w-8 h-8 rounded-lg object-cover border border-neutral-200 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {(userDisplayName || profileDisplayName).charAt(0).toUpperCase()}
                </div>
              )}
              <div className="truncate flex-1 min-w-0">
                <p className="text-xs font-semibold text-neutral-900 truncate leading-tight">
                  {userDisplayName || profileDisplayName}
                </p>
                <p className="text-[11px] text-neutral-500 truncate font-mono leading-tight">
                  {userEmail}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false)
                  onOpenProfile()
                }}
                className="text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer py-1.5"
              >
                Profile &amp; Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false)
                  onSignOut()
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 cursor-pointer py-1.5"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                Guest Demo
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                Sandbox
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 leading-tight">
              Sign in to save real projects and submit contractor bids.
            </p>
            <button
              type="button"
              onClick={() => {
                setMobileSidebarOpen(false)
                onOpenSignIn()
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] lg:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Sign In / Register</span>
            </button>
            {import.meta.env.DEV && onResetDemo && (
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false)
                  onResetDemo()
                }}
                className="w-full text-center text-[10px] text-neutral-400 hover:text-neutral-700 underline cursor-pointer pt-1"
              >
                Reset Demo Data (Dev Only)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-white text-neutral-900 flex font-sans antialiased selection:bg-neutral-900 selection:text-white">
      {/* Desktop Sidebar (Fixed Left Navigation) */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex animate-in fade-in duration-150"
          onClick={() => setMobileSidebarOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-2xl animate-in slide-in-from-left duration-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Primary Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-white">
        {/* Top App Bar: Breadcrumbs, Mobile Toggle & Top Controls */}
        <header className="sticky top-0 z-20 min-h-14 pt-[env(safe-area-inset-top)] bg-white/95 backdrop-blur-md border-b border-neutral-200 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-1.5 text-neutral-600 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
              aria-label="Open sidebar navigation"
              aria-expanded={mobileSidebarOpen}
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Breadcrumb Hierarchy */}
            <nav
              className="flex items-center gap-1.5 sm:gap-2 text-xs font-medium text-neutral-500 min-w-0 flex-1"
              aria-label="Breadcrumb"
            >
              <button
                type="button"
                onClick={onNavigateHome}
                className="hidden sm:inline hover:text-neutral-900 transition-colors cursor-pointer shrink-0"
              >
                OLTREX
              </button>
              <span className="hidden sm:inline text-neutral-300 shrink-0">/</span>
              <span className="hidden md:inline text-neutral-400 capitalize shrink-0">
                {isHomeowner ? 'Homeowner' : 'Contractor'}
              </span>
              <span className="hidden md:inline text-neutral-300 shrink-0">/</span>
              <button
                type="button"
                onClick={() => onSelectTab(currentTab)}
                className={`capitalize transition-colors cursor-pointer truncate ${
                  currentScreen === 'workspace' && projectName
                    ? 'hidden min-[380px]:inline text-neutral-500 hover:text-neutral-900 shrink-0'
                    : 'text-neutral-800 font-semibold min-w-0'
                }`}
              >
                {currentTab === 'projects'
                  ? 'My Projects'
                  : currentTab === 'opportunities'
                  ? 'Opportunities'
                  : currentTab}
              </button>
              {currentScreen === 'workspace' && projectName && (
                <>
                  <span className="hidden min-[380px]:inline text-neutral-300 shrink-0">/</span>
                  <span className="font-semibold text-neutral-900 truncate min-w-0 sm:max-w-xs">
                    {projectName}
                  </span>
                </>
              )}
            </nav>
          </div>

          {/* Right Top Bar Quick Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onRoleChange(isHomeowner ? 'contractor' : 'homeowner')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
              title="Switch between Homeowner and Contractor persona"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-neutral-500" />
              <span>Switch to {isHomeowner ? 'Contractor' : 'Homeowner'}</span>
            </button>

            {isHomeowner && currentTab !== 'projects' && (
              <button
                type="button"
                onClick={onCreateProject}
                aria-label="New Project"
                title="New Project"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="hidden min-[380px]:inline sm:hidden">New</span>
                <span className="hidden sm:inline">New Project</span>
              </button>
            )}
          </div>
        </header>

        {/* Central Working Area + Optional Contextual Panel Layout */}
        <div className="flex-1 flex flex-col xl:flex-row min-w-0">
          <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 xl:p-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-w-6xl">
            {children}
          </main>

          {/* Contextual Side Panel */}
          {rightPanel && (
            <aside className="w-full xl:w-80 shrink-0 border-t xl:border-t-0 xl:border-l border-neutral-200 bg-[#FAFAFA] p-4 sm:p-6 space-y-6">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>

      {/* Informational Locked Modal */}
      {lockedModal && (
        <UnderDevelopmentModal
          isOpen={lockedModal !== null}
          onClose={() => setLockedModal(null)}
          title={lockedModal.title}
          message={lockedModal.message}
        />
      )}
    </div>
  )
}
