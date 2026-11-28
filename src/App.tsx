import { useState, useEffect, useCallback, useMemo } from 'react'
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
  setProjectVisibility,
  saveProjectToCloud,
  loadUserProjectsFromCloud,
} from './services/projectStorageSync'
import { isDemoMode } from './services/demoMode'
import { deleteDemoProject } from './services/demoStore'
import { supabase, isSupabaseConfigured } from './services/supabaseClient'
import { cleanProductionStorage } from './services/dataBackupAndCleanup'
import { deleteProjectDocuments } from './services/documentStorage'
import { useAuth } from './context/useAuth'
import { AppShell, type NavigationTab } from './components/layout/AppShell'
import { OverviewScreen } from './components/overview/OverviewScreen'
import { Dashboard } from './components/dashboard/Dashboard'
import { ContractorDashboard } from './components/dashboard/ContractorDashboard'
import { ContractorDirectoryScreen } from './components/contractors/ContractorDirectoryScreen'
import { QuotationComparisonView } from './components/quotations/QuotationComparisonView'
import { ProfileSettingsScreen } from './components/profile/ProfileSettingsScreen'
import { CreateProjectWizard } from './components/onboarding/CreateProjectWizard'
import { ProjectWorkspace } from './components/workspace/ProjectWorkspace'
import { RoleSelectScreen } from './components/profile/RoleSelectScreen'
import { ProfileViewModal } from './components/profile/ProfileViewModal'
import { HomeownerProfileModal } from './components/profile/HomeownerProfileModal'
import { ContractorProfileModal } from './components/profile/ContractorProfileModal'
import { SignInModal } from './components/auth/SignInModal'
import { AccountConnectedModal } from './components/auth/AccountConnectedModal'
import { LandingPage } from './components/landing/LandingPage'
import { ProfileOnboardingScreen } from './components/onboarding/ProfileOnboardingScreen'
import { AuthCallbackScreen } from './components/auth/AuthCallbackScreen'
import { ResetPasswordScreen } from './components/auth/ResetPasswordScreen'

type AppRoute = 'landing' | 'onboarding' | 'app' | 'callback' | 'reset-password'

