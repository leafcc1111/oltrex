import { useState, useEffect } from 'react'
import type { Project } from './types/project'
import type { UserRole, UserProfile, HomeownerProfile, ContractorProfile } from './types/profile'
import { getStoredProjects, saveStoredProjects, resetToDemo } from './data/sampleProjects'
import {
  getActiveRole,
  setActiveRole as setStoredActiveRole,
  getActiveProfile,
  updateProfile,
  createHomeownerProfile,
  createContractorProfile,
  resetProfilesToDemo,
  syncUserProfileWithCloud,
  saveHomeownerProfileToCloud,
  saveContractorProfileToCloud,
} from './services/profileStorage'
import {
  saveProjectToCloud,
  loadUserProjectsFromCloud,
} from './services/projectStorageSync'
import { supabase, isSupabaseConfigured } from './services/supabaseClient'
import { cleanProductionStorage } from './services/dataBackupAndCleanup'
import { deleteProjectDocuments } from './services/documentStorage'
import { useAuth } from './context/useAuth'
import { AppShell, type NavigationTab } from './components/layout/AppShell'
import { OverviewScreen } from './components/overview/OverviewScreen'
import { Dashboard } from './components/dashboard/Dashboard'
import { ContractorDashboard } from './components/dashboard/ContractorDashboard'
import { ContractorDirectoryScreen } from './components/contractors/ContractorDirectoryScreen'
import { FinanceScreen } from './components/finance/FinanceScreen'
import { ProfileSettingsScreen } from './components/profile/ProfileSettingsScreen'
import { CreateProjectWizard } from './components/onboarding/CreateProjectWizard'
import { ProjectWorkspace } from './components/workspace/ProjectWorkspace'
import { RoleSelectScreen } from './components/profile/RoleSelectScreen'
import { ProfileViewModal } from './components/profile/ProfileViewModal'
import { HomeownerProfileModal } from './components/profile/HomeownerProfileModal'
import { ContractorProfileModal } from './components/profile/ContractorProfileModal'
import { SignInModal } from './components/auth/SignInModal'
import { AccountConnectedModal } from './components/auth/AccountConnectedModal'

