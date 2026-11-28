import React, { useState, useEffect } from 'react'
import {
  Plus, Search, ArrowLeft, Camera, BarChart2, Sparkles, Box,
  Activity, FileText, X, Info
} from 'lucide-react'
import {
  api, Profile, ProfileSummary, Measurement, Consent, MediaAsset, PoseAnalysis
} from '../../services/api'

interface ProfilesViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  onSelectProfile?: (id: number) => void
  onRefresh?: () => void
  onNavigate?: (section: string, profileId?: number) => void
}

function getBmiTag(bmi: number | null): { label: string; color: string; bg: string } {
  if (!bmi) return { label: '—', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' }
  if (bmi < 18.5) return { label: 'bajo peso', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' }
  if (bmi < 25) return { label: 'normal', color: '#4ade80', bg: 'rgba(34,197,94,0.16)' }
  if (bmi < 30) return { label: 'sobrepeso', color: '#fbbf24', bg: 'rgba(245,158,11,0.16)' }
  return { label: 'obesidad', color: '#f87171', bg: 'rgba(239,68,68,0.16)' }
}

function formatDateEs(iso?: string | null): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return iso
  }
}

function calcAge(birthDate?: string | null): number | null {
  if (!birthDate) return null
  const d = new Date(birthDate)
  if (isNaN(d.getTime())) return null
  const diff = Date.now() - d.getTime()
  return Math.max(0, Math.floor(diff / (365.25 * 24 * 3600 * 1000)))
}

