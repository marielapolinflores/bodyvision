import React, { useState, useEffect } from 'react'
import {
  BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate
} from 'react-router-dom'
import {
  Activity, Archive, Camera, CircleUserRound, Cuboid, FileText,
  LayoutDashboard, LockKeyhole, ScanFace, Settings, ShieldCheck,
  SlidersHorizontal, UserCheck, LogOut, Globe, ChevronLeft, Eye,
  ShieldAlert, Plus
} from 'lucide-react'
import { api, Profile, DashboardStats } from '../services/api'
import { LoginView, AuthUser } from '../features/auth/LoginView'
import { LandingPageView } from '../features/landing/LandingPageView'

import { DashboardView } from '../features/dashboard/DashboardView'
import { ProfilesView } from '../features/profiles/ProfilesView'
import { MeasurementsView } from '../features/measurements/MeasurementsView'
import { AnalyticsView } from '../features/analytics/AnalyticsView'
import { CaptureView } from '../features/capture/CaptureView'
import { PoseAnalysisView } from '../features/pose-analysis/PoseAnalysisView'
import { BodyViewerView } from '../features/body-viewer/BodyViewerView'
import { SimulationsView } from '../features/simulations/SimulationsView'
import { ReportsView } from '../features/reports/ReportsView'
import { AdminView } from '../features/admin/AdminView'

const DEMO_USERS: AuthUser[] = [
  {
    id: 1,
    email: 'especialista@bodyvision.ai',
    fullName: 'Dra. Especialista Demo',
    role: 'Especialista',
    specialty: 'Biomecánica & Cinemática Postural'
  },
  {
    id: 2,
    email: 'admin@bodyvision.ai',
    fullName: 'Lic. Administrador Demo',
    role: 'Administrador',
    specialty: 'Administrador de Centro Clínico'
  }
]

interface ShellLayoutProps {
  children: React.ReactNode
  currentUser: AuthUser | null
  onLogout: () => void
  profiles: Profile[]
  setProfiles: (p: Profile[]) => void
  stats: DashboardStats | null
  setStats: (s: DashboardStats | null) => void
  activeProfileId: number | null
  setActiveProfileId: (id: number | null) => void
  contextMediaId: number | null
  setContextMediaId: (id: number | null) => void
}

