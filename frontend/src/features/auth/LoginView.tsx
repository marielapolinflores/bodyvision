import React, { useState } from 'react'
import {
  Activity, Box, ScanLine, Sparkles, ShieldCheck,
  Eye, EyeOff, LogIn, Info, UserPlus
} from 'lucide-react'
import { api } from '../../services/api'
import { Anatomy3DCanvas } from '../../components/Anatomy3DCanvas'

export interface AuthUser {
  id: number
  email: string
  fullName: string
  role: string
  specialty?: string
}

interface LoginViewProps {
  onLogin: (user: AuthUser) => void
  onBackToLanding?: () => void
  demoUsers: AuthUser[]
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  demoUsers,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const getDemoPassword = (em: string): string => {
    if (em === 'admin@bodyvision.ai') return 'BodyVision2026!'
    return 'Especialista2026!'
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)

    try {
      if (authMode === 'login') {
        try {
          const user = await api.login(email, password)
          onLogin(user)
          return
        } catch (err) {
          // Fallback local demo check if backend unreachable
          const match = demoUsers.find(u => u.email.toLowerCase() === email.trim().toLowerCase())
          if (match && password === getDemoPassword(match.email)) {
            onLogin(match)
            return
          }
          setErrorMsg((err as Error).message || 'Credenciales inválidas.')
        }
      } else {
        if (!email.trim() || !password.trim() || !fullName.trim()) {
          setErrorMsg('Complete todos los campos requeridos.')
          setLoading(false)
          return
        }
        const user = await api.register({
          email: email.trim(),
          full_name: fullName.trim(),
          password,
          role: 'Paciente',
        })
        onLogin(user)
      }
    } catch (err) {
      setErrorMsg((err as Error).message || 'Error al iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickFill = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail)
    setPassword(demoPass)
    setErrorMsg('')
    setLoading(true)
    try {
      const user = await api.login(demoEmail, demoPass)
      onLogin(user)
    } catch {
      const fallback = demoUsers.find(u => u.email.toLowerCase() === demoEmail.toLowerCase()) || {
        id: 1,
        email: demoEmail,
        fullName: demoEmail.includes('admin') ? 'Lic. Administrador' : 'Dra. Especialista',
        role: demoEmail.includes('admin') ? 'Administrador' : 'Especialista',
      }
      onLogin(fallback)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        background: 'radial-gradient(circle at 28% 48%, rgba(6, 182, 212, 0.14) 0%, #050b18 55%, #030712 100%)',
        display: 'grid',
        gridTemplateColumns: '1.15fr 0.85fr',
        position: 'relative',
        overflow: 'hidden',
        color: '#e2e8f0',
      }}
    >
      {/* LEFT HERO: 3D HOLOGRAPHIC BODY + FEATURES */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '28px 36px',
          minHeight: '100vh',
        }}
      >
        {/* Top brand */}
        <div style={{ position: 'relative', zIndex: 2, maxWidth: '420px' }}>
          <h1
            style={{
              margin: 0,
              fontSize: '2.15rem',
              fontWeight: 800,
              letterSpacing: '0.02em',
              color: '#f8fafc',
              lineHeight: 1.1,
            }}
          >
            BODYVISION <span style={{ color: '#22d3ee' }}>AI</span>
          </h1>
          <div
            style={{
              marginTop: '6px',
              fontSize: '0.72rem',
              letterSpacing: '0.26em',
              color: '#94a3b8',
              fontWeight: 600,
            }}
          >
            ANÁLISIS · SIMULACIÓN · TRANSFORMACIÓN
          </div>
          <p
            style={{
              marginTop: '14px',
              fontSize: '0.88rem',
              lineHeight: 1.5,
              color: '#94a3b8',
            }}
          >
            Plataforma de análisis corporal con visor anatómico 3D por capas,
            captura con visión por computadora y simulación de escenarios.
          </p>
        </div>

