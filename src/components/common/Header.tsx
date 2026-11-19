import type { FC } from 'react'
import { Plus, LayoutGrid } from 'lucide-react'

interface HeaderProps {
  currentScreen: 'dashboard' | 'create' | 'workspace' | 'edit'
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
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E5DDD5] shadow-[0_1px_3px_rgba(36,33,31,0.03)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C65D36] rounded-lg transition-transform"
          >
            <div className="w-9 h-9 rounded-lg bg-[#24211F] text-white flex items-center justify-center font-bold text-lg tracking-wider shadow-sm group-hover:bg-[#C65D36] transition-colors duration-200">
              O
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-extrabold tracking-wide text-xl text-[#24211F]">OLTREX</span>
                <span className="text-[12px] uppercase tracking-wider px-2 py-0.5 rounded font-semibold bg-[#F6E7DF] text-[#C65D36]">
                  Studio
                </span>
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1.5 text-[14px] font-medium">
            <button
              type="button"
              onClick={onNavigateHome}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-2 transition-all duration-200 ${
                currentScreen === 'dashboard'
                  ? 'bg-[#24211F] text-white font-semibold shadow-xs'
                  : 'text-[#716A64] hover:text-[#24211F] hover:bg-[#F6E7DF]/40'
              }`}
            >
              <LayoutGrid className="w-4 h-4 opacity-80" />
              <span>Projects Portfolio</span>
              <span className={`text-[12px] px-2 py-0.5 rounded-full font-mono font-semibold ${
                currentScreen === 'dashboard' ? 'bg-[#3A3532] text-[#F6E7DF]' : 'bg-[#E5DDD5] text-[#24211F]'
              }`}>
                {totalProjects}
              </span>
            </button>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3.5">
          <div className="hidden sm:flex items-center gap-2 text-[13px] text-[#716A64] mr-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Local Browser Storage</span>
          </div>

          {currentScreen !== 'create' && (
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-[14px] font-semibold text-white bg-[#C65D36] hover:bg-[#A94A2B] active:bg-[#8F3E22] rounded-lg transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/30 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Project</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