const ShellLayout: React.FC<ShellLayoutProps> = ({
  children,
  currentUser,
  onLogout,
  profiles,
  setProfiles,
  stats,
  setStats,
  activeProfileId,
  setActiveProfileId,
  contextMediaId,
  setContextMediaId
}) => {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')

  const handleLogout = () => {
    onLogout()
    navigate('/landing', { replace: true })
  }

  const handleSelectProfile = (id: number) => {
    setActiveProfileId(id)
    try { localStorage.setItem('bv_active_profile_id', String(id)) } catch {}
  }

  const handleNavigate = (section: string, profileId?: number, mediaId?: number) => {
    if (profileId) {
      handleSelectProfile(profileId)
    }
    setContextMediaId(mediaId ?? null)
    const pathMap: Record<string, string> = {
      'Mediciones': '/select/measurements',
      'Captura': '/select/capture',
      'Captura Corporal': '/select/capture',
      'Visor 3D': '/viewer',
      'Analítica': '/select/analytics',
      'Análisis IA': '/analyses',
      'Revisión profesional': '/reviews',
      'Expedientes': '/profiles',
      'Dashboard': '/dashboard',
      'Simulador': '/select/simulations',
      'Reportes': '/reports'
    }
    const path = pathMap[section]
    if (path) navigate(path)
  }

  const refreshData = () => {
    api.profiles()
      .then(p => {
        setProfiles(p)
        const savedId = localStorage.getItem('bv_active_profile_id')
        const matched = p.find(item => item.id === Number(savedId))
        if (matched) {
          setActiveProfileId(matched.id)
        } else if (p.length > 0) {
          const demo = p.find(item => item.display_code === 'BV-2026-DEMO') || p[0]
          setActiveProfileId(demo.id)
          try { localStorage.setItem('bv_active_profile_id', String(demo.id)) } catch {}
        }
      })
      .catch(e => setError(e.message))
    api.stats().then(setStats).catch(() => setStats(null))
  }

  useEffect(() => { refreshData() }, [])

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0]

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={17} /> },
    { label: 'Expedientes', path: '/profiles', icon: <Archive size={17} /> },
    { label: 'Mediciones', path: '/select/measurements', icon: <Activity size={17} /> },
    { label: 'Captura Corporal', path: '/select/capture', icon: <Camera size={17} /> },
    { label: 'Análisis IA', path: '/analyses', icon: <ScanFace size={17} /> },
    { label: 'Revisión profesional', path: '/reviews', icon: <ShieldAlert size={17} /> },
    { label: 'Visor 3D', path: '/viewer', icon: <Cuboid size={17} /> },
    { label: 'Analítica', path: '/select/analytics', icon: <SlidersHorizontal size={17} /> },
    { label: 'Simulador', path: '/select/simulations', icon: <FileText size={17} /> },
    { label: 'Reportes', path: '/reports', icon: <Plus size={17} /> },
  ]

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
          <div className="brand-mark"><Activity size={21} /></div>
          <div>
            <b>BODYVISION</b>
            <span>ANÁLISIS · SIMULACIÓN</span>
          </div>
        </div>

        <div className="workspace">
          <span className="dot" /> SISTEMA CLÍNICO ACTIVO
          <small>SESIÓN: {currentUser?.role.toUpperCase()}</small>
        </div>

        <div className="sidebar-patient-box">
          <span className="patient-box-caption">EXPEDIENTE SELECCIONADO</span>
          <select
            className="patient-box-select"
            value={activeProfileId || ''}
            onChange={(e) => { const id = Number(e.target.value); if (id) handleSelectProfile(id) }}
          >
            {profiles.map(p => (
              <option key={p.id} value={p.id}>
                {p.display_code} — {p.display_name}
              </option>
            ))}
          </select>
        </div>

        <nav>
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => {
                setContextMediaId(null)
                navigate(item.path)
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <ShieldCheck size={16} />
          <span>BODYVISION AI v1.0 · uso no clínico</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="menu-toggle" onClick={() => {}}>
              <Activity size={16} color="#22d3ee" />
            </button>
            <h1>
              {navItems.find(n => isActive(n.path))?.label ||
              (location.pathname.includes('/profiles/') && !location.pathname.endsWith('/profiles') ? 'Expediente' : 'Dashboard')}
            </h1>
          </div>

          <div className="topbar-right">
            {activeProfile && (
              <div className="topbar-patient-pill" onClick={() => navigate('/profiles')}>
                <UserCheck size={15} color="#22d3ee" />
                <div>
                  <b style={{ fontSize: '11px', color: '#e6f1ff' }}>{activeProfile.display_name}</b>
                  <span style={{ fontSize: '10px', color: '#94acd0', display: 'block' }}>{activeProfile.display_code} · Expediente Activo</span>
                </div>
              </div>
            )}

            <div className="top-user">
              <div className="avatar"><CircleUserRound size={20} /></div>
              <div>
                <b>{currentUser?.fullName}</b>
                <span>{currentUser?.specialty || currentUser?.role}</span>
              </div>
            </div>

            <button type="button" className="btn ghost" onClick={() => navigate('/landing')}>
              <Globe size={14} color="#22d3ee" /> <span>Sitio Web</span>
            </button>

            <button type="button" className="btn ghost" onClick={handleLogout} title="Cerrar sesión">
              <LogOut size={14} /> <span>Salir</span>
            </button>
          </div>
        </header>

        <div className="content">
          {error && <div className="alert error">{error}</div>}
          {React.Children.map(children, (child) =>
            React.isValidElement(child)
              ? React.cloneElement(child as React.ReactElement, { onNavigate: handleNavigate })
              : child
          )}
        </div>

        <footer className="footer">
          <span>BODYVISION AI · PLATAFORMA DE TELEMETRÍA Y BIOMECÁNICA CORPORAL V1.0</span>
          <span>Estimaciones visuales y modelos predictivos bajo control de consentimiento.</span>
        </footer>
      </main>
    </div>
  )
}

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const saved = localStorage.getItem('bv_auth_user')
    if (saved) {
      try { setUser(JSON.parse(saved)) } catch { setUser(null) }
    }
    setLoading(false)
  }, [])

  if (loading) return null
  if (!user) { navigate('/login', { replace: true }); return null }

  return <>{children}</>
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('bv_auth_user')
      return saved ? JSON.parse(saved) : null
    } catch { return null }
  })

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [activeProfileId, setActiveProfileId] = useState<number | null>(() => {
    const saved = localStorage.getItem('bv_active_profile_id')
    return saved ? Number(saved) : null
  })
  const [contextMediaId, setContextMediaId] = useState<number | null>(null)

  const refreshAll = () => {
    api.profiles().then(setProfiles).catch(() => {})
    api.stats().then(setStats).catch(() => {})
  }

  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user)
    try { localStorage.setItem('bv_auth_user', JSON.stringify(user)) } catch {}
  }

  const handleLogout = () => {
    setCurrentUser(null)
    setActiveProfileId(null)
    try { localStorage.removeItem('bv_auth_user'); localStorage.removeItem('bv_active_profile_id') } catch {}
  }


  return (
    <BrowserRouter>
      {currentUser ? (
        <ShellLayout
          currentUser={currentUser}
          onLogout={handleLogout}
          profiles={profiles}
          setProfiles={setProfiles}
          stats={stats}
          setStats={setStats}
          activeProfileId={activeProfileId}
          setActiveProfileId={setActiveProfileId}
          contextMediaId={contextMediaId}
          setContextMediaId={setContextMediaId}
        >
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Navigate to="/dashboard" replace />} />
            <Route path="/landing" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={
              <DashboardView
                profiles={profiles}
                stats={stats}
                activeProfileId={activeProfileId}
                onSelectProfile={setActiveProfileId}
                currentUserName={currentUser.fullName}
                onNavigate={(section, pid) => {
                  if (pid) setActiveProfileId(pid)
                  const map: Record<string, string> = {
                    'Expedientes': '/profiles',
                    'Visor 3D': '/viewer',
                    'Mediciones': '/select/measurements',
                    'Análisis IA': '/analyses',
                    'Captura': '/select/capture',
                    'Analítica': '/select/analytics',
                    'Simulador': '/select/simulations',
                    'Reportes': '/reports',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/profiles" element={
              <ProfilesView
                profiles={profiles}
                initialProfileId={activeProfileId}
                onSelectProfile={setActiveProfileId}
                onRefresh={refreshAll}
                onNavigate={(section, pid) => {
                  if (pid) setActiveProfileId(pid)
                  const map: Record<string, string> = {
                    'Visor 3D': '/viewer',
                    'Mediciones': '/select/measurements',
                    'Análisis IA': '/analyses',
                    'Captura': '/select/capture',
                    'Analítica': '/select/analytics',
                    'Simulador': '/select/simulations',
                    'Reportes': '/reports',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/profiles/:id" element={
              <ProfilesView
                profiles={profiles}
                initialProfileId={activeProfileId}
                onSelectProfile={setActiveProfileId}
                onRefresh={refreshAll}
              />
            } />
            <Route path="/select/capture" element={
              <CaptureView
                profiles={profiles}
                initialProfileId={activeProfileId}
                onSelectProfile={setActiveProfileId}
                onNavigate={(section, pid, mid) => {
                  if (pid) setActiveProfileId(pid)
                  setContextMediaId(mid ?? null)
                  const map: Record<string, string> = {
                    'Expedientes': '/profiles',
                    'Análisis IA': '/analyses',
                    'Revisión profesional': '/reviews',
                    'Visor 3D': '/viewer',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/select/measurements" element={
              <MeasurementsView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/select/analytics" element={
              <AnalyticsView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/select/simulations" element={
              <SimulationsView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/capture/:id" element={
              <CaptureView
                profiles={profiles}
                initialProfileId={activeProfileId}
                onSelectProfile={setActiveProfileId}
                onNavigate={(section, pid, mid) => {
                  if (pid) setActiveProfileId(pid)
                  setContextMediaId(mid ?? null)
                  const map: Record<string, string> = {
                    'Expedientes': '/profiles',
                    'Análisis IA': '/analyses',
                    'Revisión profesional': '/reviews',
                    'Visor 3D': '/viewer',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/analyses" element={
              <PoseAnalysisView
                profiles={profiles}
                initialProfileId={activeProfileId}
                initialMediaId={contextMediaId}
                onSelectProfile={setActiveProfileId}
                onNavigate={(section, pid, mid) => {
                  if (pid) setActiveProfileId(pid)
                  setContextMediaId(mid ?? null)
                  const map: Record<string, string> = {
                    'Expedientes': '/profiles',
                    'Visor 3D': '/viewer',
                    'Captura': '/select/capture',
                    'Captura Corporal': '/select/capture',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/analyses/:id" element={
              <PoseAnalysisView
                profiles={profiles}
                initialProfileId={activeProfileId}
                initialMediaId={contextMediaId}
                onSelectProfile={setActiveProfileId}
                onNavigate={(section, pid, mid) => {
                  if (pid) setActiveProfileId(pid)
                  setContextMediaId(mid ?? null)
                  const map: Record<string, string> = {
                    'Expedientes': '/profiles',
                    'Visor 3D': '/viewer',
                    'Captura': '/select/capture',
                    'Captura Corporal': '/select/capture',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/reviews" element={
              <PoseAnalysisView
                profiles={profiles}
                initialProfileId={activeProfileId}
                initialMediaId={contextMediaId}
                onSelectProfile={setActiveProfileId}
                onNavigate={(section, pid, mid) => {
                  if (pid) setActiveProfileId(pid)
                  setContextMediaId(mid ?? null)
                  const map: Record<string, string> = {
                    'Expedientes': '/profiles',
                    'Visor 3D': '/viewer',
                    'Captura': '/select/capture',
                    'Captura Corporal': '/select/capture',
                  }
                  const target = map[section]
                  if (target) window.history.pushState({}, '', target), window.dispatchEvent(new PopStateEvent('popstate'))
                }}
              />
            } />
            <Route path="/viewer" element={
              <BodyViewerView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/viewer/:id" element={
              <BodyViewerView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/analytics/:id" element={
              <AnalyticsView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/simulations/:id" element={
              <SimulationsView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/reports" element={
              <ReportsView profiles={profiles} initialProfileId={activeProfileId} onSelectProfile={setActiveProfileId} />
            } />
            <Route path="/landing" element={
              <LandingPageView onEnterPortal={() => {}} />
            } />
          </Routes>
        </ShellLayout>
      ) : (
        <Routes>
          <Route path="/landing" element={
            <LandingPageView onEnterPortal={() => window.location.href = '/login'} />
          } />
          <Route path="/login" element={
            <LoginView
              onLogin={handleLogin}
              onBackToLanding={() => window.location.href = '/landing'}
              demoUsers={DEMO_USERS}
            />
          } />
          <Route path="/" element={<Navigate to="/landing" replace />} />
          <Route path="*" element={<Navigate to="/landing" replace />} />
        </Routes>
      )}
    </BrowserRouter>
  )
}