export function App() {
  const { user, signOut } = useAuth()

  // ── URL Path Router & History API Synchronization ──
  const resolveInitialRoute = useCallback((): {
    route: AppRoute
    tab: NavigationTab
    role: UserRole
    authMode?: 'signin' | 'signup'
    initialError?: string
  } => {
    if (typeof window === 'undefined') {
      return { route: 'landing', tab: 'overview', role: 'homeowner' }
    }

    const path = window.location.pathname.toLowerCase()

    // Detect Google OAuth cancellation or error params in URL query or hash
    const searchParams = new URLSearchParams(window.location.search)
    const hashParams = new URLSearchParams(
      window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
    )
    const oauthError = searchParams.get('error') || hashParams.get('error')
    if (oauthError && path !== '/auth/callback') {
      let description =
        searchParams.get('error_description') || hashParams.get('error_description') || ''
      if (oauthError === 'access_denied') {
        description = 'Google sign-in was cancelled or access was denied.'
      } else if (description) {
        description = decodeURIComponent(description.replace(/\+/g, ' '))
      } else {
        description = 'Google authentication could not be completed.'
      }
      try {
        window.history.replaceState({}, '', path === '/' ? '/' : path)
      } catch {
        // Ignore History API error
      }
      return {
        route: 'landing',
        tab: 'overview',
        role: 'homeowner',
        authMode: 'signin',
        initialError: description,
      }
    }

    if (path === '/auth/callback') {
      return { route: 'callback', tab: 'overview', role: 'homeowner' }
    }
    if (path === '/auth/reset-password') {
      return { route: 'reset-password', tab: 'overview', role: 'homeowner' }
    }
    if (path === '/auth/sign-in') {
      return { route: 'landing', tab: 'overview', role: 'homeowner', authMode: 'signin' }
    }
    if (path === '/auth/sign-up') {
      return { route: 'landing', tab: 'overview', role: 'homeowner', authMode: 'signup' }
    }
    if (path === '/onboarding/profile') {
      return { route: 'onboarding', tab: 'overview', role: 'homeowner' }
    }

    // Role-based portal subroutes
    if (path.startsWith('/app/contractor')) {
      let tab: NavigationTab = 'overview'
      if (path.includes('opportunities')) tab = 'opportunities'
      else if (path.includes('quotations')) tab = 'quotations'
      else if (path.includes('profile') || path.includes('business-profile')) tab = 'profile'
      return { route: 'app', tab, role: 'contractor' }
    }

    if (path.startsWith('/app/homeowner') || path.startsWith('/app')) {
      let tab: NavigationTab = 'overview'
      if (path.includes('projects')) tab = 'projects'
      else if (path.includes('contractors')) tab = 'contractors'
      else if (path.includes('quotations')) tab = 'quotations'
      else if (path.includes('profile')) tab = 'profile'
      return { route: 'app', tab, role: 'homeowner' }
    }

    // Default to Landing Page for root "/" and other public paths
    return { route: 'landing', tab: 'overview', role: getActiveRole() || 'homeowner' }
  }, [])

  const initial = useMemo(() => resolveInitialRoute(), [resolveInitialRoute])

  const [currentRoute, setCurrentRoute] = useState<AppRoute>(initial.route)
  const [currentTab, setCurrentTab] = useState<NavigationTab>(initial.tab)
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'create' | 'workspace' | 'edit'>('dashboard')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  // Auth Modals State
  const [showSignInModal, setShowSignInModal] = useState<boolean>(Boolean(initial.authMode))
  const [signInModalMode, setSignInModalMode] = useState<'signin' | 'signup'>(
    initial.authMode || 'signin'
  )
  const [signInModalInitialError, setSignInModalInitialError] = useState<string | null>(
    initial.initialError || null
  )
  const [showAccountStatusModal, setShowAccountStatusModal] = useState(false)

  // Marketplace Role & Profile States
  const [activeRole, setActiveRole] = useState<UserRole>(() => initial.role || getActiveRole() || 'homeowner')
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(null)
  const [showRoleSelectModal, setShowRoleSelectModal] = useState(false)
  const [showProfileViewModal, setShowProfileViewModal] = useState(false)
  const [showProfileEditModal, setShowProfileEditModal] = useState(false)
  const [persistenceError, setPersistenceError] = useState<string | null>(null)

  // In-memory projects state
  const [projects, setProjects] = useState<Project[]>(() => {
    if (isDemoMode) {
      return []
    }
    cleanProductionStorage()
    return getStoredProjects()
  })

  // Synchronize route with browser History API on back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveInitialRoute()
      setCurrentRoute(resolved.route)
      setCurrentTab(resolved.tab)
      setActiveRole(resolved.role)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [resolveInitialRoute])

  // Save projects to localStorage on any modification (non-demo mode only)
  useEffect(() => {
    if (!isDemoMode) {
      saveStoredProjects(projects)
    }
  }, [projects])

  // Synchronize authenticated user profiles & projects with Supabase PostgreSQL
  useEffect(() => {
    if (!user?.id) {
      setActiveProfile(null)
      if (isDemoMode) {
        setProjects([])
      }
      return
    }

    let isStale = false

    // Clear any stale profile from a previous session before loading the current user's profile
    setActiveProfile(null)

    // Automatically dismiss any open auth modal when user becomes authenticated (e.g. cross-tab confirmation)
    setShowSignInModal(false)
    setSignInModalInitialError(null)

    syncUserProfileWithCloud(user.id, user.email)
      .then(({ homeowner, contractor, activeRole: cloudRole }) => {
        if (isStale) return
        if (cloudRole) {
          setActiveRole(cloudRole)
        }
        const prof = getActiveProfile(user.id)
        setActiveProfile(prof)

        // Fresh User Onboarding Flow:
        // If authenticated user has NO homeowner profile and NO contractor profile in cloud,
        // guide them directly into profile onboarding
        if (!homeowner && !contractor && (!prof || prof.isSampleData)) {
          // CRITICAL ROUTING GUARD:
          // The authentication callback and reset-password routes must retain exclusive ownership of their tabs.
          // Never redirect the confirmation or reset-password tab into profile onboarding or application routes.
          if (
            currentRoute === 'callback' ||
            currentRoute === 'reset-password' ||
            (typeof window !== 'undefined' &&
              (window.location.pathname.toLowerCase() === '/auth/callback' ||
               window.location.pathname.toLowerCase() === '/auth/reset-password'))
          ) {
            return
          }
          setCurrentRoute('onboarding')
          window.history.replaceState({}, '', '/onboarding/profile')
        } else if (
          currentRoute === 'onboarding' ||
          (typeof window !== 'undefined' &&
            window.location.pathname.toLowerCase() === '/onboarding/profile')
        ) {
          const resolvedRole = cloudRole || (contractor && !homeowner ? 'contractor' : 'homeowner')
          setActiveRole(resolvedRole)
          setCurrentRoute('app')
          window.history.replaceState({}, '', `/app/${resolvedRole}/overview`)
        }
      })
      .catch((err) => {
        if (isStale) return
        setPersistenceError(
          err instanceof Error ? err.message : 'Failed to load user profile from storage.'
        )
      })

    loadUserProjectsFromCloud(user.id)
      .then((cloudProjects) => {
        if (isStale) return
        // Strict Data Isolation: Always directly set projects, even if 0.
        // Prevents new accounts from inheriting previously cached user projects.
        setProjects(cloudProjects)
        if (!isDemoMode) {
          saveStoredProjects(cloudProjects)
        }
      })
      .catch((err) => {
        if (isStale) return
        setPersistenceError(
          err instanceof Error ? err.message : 'Failed to load user projects from storage.'
        )
      })

    return () => {
      isStale = true
    }
  }, [user])

  const navigateTo = (route: AppRoute, tab: NavigationTab = 'overview', role: UserRole = activeRole) => {
    setCurrentRoute(route)
    setCurrentTab(tab)
    if (route === 'landing') {
      window.history.pushState({}, '', '/')
    } else if (route === 'onboarding') {
      window.history.pushState({}, '', '/onboarding/profile')
    } else if (route === 'callback') {
      window.history.pushState({}, '', '/auth/callback')
    } else if (route === 'reset-password') {
      window.history.pushState({}, '', '/auth/reset-password')
    } else {
      const tabSlug =
        tab === 'overview'
          ? 'overview'
          : tab === 'projects'
          ? 'projects'
          : tab === 'contractors'
          ? 'contractors'
          : tab === 'opportunities'
          ? 'opportunities'
          : tab === 'quotations'
          ? 'quotations'
          : role === 'contractor'
          ? 'business-profile'
          : 'profile'

      window.history.pushState({}, '', `/app/${role}/${tabSlug}`)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectTab = (tab: NavigationTab) => {
    setCurrentTab(tab)
    if (tab === 'projects') {
      setCurrentScreen('dashboard')
    }
    navigateTo('app', tab, activeRole)
  }

  const handleSelectRole = async (newRole: UserRole) => {
    setStoredActiveRole(newRole, user?.id)
    setActiveRole(newRole)
    setActiveProfile(getActiveProfile(user?.id))
    setShowRoleSelectModal(false)

    // Synchronize persona switch with Supabase (bypassed in demo mode)
    if (!isDemoMode && user?.id && isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from('accounts')
          .update({ active_role: newRole, updated_at: new Date().toISOString() })
          .eq('id', user.id)
      } catch (err) {
        console.warn('[OLTREX] Failed to persist active role to cloud:', err)
      }
    }

    navigateTo('app', 'overview', newRole)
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

  const persistProjectUpdate = async (updated: Project): Promise<Project> => {
    if (!user?.id) {
      const msg = 'Authentication required: please sign in before updating a project.'
      setPersistenceError(msg)
      throw new Error(msg)
    }

    if (updated.ownerId && updated.ownerId !== user.id) {
      const msg = 'Permission denied: only the project owner can update this project.'
      setPersistenceError(msg)
      throw new Error(msg)
    }

    const projectToSave: Project = {
      ...updated,
      ownerId: updated.ownerId || user.id,
    }

    const saved = await saveProjectToCloud(projectToSave, user.id)
    if (!saved) {
      const msg =
        'Failed to save project changes to cloud storage. Your edits and project ID have been preserved.'
      setPersistenceError(msg)
      throw new Error(msg)
    }

    const updatedList = projects.map((p) => (p.id === saved.id ? saved : p))
    setProjects(updatedList)
    if (!isDemoMode) {
      saveStoredProjects(updatedList)
    }
    return saved
  }

  const handleProjectCreated = async (newProject: Project) => {
    setPersistenceError(null)
    if (!user?.id) {
      const msg = 'Authentication required: please sign in before creating a project.'
      setPersistenceError(msg)
      setSignInModalMode('signin')
      setShowSignInModal(true)
      throw new Error(msg)
    }

    const projectWithOwner: Project = {
      ...newProject,
      ownerId: user.id,
    }

    try {
      const saved = await saveProjectToCloud(projectWithOwner, user.id)
      if (!saved) {
        throw new Error(
          'Failed to save project to cloud storage. Your form data and project ID have been preserved so you can retry.'
        )
      }

      const updatedList = projects.some((p) => p.id === saved.id)
        ? projects.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...projects]
      setProjects(updatedList)
      if (!isDemoMode) {
        saveStoredProjects(updatedList)
      }
      setSelectedProjectId(saved.id)
      setCurrentScreen('workspace')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save project. Existing data was preserved.'
      setPersistenceError(msg)
      throw err instanceof Error ? err : new Error(msg)
    }
  }

  const handleDeleteProject = async (projectId: string) => {
    setPersistenceError(null)
    if (isDemoMode && !user?.id) {
      setPersistenceError('Authentication required: please sign in before deleting a project.')
      return
    }
    try {
      if (isDemoMode && user?.id) {
        deleteDemoProject(projectId, user.id)
      } else {
        deleteProjectDocuments(projectId).catch((err) => {
          console.warn(`Could not clean up stored documents for project ${projectId}:`, err)
        })
        if (user?.id && isSupabaseConfigured && supabase) {
          await supabase.from('projects').delete().eq('id', projectId).eq('owner_id', user.id)
        }
      }
      const updatedList = projects.filter((p) => p.id !== projectId)
      setProjects(updatedList)
      if (!isDemoMode) {
        saveStoredProjects(updatedList)
      }
      if (selectedProjectId === projectId) {
        setSelectedProjectId(null)
        setCurrentScreen('dashboard')
      }
    } catch (err) {
      setPersistenceError(
        err instanceof Error ? err.message : 'Failed to delete project from storage.'
      )
    }
  }

  const handleUpdateProject = async (updated: Project) => {
    setPersistenceError(null)
    try {
      await persistProjectUpdate(updated)
    } catch (err) {
      setPersistenceError(
        err instanceof Error ? err.message : 'Failed to update project. Existing data was preserved.'
      )
    }
  }

  const handleToggleProjectPublish = async (project: Project) => {
    setPersistenceError(null)
    if (!user?.id) {
      setPersistenceError('Authentication required: please sign in before publishing a project.')
      return
    }
    try {
      const nextVis = project.visibility === 'published' ? 'draft' : 'published'
      const updated = await setProjectVisibility(project.id, nextVis, user.id)
      if (updated) {
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      }
    } catch (err) {
      setPersistenceError(
        err instanceof Error ? err.message : 'Failed to update project marketplace visibility.'
      )
    }
  }

  const handleEditProjectSetup = () => {
    setCurrentScreen('edit')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleProjectUpdated = async (updated: Project) => {
    setPersistenceError(null)
    try {
      const saved = await persistProjectUpdate(updated)
      setSelectedProjectId(saved.id)
      setCurrentScreen('workspace')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to update project. Existing data was preserved.'
      setPersistenceError(msg)
      throw err instanceof Error ? err : new Error(msg)
    }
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
    setPersistenceError(null)
    if (isDemoMode && !user?.id) {
      setPersistenceError('Authentication required: please sign in before saving your profile.')
      return
    }
    try {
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
      setStoredActiveRole('homeowner', user?.id)
      setActiveRole('homeowner')
      navigateTo('app', 'overview', 'homeowner')
    } catch (err) {
      setPersistenceError(
        err instanceof Error ? err.message : 'Failed to save homeowner profile.'
      )
    }
  }

  const handleSaveContractorProfile = async (
    data: Omit<ContractorProfile, 'id' | 'role' | 'createdAt' | 'updatedAt'>
  ) => {
    setPersistenceError(null)
    if (isDemoMode && !user?.id) {
      setPersistenceError('Authentication required: please sign in before saving your profile.')
      return
    }
    try {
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
      setStoredActiveRole('contractor', user?.id)
      setActiveRole('contractor')
      navigateTo('app', 'overview', 'contractor')
    } catch (err) {
      setPersistenceError(
        err instanceof Error ? err.message : 'Failed to save contractor profile.'
      )
    }
  }

  // Clean Logout Handler with Data Isolation
  const handleSignOut = async () => {
    await signOut()
    setProjects([])
    setActiveProfile(null)
    navigateTo('landing')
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
    setActiveProfile(getActiveProfile(user?.id))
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

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null

  // ─────────────────────────────────────────────────────────────────────────────
  // ROUTE 0: AUTHENTICATION CALLBACK (EMAIL CONFIRMATION & RECOVERY)
  // ─────────────────────────────────────────────────────────────────────────────
  if (currentRoute === 'callback') {
    return (
      <>
        <AuthCallbackScreen
          onNavigateHome={() => navigateTo('landing')}
          onNavigateToOnboarding={() => navigateTo('onboarding')}
          onOpenSignIn={(initialError) => {
            setSignInModalMode('signin')
            if (initialError) {
              setSignInModalInitialError(initialError)
            }
            setShowSignInModal(true)
          }}
        />

        {showSignInModal && (
          <SignInModal
            isOpen={showSignInModal}
            initialMode={signInModalMode}
            initialError={signInModalInitialError}
            onClose={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
            }}
            onSuccess={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
              // Note: When on the callback route, the callback screen retains exclusive
              // presentation ownership of this tab. Do not navigate to onboarding or app.
            }}
          />
        )}
      </>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ROUTE 0B: PASSWORD RECOVERY (RESET PASSWORD SCREEN)
  // ─────────────────────────────────────────────────────────────────────────────
  if (currentRoute === 'reset-password') {
    return (
      <>
        <ResetPasswordScreen
          onNavigateHome={() => navigateTo('landing')}
          onOpenSignIn={() => {
            navigateTo('landing')
            setSignInModalMode('signin')
            setShowSignInModal(true)
          }}
        />

        {showSignInModal && (
          <SignInModal
            isOpen={showSignInModal}
            initialMode={signInModalMode}
            initialError={signInModalInitialError}
            onClose={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
            }}
            onSuccess={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
            }}
          />
        )}
      </>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ROUTE 1: PUBLIC LANDING PAGE
  // ─────────────────────────────────────────────────────────────────────────────
  if (currentRoute === 'landing') {
    return (
      <>
        <LandingPage
          isAuthenticated={Boolean(user)}
          onOpenSignIn={() => {
            setSignInModalMode('signin')
            setShowSignInModal(true)
          }}
          onOpenSignUp={() => {
            setSignInModalMode('signup')
            setShowSignInModal(true)
          }}
          onGoToDashboard={() => {
            if (user) {
              const prof = getActiveProfile(user.id)
              if (!prof || prof.isSampleData) {
                navigateTo('onboarding')
              } else {
                navigateTo('app', 'overview', activeRole)
              }
            } else {
              setSignInModalMode('signin')
              setShowSignInModal(true)
            }
          }}
        />

        {showSignInModal && (
          <SignInModal
            isOpen={showSignInModal}
            initialMode={signInModalMode}
            initialError={signInModalInitialError}
            onClose={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
            }}
            onSuccess={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
              if (user?.id) {
                const prof = getActiveProfile(user.id)
                if (!prof || prof.isSampleData) {
                  navigateTo('onboarding')
                } else {
                  navigateTo('app', 'overview', activeRole)
                }
              }
            }}
          />
        )}
      </>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ROUTE 2: PROFILE ONBOARDING (DEDICATED PROFILE CREATION SCREEN)
  // ─────────────────────────────────────────────────────────────────────────────
  if (currentRoute === 'onboarding') {
    return (
      <>
        <ProfileOnboardingScreen
          defaultName={userDisplayName}
          defaultEmail={user?.email}
          userId={user?.id || ''}
          onSaveHomeownerProfile={handleSaveHomeownerProfile}
          onSaveContractorProfile={handleSaveContractorProfile}
          onSignOut={handleSignOut}
        />

        {showSignInModal && (
          <SignInModal
            isOpen={showSignInModal}
            initialMode={signInModalMode}
            initialError={signInModalInitialError}
            onClose={() => {
              setShowSignInModal(false)
              setSignInModalInitialError(null)
            }}
          />
        )}
      </>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ROUTE 3: ROLE-BASED PORTALS (HOMEOWNER & CONTRACTOR)
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <AppShell
      currentTab={currentTab}
      onSelectTab={handleSelectTab}
      currentScreen={currentScreen}
      projectName={selectedProject?.name}
      onNavigateHome={() => navigateTo('app', 'overview')}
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
      onOpenSignIn={() => {
        setSignInModalMode('signin')
        setShowSignInModal(true)
      }}
      onOpenAccountStatus={() => setShowAccountStatusModal(true)}
      onSignOut={handleSignOut}
      onResetDemo={() => setShowResetConfirm(true)}
    >
      {persistenceError && (
        <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="break-words min-w-0">{persistenceError}</span>
          <button
            type="button"
            onClick={() => setPersistenceError(null)}
            className="font-semibold text-red-700 hover:underline cursor-pointer shrink-0 self-end sm:self-auto min-h-[36px] sm:min-h-0 px-2 sm:px-0"
          >
            Dismiss
          </button>
        </div>
      )}
      {/* ── HOMEOWNER & CONTRACTOR TAB 1: OVERVIEW ── */}
      {currentTab === 'overview' && (
        activeRole === 'contractor' ? (
          <ContractorDashboard
            contractor={
              activeProfile &&
              activeProfile.role === 'contractor' &&
              (!user?.id || activeProfile.accountId === user.id)
                ? (activeProfile as ContractorProfile)
                : null
            }
            authenticatedUserId={user?.id ?? null}
            onEditProfile={() => setShowProfileEditModal(true)}
            onSwitchToHomeowner={() => handleSelectRole('homeowner')}
            onSelectProject={handleSelectProject}
            currentSection="overview"
            onNavigateSection={(sec) => {
              if (sec === 'opportunities') handleSelectTab('opportunities')
              else if (sec === 'quotations') handleSelectTab('quotations')
              else if (sec === 'profile') handleSelectTab('profile')
            }}
          />
        ) : (
          <OverviewScreen
            projects={projects}
            profile={
              activeProfile && activeProfile.role === 'homeowner'
                ? (activeProfile as HomeownerProfile)
                : null
            }
            userEmail={user?.email}
            onSelectProject={handleSelectProject}
            onCreateProject={handleOpenCreate}
            onNavigateToTab={(tab) => handleSelectTab(tab as NavigationTab)}
          />
        )
      )}

      {/* ── HOMEOWNER TAB 2: MY PROJECTS ── */}
      {currentTab === 'projects' && activeRole === 'homeowner' && (
        <>
          {currentScreen === 'dashboard' && (
            <Dashboard
              projects={projects}
              onSelectProject={handleSelectProject}
              onCreateProject={handleOpenCreate}
              onDeleteProject={handleDeleteProject}
              onTogglePublish={handleToggleProjectPublish}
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

      {/* ── HOMEOWNER TAB 3: FIND CONTRACTORS ── */}
      {currentTab === 'contractors' && activeRole === 'homeowner' && (
        <ContractorDirectoryScreen
          onNavigateToProjects={() => {
            setCurrentTab('projects')
            setCurrentScreen('dashboard')
          }}
        />
      )}

      {/* ── HOMEOWNER TAB 4 / CONTRACTOR TAB 3: QUOTATIONS ── */}
      {currentTab === 'quotations' && (
        activeRole === 'contractor' ? (
          <ContractorDashboard
            contractor={
              activeProfile &&
              activeProfile.role === 'contractor' &&
              (!user?.id || activeProfile.accountId === user.id)
                ? (activeProfile as ContractorProfile)
                : null
            }
            authenticatedUserId={user?.id ?? null}
            onEditProfile={() => setShowProfileEditModal(true)}
            onSwitchToHomeowner={() => handleSelectRole('homeowner')}
            onSelectProject={handleSelectProject}
            currentSection="quotations"
            onNavigateSection={(sec) => {
              if (sec === 'opportunities') handleSelectTab('opportunities')
              else if (sec === 'quotations') handleSelectTab('quotations')
            }}
          />
        ) : (
          <div className="space-y-5 sm:space-y-6">
            <div className="pb-4 border-b border-neutral-200">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
                Quotation Comparison &amp; Tenders
              </h1>
              <p className="text-xs text-neutral-500 mt-1">
                Review and compare itemized contractor proposals side by side.
              </p>
            </div>

            {projects.length === 0 ? (
              <div className="p-6 sm:p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200 space-y-3">
                <h3 className="text-sm font-semibold text-neutral-900">No Projects in Portfolio</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
                  Create an architectural brief and publish it as an opportunity to start receiving bids from verified contractors.
                </p>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Create Project Brief
                </button>
              </div>
            ) : (
              <QuotationComparisonView
                project={selectedProject || projects[0]}
                onUpdateProject={handleUpdateProject}
              />
            )}
          </div>
        )
      )}

      {/* ── CONTRACTOR TAB 2: PROJECT OPPORTUNITIES ── */}
      {currentTab === 'opportunities' && activeRole === 'contractor' && (
        <ContractorDashboard
          contractor={
            activeProfile &&
            activeProfile.role === 'contractor' &&
            (!user?.id || activeProfile.accountId === user.id)
              ? (activeProfile as ContractorProfile)
              : null
          }
          authenticatedUserId={user?.id ?? null}
          onEditProfile={() => setShowProfileEditModal(true)}
          onSwitchToHomeowner={() => handleSelectRole('homeowner')}
          onSelectProject={handleSelectProject}
          currentSection="opportunities"
          onNavigateSection={(sec) => {
            if (sec === 'opportunities') handleSelectTab('opportunities')
            else if (sec === 'quotations') handleSelectTab('quotations')
          }}
        />
      )}

      {/* ── TAB 6: PROFILE & SETTINGS ── */}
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
          onSignOut={handleSignOut}
          onOpenSignIn={() => {
            setSignInModalMode('signin')
            setShowSignInModal(true)
          }}
        />
      )}

      {/* Modals */}
      {showSignInModal && (
        <SignInModal
          isOpen={showSignInModal}
          initialMode={signInModalMode}
          initialError={signInModalInitialError}
          onClose={() => {
            setShowSignInModal(false)
            setSignInModalInitialError(null)
          }}
          onSuccess={() => {
            setShowSignInModal(false)
            setSignInModalInitialError(null)
            if (user?.id) {
              const prof = getActiveProfile(user.id)
              if (!prof || prof.isSampleData) {
                navigateTo('onboarding')
              } else {
                navigateTo('app', 'overview', activeRole)
              }
            }
          }}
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
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl space-y-3">
            <h4 className="text-base font-bold text-neutral-900">Reset to Demo State?</h4>
            <p className="text-xs text-neutral-500 leading-relaxed">
              This will restore the sample demo project and the interactive demo profiles (Homeowner and Contractor).
              Any local draft records will be reset to the original sample state.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="w-full sm:w-auto px-4 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-lg transition-colors shadow-xs cursor-pointer"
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