export function App() {
  const { user, signOut } = useAuth()

  const [projects, setProjects] = useState<Project[]>(() => {
    cleanProductionStorage()
    return getStoredProjects()
  })
  const [currentTab, setCurrentTab] = useState<NavigationTab>('overview')
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'create' | 'workspace' | 'edit'>('dashboard')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  // Marketplace Role & Profile States
  const [activeRole, setActiveRole] = useState<UserRole>(() => getActiveRole() || 'homeowner')
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(() => getActiveProfile())
  const [showRoleSelectModal, setShowRoleSelectModal] = useState(false)
  const [showProfileViewModal, setShowProfileViewModal] = useState(false)
  const [showProfileEditModal, setShowProfileEditModal] = useState(false)

  // Auth Modals State
  const [showSignInModal, setShowSignInModal] = useState(false)
  const [showAccountStatusModal, setShowAccountStatusModal] = useState(false)

  // Save projects to localStorage on any modification
  useEffect(() => {
    saveStoredProjects(projects)
  }, [projects])

  // Synchronize authenticated user profiles with Supabase PostgreSQL cloud
  useEffect(() => {
    if (user?.id) {
      syncUserProfileWithCloud(user.id, user.email).then(
        ({ homeowner, contractor, activeRole: cloudRole }) => {
          if (cloudRole) {
            setActiveRole(cloudRole)
          }
          const prof = getActiveProfile()
          setActiveProfile(prof)

          // Fresh User Onboarding Flow:
          // If the authenticated user has no homeowner profile and no contractor profile,
          // immediately guide them to create their official profile
          if (!homeowner && !contractor && (!prof || prof.isSampleData)) {
            setShowProfileEditModal(true)
          }
        }
      )

      loadUserProjectsFromCloud(user.id).then((cloudProjects) => {
        if (cloudProjects.length > 0) {
          setProjects(cloudProjects)
          saveStoredProjects(cloudProjects)
        }
      })
    }
  }, [user])

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null

  const handleSelectTab = (tab: NavigationTab) => {
    setCurrentTab(tab)
    if (tab === 'projects') {
      setCurrentScreen('dashboard')
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectRole = (newRole: UserRole) => {
    setStoredActiveRole(newRole)
    setActiveRole(newRole)
    setActiveProfile(getActiveProfile())
    setShowRoleSelectModal(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId)
    setCurrentTab('projects')
    setCurrentScreen('workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleOpenCreate = () => {
    setCurrentTab('projects')
    setCurrentScreen('create')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleProjectCreated = async (newProject: Project) => {
    const updatedList = [newProject, ...projects]
    setProjects(updatedList)
    saveStoredProjects(updatedList)
    setSelectedProjectId(newProject.id)
    setCurrentScreen('workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })

    if (user?.id) {
      await saveProjectToCloud(newProject, user.id)
    }
  }

  const handleDeleteProject = async (projectId: string) => {
    deleteProjectDocuments(projectId).catch((err) => {
      console.warn(`Could not clean up stored documents for project ${projectId}:`, err)
    })
    if (user?.id && isSupabaseConfigured && supabase) {
      try {
        await supabase.from('projects').delete().eq('id', projectId).eq('owner_id', user.id)
      } catch (err) {
        console.warn('Could not delete project from cloud:', err)
      }
    }
    const updatedList = projects.filter((p) => p.id !== projectId)
    setProjects(updatedList)
    saveStoredProjects(updatedList)
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null)
      setCurrentScreen('dashboard')
    }
  }

  const handleUpdateProject = async (updated: Project) => {
    const updatedList = projects.map((p) => (p.id === updated.id ? updated : p))
    setProjects(updatedList)
    saveStoredProjects(updatedList)

    if (user?.id) {
      await saveProjectToCloud(updated, user.id)
    }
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
    setCurrentTab('projects')
    setCurrentScreen('dashboard')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Profile Save Handlers with Supabase Cloud Sync
  const handleSaveHomeownerProfile = async (
    data: Omit<HomeownerProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
  ) => {
    if (user?.id) {
      const saved = await saveHomeownerProfileToCloud(user.id, data)
      setActiveProfile(saved)
    } else {
      if (activeProfile && activeProfile.role === 'homeowner') {
        const updated = updateProfile(activeProfile.id, data)
        setActiveProfile(updated)
      } else {
        const created = createHomeownerProfile(data)
        setActiveProfile(created)
      }
    }
    setShowProfileEditModal(false)
  }

  const handleSaveContractorProfile = async (
    data: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
  ) => {
    if (user?.id) {
      const saved = await saveContractorProfileToCloud(user.id, data)
      setActiveProfile(saved)
    } else {
      if (activeProfile && activeProfile.role === 'contractor') {
        const updated = updateProfile(activeProfile.id, data)
        setActiveProfile(updated)
      } else {
        const created = createContractorProfile(data)
        setActiveProfile(created)
      }
    }
    setShowProfileEditModal(false)
  }

  // Reset demo
  const handleResetDemo = () => {
    projects.forEach((p) => {
      if (p.id !== 'demo-project-v1') {
        deleteProjectDocuments(p.id).catch((err) => {
          console.warn(`Could not clean up stored documents for project ${p.id} on reset:`, err)
        })
      }
    })
    resetToDemo()
    resetProfilesToDemo()
    setProjects(getStoredProjects())
    setActiveRole(getActiveRole() || 'homeowner')
    setActiveProfile(getActiveProfile())
    setSelectedProjectId(null)
    setCurrentTab('overview')
    setCurrentScreen('dashboard')
    setShowResetConfirm(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    (user?.email ? user.email.split('@')[0] : null)

  const userAvatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null

  return (
    <AppShell
      currentTab={currentTab}
      onSelectTab={handleSelectTab}
      currentScreen={currentScreen}
      projectName={selectedProject?.name}
      onNavigateHome={handleBackToDashboard}
      onCreateProject={handleOpenCreate}
      totalProjects={projects.length}
      activeRole={activeRole}
      activeProfile={activeProfile}
      onRoleChange={handleSelectRole}
      onOpenRoleSelect={() => setShowRoleSelectModal(true)}
      onOpenProfile={() => setShowProfileViewModal(true)}
      isAuthenticated={Boolean(user)}
      userEmail={user?.email ?? null}
      userDisplayName={userDisplayName}
      userAvatarUrl={userAvatarUrl}
      onOpenSignIn={() => setShowSignInModal(true)}
      onOpenAccountStatus={() => setShowAccountStatusModal(true)}
      onSignOut={signOut}
      onResetDemo={() => setShowResetConfirm(true)}
    >
      {/* TAB 1: OVERVIEW SCREEN */}
      {currentTab === 'overview' && (
        <OverviewScreen
          projects={projects}
          activeRole={activeRole}
          activeProfile={activeProfile}
          onSelectProject={handleSelectProject}
          onCreateProject={handleOpenCreate}
          onNavigateToTab={handleSelectTab}
        />
      )}

      {/* TAB 2: MY PROJECTS */}
      {currentTab === 'projects' && (
        <>
          {activeRole === 'contractor' ? (
            <ContractorDashboard
              contractor={
                (activeProfile && activeProfile.role === 'contractor'
                  ? activeProfile
                  : null) as ContractorProfile
              }
              onEditProfile={() => setShowProfileEditModal(true)}
              onSwitchToHomeowner={() => handleSelectRole('homeowner')}
              onSelectProject={handleSelectProject}
            />
          ) : (
            <>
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
                <div className="max-w-md mx-auto py-16 text-center px-4">
                  <h3 className="text-base font-bold text-neutral-900 mb-1">Project Not Found</h3>
                  <p className="text-xs text-neutral-500 mb-4 leading-relaxed">
                    The requested project could not be found or has been removed.
                  </p>
                  <button
                    type="button"
                    onClick={handleBackToDashboard}
                    className="px-4 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-xl transition-colors cursor-pointer"
                  >
                    Return to Portfolio
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* TAB 3: CONTRACTOR DIRECTORY */}
      {currentTab === 'contractors' && (
        <ContractorDirectoryScreen
          onNavigateToProjects={() => {
            setCurrentTab('projects')
            setCurrentScreen('dashboard')
          }}
        />
      )}

      {/* TAB 4: DEDICATED FINANCIAL MANAGEMENT */}
      {currentTab === 'finance' && (
        <FinanceScreen
          projects={projects}
          selectedProjectId={selectedProjectId}
          onSelectProject={(id) => setSelectedProjectId(id)}
        />
      )}

      {/* TAB 5: TEAM & LABOUR MANAGEMENT */}
      {currentTab === 'team' && (
        <div className="space-y-6">
          {selectedProject || projects[0] ? (
            <ProjectWorkspace
              project={selectedProject || projects[0]}
              onBackToDashboard={handleBackToDashboard}
              onUpdateProject={handleUpdateProject}
              onEditProjectSetup={handleEditProjectSetup}
            />
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900 mb-1">No Projects to Display</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                Create a project to start assigning architects, structural consultants, and workforce.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: MY PROFILE & PERSONA SETTINGS */}
      {currentTab === 'profile' && (
        <ProfileSettingsScreen
          activeRole={activeRole}
          activeProfile={activeProfile}
          onRoleChange={handleSelectRole}
          onEditHomeownerProfile={() => {
            setActiveRole('homeowner')
            setShowProfileEditModal(true)
          }}
          onEditContractorProfile={() => {
            setActiveRole('contractor')
            setShowProfileEditModal(true)
          }}
          isAuthenticated={Boolean(user)}
          userEmail={user?.email}
          userDisplayName={userDisplayName}
          onSignOut={signOut}
          onOpenSignIn={() => setShowSignInModal(true)}
        />
      )}

      {/* Modals */}
      {showSignInModal && (
        <SignInModal
          isOpen={showSignInModal}
          onClose={() => setShowSignInModal(false)}
        />
      )}

      {showAccountStatusModal && (
        <AccountConnectedModal
          isOpen={showAccountStatusModal}
          onClose={() => setShowAccountStatusModal(false)}
        />
      )}

      {showRoleSelectModal && (
        <RoleSelectScreen
          currentRole={activeRole}
          onSelectRole={handleSelectRole}
          onCancel={() => setShowRoleSelectModal(false)}
          isModal={true}
        />
      )}

      {showProfileViewModal && (
        <ProfileViewModal
          isOpen={showProfileViewModal}
          profile={activeProfile}
          onClose={() => setShowProfileViewModal(false)}
          onEdit={() => {
            setShowProfileViewModal(false)
            setShowProfileEditModal(true)
          }}
          onSwitchRole={() => {
            setShowProfileViewModal(false)
            setShowRoleSelectModal(true)
          }}
        />
      )}

      {showProfileEditModal && activeRole === 'homeowner' && (
        <HomeownerProfileModal
          isOpen={showProfileEditModal}
          profile={
            activeProfile && activeProfile.role === 'homeowner'
              ? (activeProfile as HomeownerProfile)
              : null
          }
          defaultName={userDisplayName}
          defaultEmail={user?.email}
          onSave={handleSaveHomeownerProfile}
          onCancel={() => setShowProfileEditModal(false)}
        />
      )}

      {showProfileEditModal && activeRole === 'contractor' && (
        <ContractorProfileModal
          isOpen={showProfileEditModal}
          profile={
            activeProfile && activeProfile.role === 'contractor'
              ? (activeProfile as ContractorProfile)
              : null
          }
          defaultName={userDisplayName}
          defaultEmail={user?.email}
          onSave={handleSaveContractorProfile}
          onCancel={() => setShowProfileEditModal(false)}
        />
      )}

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 max-w-md w-full shadow-2xl space-y-3">
            <h4 className="text-base font-bold text-neutral-900">Reset to Demo State?</h4>
            <p className="text-xs text-neutral-500 leading-relaxed">
              This will restore the sample demo project and the interactive demo profiles (Homeowner and Contractor).
              Any local draft records will be reset to the original sample state.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-lg transition-colors shadow-xs cursor-pointer"
              >
                Reset Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}

export default App
