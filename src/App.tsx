import { useState, useEffect } from 'react'
import type { Project } from './types/project'
import { getStoredProjects, saveStoredProjects } from './data/sampleProjects'
import { Header } from './components/common/Header'
import { Dashboard } from './components/dashboard/Dashboard'
import { CreateProjectWizard } from './components/onboarding/CreateProjectWizard'
import { ProjectWorkspace } from './components/workspace/ProjectWorkspace'

export function App() {
  const [projects, setProjects] = useState<Project[]>(() => getStoredProjects())
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'create' | 'workspace'>('dashboard')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)

  // Save to localStorage on any modification
  useEffect(() => {
    saveStoredProjects(projects)
  }, [projects])

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId)
    setCurrentScreen('workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleOpenCreate = () => {
    setCurrentScreen('create')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleProjectCreated = (newProject: Project) => {
    const updatedList = [newProject, ...projects]
    setProjects(updatedList)
    saveStoredProjects(updatedList)
    setSelectedProjectId(newProject.id)
    setCurrentScreen('workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDeleteProject = (projectId: string) => {
    const updatedList = projects.filter((p) => p.id !== projectId)
    setProjects(updatedList)
    saveStoredProjects(updatedList)
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null)
      setCurrentScreen('dashboard')
    }
  }

  const handleUpdateProject = (updated: Project) => {
    const updatedList = projects.map((p) => (p.id === updated.id ? updated : p))
    setProjects(updatedList)
    saveStoredProjects(updatedList)
  }

  const handleBackToDashboard = () => {
    setCurrentScreen('dashboard')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#F5F2EA] text-[#262B27] flex flex-col font-sans selection:bg-[#29483D] selection:text-[#F5F2EA]">
      {/* Top Header */}
      <Header
        currentScreen={currentScreen}
        onNavigateHome={handleBackToDashboard}
        onCreateProject={handleOpenCreate}
        totalProjects={projects.length}
      />

      {/* Main Content Areas */}
      <main className="flex-1">
        {currentScreen === 'dashboard' && (
          <Dashboard
            projects={projects}
            onSelectProject={handleSelectProject}
            onCreateProject={handleOpenCreate}
            onDeleteProject={handleDeleteProject}
          />
        )}

        {currentScreen === 'create' && (
          <CreateProjectWizard
            onCancel={handleBackToDashboard}
            onProjectCreated={handleProjectCreated}
          />
        )}

        {currentScreen === 'workspace' && selectedProject && (
          <ProjectWorkspace
            project={selectedProject}
            onBackToDashboard={handleBackToDashboard}
            onUpdateProject={handleUpdateProject}
          />
        )}

        {currentScreen === 'workspace' && !selectedProject && (
          <div className="max-w-md mx-auto py-16 text-center">
            <p className="text-xs text-[#576059] mb-4">The requested project could not be found.</p>
            <button
              type="button"
              onClick={handleBackToDashboard}
              className="px-4 py-2 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] rounded-lg hover:bg-[#1F382F] transition-colors"
            >
              Return to Projects Portfolio
            </button>
          </div>
        )}
      </main>

      {/* Luxury Minimalist Footer */}
      <footer className="border-t border-[#E5DED2] bg-[#FAF8F5]/80 py-6 mt-12 text-xs text-[#576059]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-[#262B27] tracking-wider">OLTREX</span>
            <span>•</span>
            <span>Architectural Planning & Capital Architecture Platform</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-[#838E85]">
            <span>Local Secure Client Storage</span>
            <span>•</span>
            <span>Release 2.0.0</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