        {/* Center 3D Hologram Body from 3d-human-body-anatomy */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            pointerEvents: 'auto',
          }}
        >
          <Anatomy3DCanvas
            visibleLayers={['skin', 'skeleton']}
            renderMode="holograma"
            wireframeMode="superpuesta"
            showScanner
            autoRotate
            livePulse
            cameraPreset="frontal"
          />
        </div>

        {/* Bottom-left feature bullets */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            fontSize: '0.82rem',
            color: '#cbd5e1',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Box size={15} color="#22d3ee" />
            <span>Atlas 3D: piel, músculos, órganos, vasos, nervios y huesos</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ScanLine size={15} color="#38bdf8" />
            <span>Landmarks de pose con MediaPipe en tiempo real</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={15} color="#22d3ee" />
            <span>Simulaciones rotuladas; aisladas de los datos reales</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={15} color="#38bdf8" />
            <span>Roles, consentimiento y auditoría</span>
          </div>
        </div>
      </div>

      {/* RIGHT: LOGIN CARD */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px',
          position: 'relative',
          zIndex: 3,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '400px',
            background: 'rgba(10, 18, 34, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.22)',
            borderRadius: '18px',
            padding: '28px 26px',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 40px rgba(34, 211, 238, 0.08)',
            backdropFilter: 'blur(14px)',
          }}
        >
          {/* Card Header */}
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                margin: '0 auto 10px',
                background: 'rgba(34, 211, 238, 0.12)',
                border: '1px solid rgba(34, 211, 238, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Activity size={22} color="#22d3ee" />
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '0.03em' }}>
              BODYVISION <span style={{ color: '#22d3ee' }}>AI</span>
            </div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1', marginTop: '4px', fontWeight: 500 }}>
              {authMode === 'login' ? 'Accede a tu cuenta' : 'Crear cuenta de paciente'}
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.14)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#fca5a5',
                borderRadius: '8px',
                padding: '9px 12px',
                fontSize: '0.8rem',
                marginBottom: '14px',
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {authMode === 'register' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Tu nombre"
                  style={{
                    width: '100%',
                    background: '#060c18',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    color: '#f8fafc',
                    fontSize: '0.88rem',
                  }}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="usuario@ejemplo.com"
                style={{
                  width: '100%',
                  background: '#060c18',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  color: '#f8fafc',
                  fontSize: '0.88rem',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
                Contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    background: '#060c18',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: '8px',
                    padding: '10px 38px 10px 12px',
                    color: '#f8fafc',
                    fontSize: '0.88rem',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {authMode === 'login' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                  />
                  Recordarme
                </label>
                <span style={{ color: '#cbd5e1', cursor: 'pointer' }}>
                  ¿Olvidaste tu contraseña?
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '11px 16px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: loading ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 8px 24px rgba(6, 182, 212, 0.28)',
              }}
            >
              {authMode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
              {loading ? 'Ingresando...' : authMode === 'login' ? 'Iniciar sesión' : 'Crear mi cuenta'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '0.8rem' }}>
            <button
              type="button"
              onClick={() => {
                setAuthMode(m => (m === 'login' ? 'register' : 'login'))
                setErrorMsg('')
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#e2e8f0',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {authMode === 'login' ? 'Soy paciente · Crear mi cuenta' : '¿Ya tienes cuenta? Iniciar sesión'}
            </button>
          </div>

          {/* Demo accounts box */}
          <div
            style={{
              marginTop: '18px',
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(56, 189, 248, 0.16)',
              borderRadius: '12px',
              padding: '12px',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', marginBottom: '10px' }}>
              <Info size={14} color="#38bdf8" />
              <span>Cuentas de demostración (expedientes ficticios):</span>
            </div>

            <div
              onClick={() => handleQuickFill('especialista@bodyvision.ai', 'Especialista2026!')}
              style={{
                background: 'rgba(6, 12, 24, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.15)',
                borderRadius: '8px',
                padding: '8px 10px',
                marginBottom: '8px',
                cursor: 'pointer',
              }}
            >
              <div style={{ color: '#22d3ee', fontWeight: 600, marginBottom: '2px' }}>Especialista</div>
              <div style={{ color: '#cbd5e1', fontFamily: 'monospace', fontSize: '0.72rem' }}>
                especialista@bodyvision.ai / Especialista2026!
              </div>
            </div>

            <div
              onClick={() => handleQuickFill('admin@bodyvision.ai', 'BodyVision2026!')}
              style={{
                background: 'rgba(6, 12, 24, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.15)',
                borderRadius: '8px',
                padding: '8px 10px',
                cursor: 'pointer',
              }}
            >
              <div style={{ color: '#38bdf8', fontWeight: 600, marginBottom: '2px' }}>Administrador</div>
              <div style={{ color: '#cbd5e1', fontFamily: 'monospace', fontSize: '0.72rem' }}>
                admin@bodyvision.ai / BodyVision2026!
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '0.7rem', color: '#64748b' }}>
            Herramienta no clínica. No sustituye la evaluación de un profesional de la salud.
          </div>
        </div>
      </div>
    </div>
  )
}
