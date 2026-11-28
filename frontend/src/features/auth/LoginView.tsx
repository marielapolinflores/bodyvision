import React, { useState } from 'react'
import {
  Activity, ShieldCheck, Eye, EyeOff, LogIn, Info,
  UserPlus, ArrowLeft, Lock, Mail
} from 'lucide-react'
import { api } from '../../services/api'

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
  onBackToLanding,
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
        background: 'radial-gradient(ellipse at 50% 0%, rgba(6,182,212,0.13) 0%, #030810 60%, #020609 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        color: '#e2e8f0',
      }}
    >
      {/* Subtle grid background */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'linear-gradient(rgba(34,211,238,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.04) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        zIndex: 0,
      }} />

      {/* Top glow */}
      <div style={{
        position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '240px',
        background: 'radial-gradient(ellipse, rgba(6,182,212,0.18) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* Back to landing */}
      {onBackToLanding && (
        <button
          type="button"
          onClick={onBackToLanding}
          style={{
            position: 'absolute', top: '24px', left: '28px',
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px', color: '#94a3b8', fontSize: '0.78rem',
            padding: '7px 14px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '6px',
            transition: 'all 0.2s', zIndex: 10,
          }}
        >
          <ArrowLeft size={14} /> Volver al sitio
        </button>
      )}

      {/* Main card */}
      <div
        style={{
          position: 'relative', zIndex: 2,
          width: '100%', maxWidth: '420px',
          background: 'rgba(8,16,30,0.92)',
          border: '1px solid rgba(34,211,238,0.18)',
          borderRadius: '20px',
          padding: '36px 32px',
          boxShadow: '0 32px 80px rgba(0,0,0,0.65), 0 0 60px rgba(6,182,212,0.07), inset 0 1px 0 rgba(255,255,255,0.05)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Logo + Brand */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '52px', height: '52px',
            borderRadius: '14px',
            margin: '0 auto 14px',
            background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(59,130,246,0.2))',
            border: '1px solid rgba(34,211,238,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 24px rgba(6,182,212,0.2)',
          }}>
            <Activity size={24} color="#22d3ee" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.62rem', letterSpacing: '0.3em', color: '#38bdf8', fontWeight: 700 }}>BODYVISION</span>
            <span style={{
              background: 'rgba(34,211,238,0.15)', border: '1px solid rgba(34,211,238,0.3)',
              borderRadius: '4px', padding: '1px 6px', fontSize: '0.58rem',
              color: '#22d3ee', letterSpacing: '0.1em', fontWeight: 700,
            }}>AI</span>
          </div>

          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f1f5f9', marginBottom: '4px' }}>
            {authMode === 'login' ? 'Acceso al Portal Clínico' : 'Crear cuenta de paciente'}
          </div>
          <div style={{ fontSize: '0.77rem', color: '#64748b' }}>
            {authMode === 'login'
              ? 'Plataforma de análisis biomecánico y postural'
              : 'Sistema de gestión de expedientes biomecánicos'}
          </div>
        </div>

        {/* Error */}
        {errorMsg && (
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            color: '#fca5a5', borderRadius: '10px',
            padding: '10px 14px', fontSize: '0.8rem', marginBottom: '16px',
            display: 'flex', alignItems: 'center', gap: '8px',
          }}>
            <span style={{ opacity: 0.7 }}>⚠</span> {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {authMode === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '7px', fontWeight: 600, letterSpacing: '0.03em' }}>
                NOMBRE COMPLETO
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Tu nombre completo"
                style={{
                  width: '100%', background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(148,163,184,0.18)', borderRadius: '10px',
                  padding: '11px 14px', color: '#f8fafc', fontSize: '0.88rem',
                  outline: 'none', boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '7px', fontWeight: 600, letterSpacing: '0.03em' }}>
              CORREO ELECTRÓNICO
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} color="#475569" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="usuario@clinica.com"
                style={{
                  width: '100%', background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(148,163,184,0.18)', borderRadius: '10px',
                  padding: '11px 14px 11px 38px', color: '#f8fafc', fontSize: '0.88rem',
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '7px', fontWeight: 600, letterSpacing: '0.03em' }}>
              CONTRASEÑA
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} color="#475569" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••"
                style={{
                  width: '100%', background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(148,163,184,0.18)', borderRadius: '10px',
                  padding: '11px 42px 11px 38px', color: '#f8fafc', fontSize: '0.88rem',
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                style={{
                  position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0,
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {authMode === 'login' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.77rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#94a3b8', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  style={{ accentColor: '#22d3ee' }}
                />
                Mantener sesión
              </label>
              <button type="button" style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: '0.77rem', padding: 0 }}>
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '13px 16px',
              borderRadius: '11px', border: 'none',
              background: loading
                ? 'rgba(6,182,212,0.4)'
                : 'linear-gradient(90deg, #0891b2 0%, #2563eb 100%)',
              color: '#ffffff', fontWeight: 700,
              fontSize: '0.9rem', cursor: loading ? 'wait' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
              boxShadow: loading ? 'none' : '0 8px 28px rgba(6,182,212,0.3)',
              transition: 'all 0.2s', marginTop: '4px',
              letterSpacing: '0.03em',
            }}
          >
            {authMode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {loading ? 'Verificando credenciales...' : authMode === 'login' ? 'Iniciar sesión' : 'Crear mi cuenta'}
          </button>
        </form>

        {/* Switch mode */}
        <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '0.8rem' }}>
          <button
            type="button"
            onClick={() => { setAuthMode(m => (m === 'login' ? 'register' : 'login')); setErrorMsg('') }}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.8rem' }}
          >
            {authMode === 'login'
              ? <><span style={{ color: '#64748b' }}>¿Primera vez? </span><span style={{ color: '#38bdf8', fontWeight: 600 }}>Crear cuenta de paciente</span></>
              : <><span style={{ color: '#64748b' }}>¿Ya tienes cuenta? </span><span style={{ color: '#38bdf8', fontWeight: 600 }}>Iniciar sesión</span></>
            }
          </button>
        </div>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '20px 0 16px' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.07)' }} />
          <span style={{ fontSize: '0.68rem', color: '#475569', letterSpacing: '0.08em' }}>ACCESO RÁPIDO DEMO</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.07)' }} />
        </div>

        {/* Demo accounts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            onClick={() => handleQuickFill('especialista@bodyvision.ai', 'Especialista2026!')}
            style={{
              background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)',
              borderRadius: '10px', padding: '10px 14px',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px',
              transition: 'all 0.15s',
            }}
          >
            <div style={{
              width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
              background: 'rgba(6,182,212,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Activity size={15} color="#22d3ee" />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0' }}>Dra. Especialista Demo</div>
              <div style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace' }}>especialista@bodyvision.ai</div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: '0.65rem', color: '#22d3ee', border: '1px solid rgba(34,211,238,0.3)', borderRadius: '4px', padding: '2px 7px' }}>
              Especialista
            </div>
          </div>

          <div
            onClick={() => handleQuickFill('admin@bodyvision.ai', 'BodyVision2026!')}
            style={{
              background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)',
              borderRadius: '10px', padding: '10px 14px',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px',
              transition: 'all 0.15s',
            }}
          >
            <div style={{
              width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
              background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ShieldCheck size={15} color="#60a5fa" />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0' }}>Lic. Administrador Demo</div>
              <div style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace' }}>admin@bodyvision.ai</div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: '0.65rem', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.3)', borderRadius: '4px', padding: '2px 7px' }}>
              Admin
            </div>
          </div>
        </div>

        {/* Legal */}
        <div style={{
          textAlign: 'center', marginTop: '20px', fontSize: '0.67rem', color: '#334155',
          lineHeight: 1.5,
        }}>
          <Info size={11} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
          Herramienta no clínica. No sustituye la evaluación de un profesional de la salud.
        </div>
      </div>

      {/* Footer brand */}
      <div style={{ position: 'relative', zIndex: 2, marginTop: '24px', textAlign: 'center', fontSize: '0.68rem', color: '#334155' }}>
        © 2026 BODYVISION AI · Plataforma de Análisis Biomecánico Postural
      </div>
    </div>
  )
}
