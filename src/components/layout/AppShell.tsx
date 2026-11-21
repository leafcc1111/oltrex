import { useState } from 'react'
import type { FC, ReactNode } from 'react'
import {
  LayoutGrid,
  FolderKanban,
  HardHat,
  CreditCard,
  Users,
  Settings,
  Plus,
  LogOut,
  Menu,
  X,
  ArrowRightLeft,
  ChevronDown,
} from 'lucide-react'
import type { UserRole, UserProfile } from '../../types/profile'

export type NavigationTab =
  | 'overview'
  | 'projects'
  | 'contractors'
  | 'finance'
  | 'team'
  | 'profile'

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

  const isHomeowner = activeRole === 'homeowner'
  const profileDisplayName = activeProfile?.fullName || (isHomeowner ? 'Homeowner' : 'Contractor')

  const navItems: {
    id: NavigationTab
    label: string
    icon: typeof LayoutGrid
    count?: number
    underDev?: boolean
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'projects', label: 'Projects Portfolio', icon: FolderKanban, count: totalProjects },
    { id: 'contractors', label: 'Contractor Directory', icon: HardHat },
    { id: 'finance', label: 'Finance', icon: CreditCard, underDev: true },
    { id: 'team', label: 'Team & Labour', icon: Users, underDev: true },
    { id: 'profile', label: 'Profile & Settings', icon: Settings },
  ]

  const handleNavClick = (tab: NavigationTab) => {
    onSelectTab(tab)
    setMobileSidebarOpen(false)
  }

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FAFAFA] border-r border-neutral-200 text-neutral-900 select-none">
      {/* 1. Brand & Workspace Header */}
      <div className="p-5 border-b border-neutral-200 bg-white">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none"
          >
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-extrabold text-sm tracking-widest shadow-xs group-hover:bg-black transition-colors">
              O
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-wider text-base text-neutral-900">OLTREX</span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200">
                  Studio
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 font-medium">Architectural Planning</p>
            </div>
          </button>
        </div>

        {/* Persona Switcher Pill */}
        <div className="relative mt-4">
          <button
            type="button"
            onClick={() => setPersonaMenuOpen(!personaMenuOpen)}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-left transition-colors cursor-pointer"
            aria-expanded={personaMenuOpen}
          >
            <div className="flex items-center gap-2 truncate">
              <div className="w-5 h-5 rounded-md bg-neutral-900 text-white flex items-center justify-center text-[10px] font-bold">
                {isHomeowner ? 'H' : 'C'}
              </div>
              <div className="truncate">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block leading-tight">
                  Active Persona
                </span>
                <span className="text-xs font-semibold text-neutral-800 truncate block leading-tight">
                  {isHomeowner ? 'Homeowner Mode' : 'Contractor Mode'}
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
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer ${
                  isHomeowner ? 'bg-neutral-900 text-white font-semibold' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span>Homeowner Mode</span>
                {isHomeowner && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  onRoleChange('contractor')
                  setPersonaMenuOpen(false)
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer ${
                  !isHomeowner ? 'bg-neutral-900 text-white font-semibold' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span>Contractor Mode</span>
                {!isHomeowner && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Primary Navigation List */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] uppercase tracking-wider font-semibold text-neutral-400">
          Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-neutral-500'}`} />
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {item.underDev && (
                  <span
                    className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200/70 text-neutral-500'
                    }`}
                  >
                    Dev
                  </span>
                )}
                {item.count !== undefined && item.count > 0 && (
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

        {/* Quick Action Button */}
        <div className="pt-4 px-1">
          <button
            type="button"
            onClick={() => {
              onCreateProject()
              setMobileSidebarOpen(false)
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Project</span>
          </button>
        </div>
      </div>

      {/* 3. Bottom User & Authentication Section */}
      <div className="p-4 border-t border-neutral-200 bg-white space-y-3">
        {isAuthenticated ? (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                Google Connected
              </span>
              <button
                type="button"
                onClick={onOpenAccountStatus}
                className="text-[11px] text-neutral-400 hover:text-neutral-800 underline cursor-pointer"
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
              <div className="truncate flex-1">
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
                onClick={onOpenProfile}
                className="text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Profile Settings
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 cursor-pointer"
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
              Sign in with your Google account to save real projects.
            </p>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Continue with Google</span>
            </button>
            {import.meta.env.DEV && onResetDemo && (
              <button
                type="button"
                onClick={onResetDemo}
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
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-2xl animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Primary Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-white">
        {/* Top App Bar: Breadcrumbs, Mobile Toggle & Top Controls */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 truncate">
            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="lg:hidden p-1.5 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Open sidebar navigation"
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Breadcrumb Hierarchy */}
            <nav className="flex items-center gap-2 text-xs font-medium text-neutral-500 truncate" aria-label="Breadcrumb">
              <button
                type="button"
                onClick={onNavigateHome}
                className="hover:text-neutral-900 transition-colors cursor-pointer"
              >
                OLTREX
              </button>
              <span className="text-neutral-300">/</span>
              <span className="capitalize text-neutral-700">
                {currentTab === 'projects' ? 'Portfolio' : currentTab}
              </span>
              {currentScreen === 'workspace' && projectName && (
                <>
                  <span className="text-neutral-300">/</span>
                  <span className="font-semibold text-neutral-900 truncate max-w-xs">{projectName}</span>
                </>
              )}
            </nav>
          </div>

          {/* Right Top Bar Quick Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onRoleChange(isHomeowner ? 'contractor' : 'homeowner')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
              title="Switch between Homeowner and Contractor persona"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-neutral-500" />
              <span>Switch to {isHomeowner ? 'Contractor' : 'Homeowner'}</span>
            </button>

            {currentTab !== 'projects' && (
              <button
                type="button"
                onClick={onCreateProject}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Project</span>
              </button>
            )}
          </div>
        </header>

        {/* Central Working Area + Optional Contextual Panel Layout */}
        <div className="flex-1 flex flex-col xl:flex-row min-w-0">
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 xl:p-10 max-w-6xl">
            {children}
          </main>

          {/* Contextual Side Panel (if supplied, e.g. for workspace details) */}
          {rightPanel && (
            <aside className="w-full xl:w-80 shrink-0 border-t xl:border-t-0 xl:border-l border-neutral-200 bg-[#FAFAFA] p-6 space-y-6">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
