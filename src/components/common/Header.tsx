import type { FC } from 'react'
import { Plus, LayoutGrid, CheckCircle2 } from 'lucide-react'

interface HeaderProps {
  currentScreen: 'dashboard' | 'create' | 'workspace'
  onNavigateHome: () => void
  onCreateProject: () => void
  totalProjects: number
}

export const Header: FC<HeaderProps> = ({
  currentScreen,
  onNavigateHome,
  onCreateProject,
  totalProjects,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E5DED2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29483D] rounded-md transition-transform"
          >
            <div className="w-8 h-8 rounded-lg bg-[#29483D] text-[#F5F2EA] flex items-center justify-center font-serif font-bold text-base tracking-wider shadow-xs group-hover:bg-[#1F382F] transition-colors">
              O
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-wider text-base text-[#262B27] font-serif">OLTREX</span>
                <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#DCE5DC] text-[#29483D] font-medium border border-[#DCE5DC]">
                  Architecture
                </span>
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 text-xs font-medium">
            <button
              type="button"
              onClick={onNavigateHome}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors ${
                currentScreen === 'dashboard'
                  ? 'bg-[#29483D] text-[#F5F2EA] font-semibold'
                  : 'text-[#262B27]/80 hover:text-[#262B27] hover:bg-[#DCE5DC]/50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 opacity-80" />
              <span>Projects Portfolio</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                currentScreen === 'dashboard' ? 'bg-[#1F382F] text-[#DCE5DC]' : 'bg-[#E5DED2] text-[#262B27]'
              }`}>
                {totalProjects}
              </span>
            </button>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#576059] mr-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#29483D]" />
            <span>Local Secure Storage</span>
          </div>

          {currentScreen !== 'create' && (
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] active:bg-[#162822] rounded-lg transition-colors shadow-xs focus:outline-none focus:ring-2 focus:ring-[#29483D]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
