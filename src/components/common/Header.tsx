import { useState, useRef, useEffect } from 'react'
import type { FC } from 'react'
import {
  Plus,
  LayoutGrid,
  HardHat,
  Home,
  User,
  ArrowRightLeft,
  ChevronDown,
  LogOut,
  CheckCircle2,
  Menu,
  X,
  CreditCard,
  Briefcase,
} from 'lucide-react'
import type { UserRole, UserProfile } from '../../types/profile'

export type NavigationTab =
  | 'overview'
  | 'projects'
  | 'contractors'
  | 'finance'
  | 'team'
  | 'profile'

interface HeaderProps {
  currentTab: NavigationTab
  onSelectTab: (tab: NavigationTab) => void
  currentScreen: 'dashboard' | 'create' | 'workspace' | 'edit'
  onNavigateHome: () => void
  onCreateProject: () => void
  totalProjects: number
  activeRole: UserRole
  activeProfile: UserProfile | null
  onOpenRoleSelect: () => void
  onOpenProfile: () => void
  // Authentication Props
  isAuthenticated: boolean
  userEmail?: string | null
  userDisplayName?: string | null
  userAvatarUrl?: string | null
  onOpenSignIn: () => void
  onOpenAccountStatus: () => void
  onSignOut: () => void
}

export const Header: FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  currentScreen,
  onNavigateHome,
  onCreateProject,
  totalProjects,
  activeRole,
  activeProfile,
  onOpenRoleSelect,
  onOpenProfile,
  isAuthenticated,
  userEmail,
  userDisplayName,
  userAvatarUrl,
  onOpenSignIn,
  onOpenAccountStatus,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [menuOpen])

  const isHomeowner = activeRole === 'homeowner'
  const isContractor = activeRole === 'contractor'

  const profileDisplayName = activeProfile
    ? isContractor && 'businessName' in activeProfile && activeProfile.businessName
      ? activeProfile.businessName
      : activeProfile.fullName
    : isHomeowner
    ? 'Homeowner'
    : 'Contractor'

  const navItems: { id: NavigationTab; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'projects', label: 'My Projects', icon: Home },
    { id: 'contractors', label: 'Contractors', icon: HardHat },
    { id: 'finance', label: 'Finance', icon: CreditCard },
    { id: 'team', label: 'Team & Labour', icon: Briefcase },
    { id: 'profile', label: 'My Profile', icon: User },
  ]

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E5DDD5] shadow-[0_1px_3px_rgba(36,33,31,0.03)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => {
              if (onNavigateHome) onNavigateHome()
              else onSelectTab('overview')
            }}
            className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C65D36] rounded-lg transition-transform cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#24211F] text-white flex items-center justify-center font-bold text-lg tracking-wider shadow-xs group-hover:bg-[#C65D36] transition-colors duration-200">
              O
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-wide text-xl text-[#24211F]">OLTREX</span>
                <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded font-semibold bg-[#F6E7DF] text-[#C65D36]">
                  Studio
                </span>
              </div>
            </div>
          </button>

          {/* Desktop Navigation Tabs (Ellipsus-Style Clean Structure) */}
          <nav className="hidden xl:flex items-center gap-1 text-[13px] font-semibold">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = currentTab === item.id && currentScreen !== 'workspace' && currentScreen !== 'create'
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#24211F] text-white shadow-xs'
                      : 'text-[#716A64] hover:text-[#24211F] hover:bg-[#FAF8F5]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#C65D36]' : 'text-[#716A64]'}`} />
                  <span>{item.label}</span>
                  {item.id === 'projects' && (
                    <span
                      className={`text-[11px] font-mono px-1.5 py-0.2 rounded-md ${
                        isActive ? 'bg-[#3A3532] text-white' : 'bg-[#FAF8F5] text-[#716A64]'
                      }`}
                    >
                      {totalProjects}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Right Actions: Google Sign-In, Role Selector, New Project */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Sign In with Google Button (when unauthenticated) */}
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-[#24211F] bg-white hover:bg-[#FAF8F5] border border-[#E5DDD5] hover:border-[#24211F] rounded-xl transition-all shadow-2xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span className="hidden sm:inline">Sign In with Google</span>
              <span className="sm:hidden">Sign In</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccountStatus}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
              title="View Google Account Status"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Google Connected</span>
            </button>
          )}

          {/* Persona Menu Pill */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 px-3 py-1.5 sm:px-3 sm:py-2 rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] hover:bg-white hover:border-[#C65D36]/40 text-[#24211F] text-[13px] font-medium transition-all shadow-2xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20"
              aria-expanded={menuOpen}
              aria-label="User profile and role menu"
            >
              {isAuthenticated && userAvatarUrl ? (
                <img
                  src={userAvatarUrl}
                  alt={userDisplayName || 'User'}
                  className="w-6 h-6 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                    isHomeowner ? 'bg-[#C65D36]' : 'bg-[#24211F]'
                  }`}
                >
                  {isHomeowner ? <Home className="w-3.5 h-3.5" /> : <HardHat className="w-3.5 h-3.5" />}
                </div>
              )}

              <div className="text-left hidden sm:block">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#716A64] leading-tight flex items-center gap-1">
                  <span>{isHomeowner ? 'Homeowner' : 'Contractor'}</span>
                  {isAuthenticated && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  )}
                </div>
                <div className="text-[13px] font-semibold text-[#24211F] truncate max-w-[130px] leading-tight">
                  {isAuthenticated && userDisplayName ? userDisplayName : profileDisplayName}
                </div>
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-[#716A64] shrink-0 ml-0.5" />
            </button>

            {/* Dropdown Menu */}
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-[#E5DDD5] shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-2.5 border-b border-[#E5DDD5]">
                  {isAuthenticated ? (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Authenticated
                        </span>
                        <span className="text-[10px] font-mono text-[#716A64]">
                          Google OAuth
                        </span>
                      </div>
                      <div className="text-[14px] font-bold text-[#24211F] truncate">
                        {userDisplayName || profileDisplayName}
                      </div>
                      {userEmail && (
                        <div className="text-[12px] text-[#716A64] truncate">
                          {userEmail}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FAF8F5] text-[#716A64] border border-[#E5DDD5]">
                          Interactive Demo Mode
                        </span>
                      </div>
                      <div className="text-[13px] font-semibold text-[#24211F]">
                        Guest Planning Workspace
                      </div>
                      <div className="text-[11px] text-[#716A64]">
                        Sign in to connect your Google account
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      if (onOpenProfile) onOpenProfile()
                      else onSelectTab('profile')
                    }}
                    className="w-full px-3 py-2 text-left text-[13px] font-medium text-[#24211F] hover:bg-[#FAF8F5] rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <User className="w-4 h-4 text-[#716A64]" />
                    <span>My Profile &amp; Personas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      onOpenRoleSelect()
                    }}
                    className="w-full px-3 py-2 text-left text-[13px] font-medium text-[#24211F] hover:bg-[#FAF8F5] rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <ArrowRightLeft className="w-4 h-4 text-[#C65D36]" />
                    <span>
                      Switch Persona ({isHomeowner ? 'Contractor' : 'Homeowner'})
                    </span>
                  </button>

                  {isAuthenticated && (
                    <div className="pt-1 border-t border-[#E5DDD5]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          onSignOut()
                        }}
                        className="w-full px-3 py-2 text-left text-[13px] font-medium text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out of Google</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* New Project Button */}
          {isHomeowner && (
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 text-[13px] sm:text-[14px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-all shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">New Project</span>
              <span className="sm:hidden">New</span>
            </button>
          )}

          {/* Mobile Navigation Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="xl:hidden p-2 text-[#716A64] hover:text-[#24211F] rounded-xl hover:bg-[#FAF8F5] transition-colors cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="xl:hidden bg-white border-b border-[#E5DDD5] px-4 pt-3 pb-5 space-y-1 animate-in slide-in-from-top-2 duration-150">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = currentTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id)
                  setMobileNavOpen(false)
                }}
                className={`w-full px-4 py-2.5 rounded-xl flex items-center justify-between text-[14px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#24211F] text-white'
                    : 'text-[#716A64] hover:text-[#24211F] hover:bg-[#FAF8F5]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#C65D36]' : 'text-[#716A64]'}`} />
                  <span>{item.label}</span>
                </div>
                {item.id === 'projects' && (
                  <span className="text-[12px] font-mono px-2 py-0.5 rounded-full bg-[#FAF8F5] text-[#24211F]">
                    {totalProjects}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </header>
  )
}
