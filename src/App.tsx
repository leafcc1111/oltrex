import { useState, useEffect } from 'react'
import type { Project } from './types/project'
import { getStoredProjects, saveStoredProjects, resetToDemo } from './data/sampleProjects'
import { deleteProjectDocuments } from './services/documentStorage'
import { Header } from './components/common/Header'
import { Dashboard } from './components/dashboard/Dashboard'
import { CreateProjectWizard } from './components/onboarding/CreateProjectWizard'
import { ProjectWorkspace } from './components/workspace/ProjectWorkspace'

export function App() {
  const [projects, setProjects] = useState<Project[]>(() => getStoredProjects())
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'create' | 'workspace' | 'edit'>('dashboard')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)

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
    // Clean up physical documents in IndexedDB for the deleted project
    deleteProjectDocuments(projectId).catch((err) => {
      console.warn(`Could not clean up stored documents for project ${projectId}:`, err)
    })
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

  const handleEditProjectSetup = () => {
    setCurrentScreen('edit')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleProjectUpdated = (updated: Project) => {
    handleUpdateProject(updated)
    setCurrentScreen('workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleBackToDashboard = () => {
    setCurrentScreen('dashboard')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Reset demo: wipe storage, clean up non-demo IndexedDB documents, restore demo project
  const handleResetDemo = () => {
    projects.forEach((p) => {
      if (p.id !== 'demo-project-v1') {
        deleteProjectDocuments(p.id).catch((err) => {
          console.warn(`Could not clean up stored documents for project ${p.id} on reset:`, err)
        })
      }
    })
    resetToDemo()
    setProjects(getStoredProjects())
    setSelectedProjectId(null)
    setCurrentScreen('dashboard')
    setShowResetConfirm(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#F6F3EE] text-[#24211F] flex flex-col font-sans selection:bg-[#C65D36] selection:text-white">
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

        {currentScreen === 'edit' && selectedProject && (
          <CreateProjectWizard
            initialProject={selectedProject}
            onCancel={() => setCurrentScreen('workspace')}
            onProjectCreated={handleProjectUpdated}
          />
        )}

        {currentScreen === 'workspace' && selectedProject && (
          <ProjectWorkspace
            project={selectedProject}
            onBackToDashboard={handleBackToDashboard}
            onUpdateProject={handleUpdateProject}
            onEditProjectSetup={handleEditProjectSetup}
          />
        )}

        {currentScreen === 'workspace' && !selectedProject && (
          <div className="max-w-md mx-auto py-20 text-center px-4">
            <h3 className="text-xl font-semibold text-[#24211F] mb-2">Project Not Found</h3>
            <p className="text-[14px] text-[#716A64] mb-6">The requested project could not be found or has been removed.</p>
            <button
              type="button"
              onClick={handleBackToDashboard}
              className="px-5 py-2.5 text-[14px] font-semibold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-lg transition-all shadow-sm"
            >
              Return to Portfolio
            </button>
          </div>
        )}
      </main>

      {/* Modern Substantial Footer */}
      <footer className="border-t border-[#E5DDD5] bg-white/70 backdrop-blur-xs py-7 mt-16 text-[13px] text-[#716A64]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-extrabold tracking-wider text-[#24211F] text-[15px]">OLTREX</span>
            <span className="text-[#E5DDD5]">•</span>
            <span>Architectural Planning & Capital Construction Platform</span>
          </div>
          <div className="flex items-center gap-4 text-[13px] text-[#716A64]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#C65D36]" />
              Local Storage Connected
            </span>
            <span className="text-[#E5DDD5]">•</span>
            <span>Release 2.5</span>
            <span className="text-[#E5DDD5]">•</span>
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="text-[#716A64] hover:text-[#A94A2B] transition-colors underline underline-offset-2"
            >
              Reset Demo
            </button>
          </div>
        </div>
      </footer>

      {/* Reset Demo Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DDD5] p-7 max-w-md w-full shadow-2xl space-y-4">
            <h4 className="text-xl font-bold text-[#24211F]">Reset to Demo?</h4>
            <p className="text-[14px] text-[#716A64] leading-relaxed">
              This will delete all projects in your browser's local storage and restore the single demo project. Any work you have saved will be permanently lost.
            </p>
            <p className="text-[13px] text-[#C65D36] font-semibold">
              This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5DDD5]">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-[14px] font-semibold text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="px-5 py-2 text-[14px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                Yes, Reset Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