export const ProfilesView: React.FC<ProfilesViewProps> = ({
  profiles,
  onSelectProfile,
  onRefresh,
  onNavigate = () => {},
}) => {
  const [summaries, setSummaries] = useState<ProfileSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [detailId, setDetailId] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<'resumen' | 'mediciones' | 'consentimiento' | 'capturas' | 'accesos'>('resumen')

  const [detailMeasurements, setDetailMeasurements] = useState<Measurement[]>([])
  const [detailConsents, setDetailConsents] = useState<Consent[]>([])
  const [detailMedia, setDetailMedia] = useState<MediaAsset[]>([])
  const [detailAnalyses, setDetailAnalyses] = useState<PoseAnalysis[]>([])

  // Modal Nuevo expediente
  const [showNewModal, setShowNewModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newSex, setNewSex] = useState<'M' | 'F'>('M')
  const [newBirthDate, setNewBirthDate] = useState('')
  const [newCode, setNewCode] = useState('')
  const [newNotes, setNewNotes] = useState('')
  const [creating, setCreating] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [notice, setNotice] = useState('')

  const loadSummaries = () => {
    setLoading(true)
    api.profilesSummary()
      .then(setSummaries)
      .catch(() => {
        setSummaries(
          profiles.map(p => ({
            ...p,
            latest_weight: null,
            latest_height: null,
            latest_waist: null,
            latest_hip: null,
            latest_fat: null,
            latest_muscle: null,
            bmi: null,
            consent_status: 'vigente',
            measurements_count: 0,
            analyses_count: 0,
            media_count: 0,
            simulations_count: 0,
          }))
        )
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadSummaries()
  }, [profiles.length])

  useEffect(() => {
    if (detailId) {
      api.measurements(detailId).then(setDetailMeasurements).catch(() => setDetailMeasurements([]))
      api.consents(detailId).then(setDetailConsents).catch(() => setDetailConsents([]))
      api.media(detailId).then(setDetailMedia).catch(() => setDetailMedia([]))
      api.analyses(detailId).then(setDetailAnalyses).catch(() => setDetailAnalyses([]))
    }
  }, [detailId])

  const filtered = summaries.filter(p => {
    const q = search.trim().toLowerCase()
    const matchText = !q || p.display_name.toLowerCase().includes(q) || p.display_code.toLowerCase().includes(q)
    const matchStatus = statusFilter === 'all' || p.status.toLowerCase() === statusFilter
    return matchText && matchStatus
  })

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    setErrorMsg('')
    try {
      const created = await api.createProfile({
        display_name: newName.trim(),
        display_code: newCode.trim() || undefined,
        sex: newSex,
        birth_date: newBirthDate || undefined,
        notes: newNotes.trim() || undefined,
      })
      setShowNewModal(false)
      setNewName('')
      setNewCode('')
      setNewBirthDate('')
      setNewNotes('')
      setNotice(`Expediente ${created.display_code} creado correctamente.`)
      onRefresh?.()
      loadSummaries()
      if (onSelectProfile) onSelectProfile(created.id)
    } catch (err) {
      setErrorMsg((err as Error).message || 'Error al crear expediente.')
    } finally {
      setCreating(false)
    }
  }

  const activeDetail = summaries.find(p => p.id === detailId) || null

  // --- DETAIL VIEW (Screenshot #6) ---
  if (activeDetail) {
    const age = calcAge(activeDetail.birth_date)
    const bmiTag = getBmiTag(activeDetail.bmi)
    const latestWeightObj = detailMeasurements.find(m => m.metric.toLowerCase().includes('peso'))
    const latestHeightObj = detailMeasurements.find(m => m.metric.toLowerCase().includes('estatura'))

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <button
          onClick={() => setDetailId(null)}
          style={{
            alignSelf: 'flex-start',
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            fontSize: '0.82rem',
            padding: 0,
          }}
        >
          <ArrowLeft size={14} /> Volver a expedientes
        </button>

        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ background: 'rgba(15,23,42,0.9)', border: '1px solid rgba(148,163,184,0.22)', padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontFamily: 'monospace', color: '#cbd5e1' }}>
                {activeDetail.display_code}
              </span>
              <span style={{ background: 'rgba(34,197,94,0.16)', color: '#4ade80', padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 600 }}>
                {activeDetail.status === 'active' ? 'Activo' : activeDetail.status}
              </span>
              <span style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', color: '#94a3b8', padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem' }}>
                acceso: propietario
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 700, color: '#f8fafc' }}>
              {activeDetail.display_name}
            </h2>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
              {activeDetail.sex === 'F' ? 'Femenino' : 'Masculino'} · {age !== null ? `${age} años` : 'Edad no especificada'} · creado {formatDateEs(activeDetail.created_at)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button className="btn ghost" onClick={() => onNavigate('Captura', activeDetail.id)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Camera size={14} /> Captura
            </button>
            <button className="btn ghost" onClick={() => onNavigate('Analítica', activeDetail.id)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <BarChart2 size={14} /> Analítica
            </button>
            <button className="btn ghost" onClick={() => onNavigate('Simulador', activeDetail.id)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={14} /> Simular
            </button>
            <button
              className="btn primary"
              onClick={() => onNavigate('Visor 3D', activeDetail.id)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(90deg, #06b6d4, #3b82f6)', border: 'none' }}
            >
              <Box size={14} /> Visor 3D
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid rgba(148,163,184,0.14)', paddingBottom: '2px', fontSize: '0.84rem' }}>
          {[
            { id: 'resumen', label: 'Resumen' },
            { id: 'mediciones', label: `Mediciones (${detailMeasurements.length})` },
            { id: 'consentimiento', label: 'Consentimiento' },
            { id: 'capturas', label: `Capturas y análisis (${detailMedia.length + detailAnalyses.length})` },
            { id: 'accesos', label: 'Accesos' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === t.id ? '2px solid #22d3ee' : '2px solid transparent',
                color: activeTab === t.id ? '#f8fafc' : '#94a3b8',
                fontWeight: activeTab === t.id ? 600 : 500,
                padding: '8px 2px',
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'resumen' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
            {/* Card 1: Indicadores actuales */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#f8fafc' }}>Indicadores actuales</div>
              <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '3px', marginBottom: '14px' }}>
                Datos registrados; pueden ser declarados o verificados
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '7px' }}>
                  <span style={{ color: '#94a3b8' }}>Peso</span>
                  <span style={{ color: '#f8fafc' }}>
                    <b>{activeDetail.latest_weight ? `${activeDetail.latest_weight} kg` : '—'}</b>
                    {latestWeightObj && <span style={{ color: '#64748b', fontSize: '0.72rem' }}> · {formatDateEs(latestWeightObj.measured_at)}</span>}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '7px' }}>
                  <span style={{ color: '#94a3b8' }}>Estatura</span>
                  <span style={{ color: '#f8fafc' }}>
                    <b>{activeDetail.latest_height ? `${activeDetail.latest_height} cm` : '—'}</b>
                    {latestHeightObj && <span style={{ color: '#64748b', fontSize: '0.72rem' }}> · {formatDateEs(latestHeightObj.measured_at)}</span>}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '7px' }}>
                  <span style={{ color: '#94a3b8' }}>Cintura</span>
                  <b>{activeDetail.latest_waist ? `${activeDetail.latest_waist} cm` : '—'}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '7px' }}>
                  <span style={{ color: '#94a3b8' }}>Cadera</span>
                  <b>{activeDetail.latest_hip ? `${activeDetail.latest_hip} cm` : '—'}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '7px' }}>
                  <span style={{ color: '#94a3b8' }}>Grasa corporal</span>
                  <b>{activeDetail.latest_fat ? `${activeDetail.latest_fat} %` : '—'}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '7px' }}>
                  <span style={{ color: '#94a3b8' }}>Masa muscular</span>
                  <b>{activeDetail.latest_muscle ? `${activeDetail.latest_muscle} kg` : '—'}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '2px' }}>
                  <span style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    IMC <span style={{ background: 'rgba(56,189,248,0.14)', color: '#38bdf8', fontSize: '0.66rem', padding: '1px 6px', borderRadius: '999px' }}>DERIVADO</span>
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <b>{activeDetail.bmi ?? '—'}</b>
                    {activeDetail.bmi && (
                      <span style={{ background: bmiTag.bg, color: bmiTag.color, fontSize: '0.7rem', padding: '1px 7px', borderRadius: '999px', fontWeight: 600 }}>
                        {bmiTag.label}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Estado del expediente */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#f8fafc', marginBottom: '16px' }}>Estado del expediente</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '9px' }}>
                  <span style={{ color: '#94a3b8' }}>Consentimiento de imágenes</span>
                  <span style={{ background: 'rgba(34,197,94,0.16)', color: '#4ade80', padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 600 }}>
                    {activeDetail.consent_status}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '9px' }}>
                  <span style={{ color: '#94a3b8' }}>Mediciones activas</span>
                  <b>{activeDetail.measurements_count}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '9px' }}>
                  <span style={{ color: '#94a3b8' }}>Análisis de pose</span>
                  <b>{activeDetail.analyses_count}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Última actualización</span>
                  <b>{formatDateEs(activeDetail.created_at)}</b>
                </div>
              </div>
            </div>

            {/* Card 3: Acciones rápidas */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#f8fafc', marginBottom: '14px' }}>Acciones rápidas</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button className="btn ghost" onClick={() => onNavigate('Mediciones', activeDetail.id)} style={{ justifyContent: 'center', padding: '10px' }}>
                  <Activity size={15} /> Registrar medición
                </button>
                <button className="btn ghost" onClick={() => onNavigate('Captura', activeDetail.id)} style={{ justifyContent: 'center', padding: '10px' }}>
                  <Camera size={15} /> Captura corporal con IA
                </button>
                <button className="btn ghost" onClick={() => onNavigate('Visor 3D', activeDetail.id)} style={{ justifyContent: 'center', padding: '10px' }}>
                  <Box size={15} /> Ver reconstrucción 3D
                </button>
                <button className="btn ghost" onClick={() => onNavigate('Reportes', activeDetail.id)} style={{ justifyContent: 'center', padding: '10px' }}>
                  <FileText size={15} /> Generar reporte
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mediciones' && (
          <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0 }}>Historial de mediciones</h3>
              <button className="btn primary" onClick={() => onNavigate('Mediciones', activeDetail.id)}>
                <Plus size={14} /> Nueva medición
              </button>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ color: '#94a3b8', textAlign: 'left', borderBottom: '1px solid rgba(148,163,184,0.14)' }}>
                  <th style={{ padding: '10px 8px' }}>MÉTRICA</th>
                  <th style={{ padding: '10px 8px' }}>VALOR</th>
                  <th style={{ padding: '10px 8px' }}>MÉTODO</th>
                  <th style={{ padding: '10px 8px' }}>FECHA</th>
                </tr>
              </thead>
              <tbody>
                {detailMeasurements.map(m => (
                  <tr key={m.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                    <td style={{ padding: '10px 8px', fontWeight: 600 }}>{m.metric}</td>
                    <td style={{ padding: '10px 8px', color: '#22d3ee', fontWeight: 700 }}>{m.value} {m.unit}</td>
                    <td style={{ padding: '10px 8px', color: '#94a3b8' }}>{m.method}</td>
                    <td style={{ padding: '10px 8px', color: '#94a3b8' }}>{formatDateEs(m.measured_at)}</td>
                  </tr>
                ))}
                {detailMeasurements.length === 0 && (
                  <tr><td colSpan={4} style={{ padding: '18px', textAlign: 'center', color: '#64748b' }}>Sin mediciones registradas.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'consentimiento' && (
          <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px' }}>
            <h3 style={{ margin: '0 0 12px' }}>Registro de consentimientos</h3>
            {detailConsents.map(c => (
              <div key={c.id} style={{ padding: '12px', borderRadius: '10px', background: 'rgba(6,12,24,0.6)', border: '1px solid rgba(56,189,248,0.14)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{c.purpose}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>Versión {c.version} · Aceptado: {formatDateEs(c.accepted_at)}</div>
                </div>
                <span style={{ background: c.status === 'accepted' ? 'rgba(34,197,94,0.16)' : 'rgba(239,68,68,0.16)', color: c.status === 'accepted' ? '#4ade80' : '#f87171', padding: '3px 10px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700 }}>
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'capturas' && (
          <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0 }}>Capturas y análisis de pose IA</h3>
              <button className="btn primary" onClick={() => onNavigate('Análisis IA', activeDetail.id)}>Ver en Análisis IA</button>
            </div>
            {detailAnalyses.map(a => (
              <div key={a.id} style={{ padding: '10px 12px', borderBottom: '1px solid rgba(148,163,184,0.08)', display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem' }}>
                <span>Análisis #{a.id} · {a.model_version}</span>
                <span style={{ color: '#22d3ee' }}>{Math.round(a.confidence_score * 100)}% confianza · {a.status}</span>
              </div>
            ))}
            {detailAnalyses.length === 0 && <div style={{ color: '#64748b', fontSize: '0.82rem' }}>Sin análisis registrados para este expediente.</div>}
          </div>
        )}

        {activeTab === 'accesos' && (
          <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '18px', fontSize: '0.84rem', color: '#cbd5e1' }}>
            <h3 style={{ margin: '0 0 10px' }}>Control de accesos al expediente</h3>
            <p style={{ margin: 0, color: '#94a3b8' }}>Propietario del registro: Especialista / Administrador clínico autorizado (acceso completo con auditoría).</p>
          </div>
        )}
      </div>
    )
  }

  // --- MAIN LIST VIEW (Screenshot #8) ---
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div className="alert success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{notice}</span>
          <X size={15} style={{ cursor: 'pointer' }} onClick={() => setNotice('')} />
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 700, color: '#f8fafc' }}>Expedientes</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#94a3b8' }}>
            Listado de expedientes autorizados para tu cuenta.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          style={{
            background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
            border: 'none',
            borderRadius: '10px',
            padding: '10px 18px',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(6, 182, 212, 0.28)',
          }}
        >
          <Plus size={16} /> Nuevo expediente
        </button>
      </div>

      {/* Table Card */}
      <div
        style={{
          background: 'rgba(13, 23, 42, 0.85)',
          border: '1px solid rgba(56, 189, 248, 0.16)',
          borderRadius: '16px',
          padding: '18px',
        }}
      >
        {/* Search & Filter */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <Search size={15} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por nombre o código..."
              style={{
                width: '100%',
                background: '#060c18',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                borderRadius: '10px',
                padding: '9px 12px 9px 36px',
                color: '#f8fafc',
                fontSize: '0.84rem',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              background: '#060c18',
              border: '1px solid rgba(148, 163, 184, 0.18)',
              borderRadius: '10px',
              padding: '9px 14px',
              color: '#f8fafc',
              fontSize: '0.84rem',
              minWidth: '170px',
            }}
          >
            <option value="all">Todos los estados</option>
            <option value="active">Activo</option>
            <option value="archived">Archivado</option>
          </select>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
            <thead>
              <tr style={{ color: '#94a3b8', fontSize: '0.72rem', letterSpacing: '0.05em', textAlign: 'left', borderBottom: '1px solid rgba(148, 163, 184, 0.14)' }}>
                <th style={{ padding: '10px 8px' }}>CÓDIGO</th>
                <th style={{ padding: '10px 8px' }}>NOMBRE</th>
                <th style={{ padding: '10px 8px' }}>SEXO</th>
                <th style={{ padding: '10px 8px' }}>PESO</th>
                <th style={{ padding: '10px 8px' }}>ESTATURA</th>
                <th style={{ padding: '10px 8px' }}>IMC</th>
                <th style={{ padding: '10px 8px' }}>CONSENT.</th>
                <th style={{ padding: '10px 8px' }}>REGISTROS</th>
                <th style={{ padding: '10px 8px' }}>ESTADO</th>
                <th style={{ padding: '10px 8px' }}>CREADO</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(row => (
                <tr
                  key={row.id}
                  onClick={() => {
                    onSelectProfile?.(row.id)
                    setDetailId(row.id)
                  }}
                  style={{
                    borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(34, 211, 238, 0.05)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px 8px', fontFamily: 'monospace', color: '#cbd5e1' }}>
                    {row.display_code}
                    {row.display_code.startsWith('DEMO') && (
                      <span style={{ marginLeft: '6px', background: 'rgba(139,92,246,0.2)', color: '#c4b5fd', fontSize: '0.66rem', padding: '1px 6px', borderRadius: '999px' }}>
                        demo
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '12px 8px', fontWeight: 700, color: '#f8fafc' }}>{row.display_name}</td>
                  <td style={{ padding: '12px 8px', color: '#cbd5e1' }}>
                    {row.sex === 'F' ? '♀ F' : '♂ M'}
                  </td>
                  <td style={{ padding: '12px 8px', color: '#e2e8f0' }}>
                    {row.latest_weight ? `${row.latest_weight} kg` : '—'}
                  </td>
                  <td style={{ padding: '12px 8px', color: '#e2e8f0' }}>
                    {row.latest_height ? `${row.latest_height} cm` : '—'}
                  </td>
                  <td style={{ padding: '12px 8px', color: '#e2e8f0' }}>
                    {row.bmi ?? '—'}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <span
                      style={{
                        background: row.consent_status === 'vigente' ? 'rgba(34,197,94,0.16)' : 'rgba(245,158,11,0.16)',
                        color: row.consent_status === 'vigente' ? '#4ade80' : '#fbbf24',
                        padding: '2px 9px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                      }}
                    >
                      {row.consent_status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', color: '#cbd5e1' }}>
                    {row.measurements_count} / {row.analyses_count}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <span style={{ background: 'rgba(34,197,94,0.16)', color: '#4ade80', padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 600 }}>
                      {row.status === 'active' ? 'Activo' : row.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', color: '#94a3b8' }}>
                    {formatDateEs(row.created_at)}
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={10} style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                    No se encontraron expedientes en la base de datos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', fontSize: '0.76rem', color: '#64748b' }}>
          <span>{filtered.length} expediente(s) · mediciones / análisis</span>
          <span>1 / 1</span>
        </div>
      </div>

      {/* MODAL: NUEVO EXPEDIENTE (Screenshot #7) */}
      {showNewModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '470px',
              background: '#0b1426',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '16px',
              padding: '22px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#f8fafc' }}>Nuevo expediente</h3>
              <button
                onClick={() => setShowNewModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                background: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.18)',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '0.77rem',
                color: '#cbd5e1',
                display: 'flex',
                gap: '9px',
                alignItems: 'flex-start',
                marginBottom: '16px',
              }}
            >
              <Info size={16} color="#38bdf8" style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>
                Minimiza los datos personales: usa un nombre visible o alias. El código único identifica el expediente en reportes.
              </span>
            </div>

            {errorMsg && (
              <div style={{ background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', padding: '8px 12px', borderRadius: '8px', fontSize: '0.78rem', marginBottom: '12px' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: 600 }}>
                  Nombre visible *
                </label>
                <input
                  required
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="Ej. Paciente A. M."
                  style={{
                    width: '100%',
                    background: '#060c18',
                    border: '1px solid rgba(34, 211, 238, 0.5)',
                    borderRadius: '8px',
                    padding: '9px 12px',
                    color: '#f8fafc',
                    fontSize: '0.86rem',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: 600 }}>
                    Sexo (modelo 3D) *
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setNewSex('M')}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: newSex === 'M' ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.22)',
                        background: newSex === 'M' ? 'rgba(34, 211, 238, 0.16)' : '#060c18',
                        color: newSex === 'M' ? '#67e8f9' : '#94a3b8',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      ♂ Masculino
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewSex('F')}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: newSex === 'F' ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.22)',
                        background: newSex === 'F' ? 'rgba(34, 211, 238, 0.16)' : '#060c18',
                        color: newSex === 'F' ? '#67e8f9' : '#94a3b8',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      ♀ Femenino
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: 600 }}>
                    Fecha de nacimiento
                  </label>
                  <input
                    type="date"
                    value={newBirthDate}
                    onChange={e => setNewBirthDate(e.target.value)}
                    style={{
                      width: '100%',
                      background: '#060c18',
                      border: '1px solid rgba(148, 163, 184, 0.22)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#f8fafc',
                      fontSize: '0.82rem',
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: 600 }}>
                  Código (opcional)
                </label>
                <input
                  value={newCode}
                  onChange={e => setNewCode(e.target.value)}
                  placeholder="BV-2026-00001"
                  style={{
                    width: '100%',
                    background: '#060c18',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: '8px',
                    padding: '9px 12px',
                    color: '#f8fafc',
                    fontSize: '0.86rem',
                  }}
                />
                <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>
                  Si lo dejas vacío se genera uno único (BV-AAAA-NNNNN).
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: 600 }}>
                  Notas
                </label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={e => setNewNotes(e.target.value)}
                  placeholder="Observaciones iniciales..."
                  style={{
                    width: '100%',
                    background: '#060c18',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: '8px',
                    padding: '9px 12px',
                    color: '#f8fafc',
                    fontSize: '0.84rem',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  style={{
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: '8px',
                    padding: '9px 16px',
                    color: '#cbd5e1',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  style={{
                    background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '9px 18px',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: creating ? 'wait' : 'pointer',
                  }}
                >
                  {creating ? 'Creando...' : 'Crear expediente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
