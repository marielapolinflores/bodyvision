import React, { useState, useEffect } from 'react'
import {
  Users, Ruler, Activity, Gauge, ArrowRight, FolderOpen,
  Box, CheckCircle2
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'
import { api, Profile, DashboardStats, DashboardOverview } from '../../services/api'
import { Anatomy3DCanvas } from '../../components/Anatomy3DCanvas'

interface DashboardViewProps {
  profiles: Profile[]
  stats: DashboardStats | null
  activeProfileId?: number | null
  onSelectProfile?: (id: number) => void
  onNavigate?: (section: string, profileId?: number) => void
  currentUserName?: string
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return 'hace unos segundos'
  const min = Math.floor(diffSec / 60)
  if (min < 60) return `hace ${min} min`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `hace ${hr} h`
  return `hace ${Math.floor(hr / 24)} d`
}

function formatAuditAction(action: string): string {
  const map: Record<string, string> = {
    LOGIN: 'Inicio de sesión',
    REGISTER: 'Registro de cuenta',
    CREATE_PROFILE: 'Expediente creado',
    RECORD_MEASUREMENT: 'Medición registrada',
    CORRECT_MEASUREMENT: 'Corrección de medición',
    RUN_ANALYSIS: 'Análisis de pose IA',
    REVIEW_ANALYSIS: 'Revisión de análisis',
    UPLOAD_MEDIA: 'Captura visualizada',
    CREATE_SIMULATION: 'Simulación guardada',
    EXPORT_REPORT: 'Reporte generado',
  }
  return map[action] || action
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profiles,
  stats,
  activeProfileId,
  onNavigate = () => {},
  currentUserName = 'Dra. Especialista',
}) => {
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [hoveredPart, setHoveredPart] = useState<string | null>(null)

  useEffect(() => {
    api.dashboardOverview()
      .then(setOverview)
      .catch(() => setOverview(null))
  }, [profiles.length])

  const kpis = [
    {
      label: 'Expedientes activos',
      value: overview?.kpis.profiles_count ?? stats?.profiles_count ?? profiles.length,
      icon: <Users size={18} color="#22d3ee" />,
      bg: 'rgba(34, 211, 238, 0.14)',
      border: 'rgba(34, 211, 238, 0.3)',
      target: 'Expedientes',
    },
    {
      label: 'Mediciones registradas',
      value: overview?.kpis.measurements_count ?? stats?.measurements_count ?? 0,
      icon: <Ruler size={18} color="#22c55e" />,
      bg: 'rgba(34, 197, 94, 0.14)',
      border: 'rgba(34, 197, 94, 0.3)',
      target: 'Mediciones',
    },
    {
      label: 'Análisis IA',
      value: overview?.kpis.analyses_count ?? stats?.analyses_count ?? 0,
      icon: <Activity size={18} color="#a78bfa" />,
      bg: 'rgba(167, 139, 250, 0.14)',
      border: 'rgba(167, 139, 250, 0.3)',
      target: 'Análisis IA',
    },
    {
      label: 'Calidad media de captura IA',
      value: `${overview?.kpis.avg_quality_pct ?? 0}%`,
      icon: <Gauge size={18} color="#38bdf8" />,
      bg: 'rgba(56, 189, 248, 0.14)',
      border: 'rgba(56, 189, 248, 0.3)',
      target: 'Análisis IA',
    },
  ]

  const evolutionData = overview?.evolution && overview.evolution.length > 0
    ? overview.evolution
    : [{ month: 'Actual', weight: 78, fat: 24, bmi: 25.5 }]

  const leanPct = overview?.composition.lean_pct ?? 72.8
  const fatPct = overview?.composition.fat_pct ?? 27.2
  const musclePct = overview?.composition.muscle_pct ?? 36.4
  const measuredProfiles = overview?.composition.profiles_measured ?? profiles.length

  const donutData = [
    { name: 'Masa magra', value: leanPct, color: '#22d3ee' },
    { name: 'Grasa corporal', value: fatPct, color: '#f59e0b' },
  ]

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 700, color: '#f8fafc' }}>
            Bienvenido, <span style={{ color: '#22d3ee' }}>{currentUserName}</span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#94a3b8' }}>
            Tu plataforma de análisis corporal inteligente · BODYVISION Organización Principal
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn ghost"
            onClick={() => onNavigate('Expedientes')}
            style={{ display: 'flex', alignItems: 'center', gap: '7px' }}
          >
            <FolderOpen size={15} /> Expedientes
          </button>
          <button
            className="btn primary"
            onClick={() => onNavigate('Visor 3D', activeProfile?.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
              border: 'none',
            }}
          >
            <Box size={15} /> Abrir visor 3D
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
        {kpis.map((k, idx) => (
          <div
            key={idx}
            onClick={() => onNavigate(k.target)}
            style={{
              background: 'rgba(13, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.16)',
              borderRadius: '14px',
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                background: k.bg,
                border: `1px solid ${k.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {k.icon}
            </div>
            <div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.1 }}>
                {k.value}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '3px' }}>
                {k.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid: Left 3D Model + Right Charts & Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '0.95fr 1.45fr', gap: '16px', alignItems: 'stretch' }}>
        {/* Left: Modelo anatómico 3D (3d-human-body-anatomy) */}
        <div
          style={{
            background: 'rgba(10, 18, 34, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.18)',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minHeight: '470px',
            position: 'relative',
          }}
        >
          <div style={{ padding: '14px 16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                background: 'linear-gradient(90deg, rgba(6, 182, 212, 0.28), rgba(6, 182, 212, 0.05))',
                borderLeft: '3px solid #22d3ee',
                padding: '5px 12px',
                borderRadius: '6px',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#f8fafc',
              }}
            >
              Modelo anatómico
            </span>
            {hoveredPart && (
              <span
                style={{
                  fontSize: '0.74rem',
                  background: 'rgba(34, 211, 238, 0.15)',
                  border: '1px solid rgba(34, 211, 238, 0.35)',
                  color: '#67e8f9',
                  padding: '3px 9px',
                  borderRadius: '999px',
                }}
              >
                {hoveredPart}
              </span>
            )}
          </div>

          <div style={{ flex: 1, minHeight: '360px', position: 'relative' }}>
            <Anatomy3DCanvas
              visibleLayers={['skeleton', 'skin', 'organs']}
              renderMode="holograma"
              showScanner
              autoRotate
              livePulse
              sex={activeProfile?.sex === 'F' ? 'F' : 'M'}
              onHoverPart={setHoveredPart}
            />
          </div>

          <div
            style={{
              padding: '12px 16px',
              borderTop: '1px solid rgba(56, 189, 248, 0.12)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
              Pasa el cursor sobre el holograma para ver cada región
            </span>
            <button
              className="btn ghost"
              onClick={() => onNavigate('Visor 3D', activeProfile?.id)}
              style={{ fontSize: '0.78rem', padding: '6px 12px' }}
            >
              Explorar capas
            </button>
          </div>
        </div>

        {/* Right column: Charts + Recent Activity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Top 2 Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {/* Evolución corporal */}
            <div
              style={{
                background: 'rgba(13, 23, 42, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.16)',
                borderRadius: '16px',
                padding: '16px',
              }}
            >
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>Evolución corporal</div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>Promedio mensual de expedientes visibles ·</span>
                <span style={{ background: 'rgba(34, 197, 94, 0.16)', color: '#4ade80', padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700 }}>
                  OBSERVADO
                </span>
              </div>

              <div style={{ width: '100%', height: '165px', marginTop: '10px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={evolutionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ background: '#0b1426', border: '1px solid rgba(56,189,248,0.3)', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="fat" name="Grasa %" stroke="#f472b6" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="bmi" name="IMC" stroke="#fbbf24" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="weight" name="Peso (kg)" stroke="#22d3ee" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
                <span style={{ color: '#f472b6' }}>● Grasa %</span>
                <span style={{ color: '#fbbf24' }}>● IMC</span>
                <span style={{ color: '#22d3ee' }}>● Peso (kg)</span>
              </div>
            </div>

            {/* Composición corporal */}
            <div
              style={{
                background: 'rgba(13, 23, 42, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.16)',
                borderRadius: '16px',
                padding: '16px',
              }}
            >
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>Composición corporal</div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{measuredProfiles} expediente(s) ·</span>
                <span style={{ background: 'rgba(34, 197, 94, 0.16)', color: '#4ade80', padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700 }}>
                  OBSERVADO
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '14px' }}>
                <div style={{ width: '130px', height: '130px', position: 'relative', flexShrink: 0 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        innerRadius={42}
                        outerRadius={58}
                        dataKey="value"
                        stroke="none"
                      >
                        {donutData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '0.98rem',
                      color: '#f8fafc',
                    }}
                  >
                    {leanPct}%
                  </div>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.78rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#cbd5e1' }}>
                      <span style={{ color: '#22d3ee', marginRight: '6px' }}>●</span>Masa magra
                    </span>
                    <b style={{ color: '#f8fafc' }}>{leanPct}%</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#cbd5e1' }}>
                      <span style={{ color: '#f59e0b', marginRight: '6px' }}>●</span>Grasa corporal
                    </span>
                    <b style={{ color: '#f8fafc' }}>{fatPct}%</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Masa muscular</span>
                    <b style={{ color: '#f8fafc' }}>{musclePct}%</b>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.35, marginTop: '4px' }}>
                    Último registro observado (dispositivo/manual) por expediente
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actividad reciente (from DB audit_events) */}
          <div
            style={{
              background: 'rgba(13, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.16)',
              borderRadius: '16px',
              padding: '16px',
              flex: 1,
            }}
          >
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', marginBottom: '10px' }}>
              Actividad reciente
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '215px', overflowY: 'auto' }}>
              {(overview?.recent_activity || []).slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 0',
                    borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckCircle2 size={15} color="#22c55e" />
                    <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{formatAuditAction(ev.action)}</span>
                    <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{ev.actor_id}</span>
                  </div>
                  <span style={{ color: '#64748b', fontSize: '0.74rem' }}>
                    {formatRelativeTime(ev.timestamp)}
                  </span>
                </div>
              ))}
              {(!overview?.recent_activity || overview.recent_activity.length === 0) && (
                <div style={{ color: '#64748b', fontSize: '0.8rem', padding: '12px 0' }}>
                  Sin actividad registrada todavía.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
