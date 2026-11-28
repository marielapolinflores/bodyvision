import React, { useState, useEffect } from 'react'
import { Zap } from 'lucide-react'
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { api, Profile, Measurement } from '../../services/api'

interface AnalyticsViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  onSelectProfile?: (id: number) => void
}

const METRIC_COLORS: Record<string, string> = {
  'Peso Corporal': '#22d3ee',
  'Estatura': '#38bdf8',
  'Perímetro Cintura': '#f59e0b',
  'Perímetro Cadera': '#8b5cf6',
  'Perímetro Tórax': '#ec4899',
  '% Grasa Corporal (Estimada)': '#22c55e',
  'IMC': '#a78bfa'
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  profiles,
  initialProfileId,
  onSelectProfile
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>(
    initialProfileId || (profiles.length > 0 ? profiles[0].id : '')
  )
  const [measurements, setMeasurements] = useState<Measurement[]>([])
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')
  const [selectedMetrics, setSelectedMetrics] = useState<Set<string>>(new Set(['Peso Corporal', 'Estatura']))
  const [dateA, setDateA] = useState<string>('')
  const [dateB, setDateB] = useState<string>('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialProfileId && initialProfileId !== selectedProfileId) {
      setSelectedProfileId(initialProfileId)
    } else if (!selectedProfileId && profiles.length > 0) {
      setSelectedProfileId(profiles[0].id)
    }
  }, [initialProfileId, profiles])

  useEffect(() => {
    if (selectedProfileId) {
      api.measurements(Number(selectedProfileId))
        .then(data => setMeasurements(data))
        .catch(() => setMeasurements([]))
    } else {
      setMeasurements([])
    }
  }, [selectedProfileId])

  const filteredMeasurements = measurements.filter(m => {
    if (dateFrom && new Date(m.measured_at) < new Date(dateFrom)) return false
    if (dateTo && new Date(m.measured_at) > new Date(dateTo)) return false
    return selectedMetrics.has(m.metric)
  })

  const uniqueMetrics = Array.from(new Set(measurements.map(m => m.metric)))

  const toggleMetric = (metric: string) => {
    setSelectedMetrics(prev => {
      const next = new Set(prev)
      if (next.has(metric)) next.delete(metric)
      else next.add(metric)
      return next
    })
  }

  const setQuickRange = (days: number) => {
    const to = new Date()
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000)
    setDateFrom(from.toISOString().split('T')[0])
    setDateTo(to.toISOString().split('T')[0])
  }

  const getStats = (items: Measurement[]) => {
    if (items.length === 0) return { first: '-', last: '-', min: '-', max: '-', avg: '-' }
    const values = items.map(i => i.value)
    const first = items[0].value
    const last = items[items.length - 1].value
    const min = Math.min(...values)
    const max = Math.max(...values)
    const avg = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)
    return { first, last, min: min.toFixed(1), max: max.toFixed(1), avg }
  }

  const selectedProfile = profiles.find(p => p.id === selectedProfileId)

  return (
    <div className="analytics-view">
      {error && <div className="alert error">{error}</div>}

      <div className="profile-selector-bar">
        <label>
          <b>Expediente Analítica:</b>
          <select value={selectedProfileId} onChange={e => {
            const v = e.target.value ? Number(e.target.value) : ''
            setSelectedProfileId(v)
            if (v && onSelectProfile) onSelectProfile(Number(v))
          }}>
            <option value="">-- Seleccionar expediente --</option>
            {profiles.map(p => (
              <option key={p.id} value={p.id}>{p.display_code} — {p.display_name}</option>
            ))}
          </select>
        </label>
      </div>

      <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#e6f1ff', margin: '0 0 12px 0', fontFamily: 'var(--font-head)' }}>
        Analítica temporal{selectedProfile ? ` — ${selectedProfile.display_name}` : ''}
      </h2>
      <p style={{ fontSize: '12px', color: '#94acd0', margin: '0 0 16px 0' }}>
        Solo registros activos; las correcciones reemplazan al original.
      </p>

      <section className="panel" style={{ marginBottom: '16px' }}>
        <div className="panel-title">
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#e6f1ff', margin: 0, fontFamily: 'var(--font-head)' }}>Filtro de Fecha</h3>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
          <label style={{ fontSize: '12px', color: '#94acd0', minWidth: '70px' }}>Desde</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input" style={{ width: '140px' }} />
          <label style={{ fontSize: '12px', color: '#94acd0', minWidth: '70px' }}>Hasta</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input" style={{ width: '140px' }} />
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn ghost" onClick={() => setQuickRange(30)}>30 días</button>
          <button className="btn ghost" onClick={() => setQuickRange(90)}>90 días</button>
          <button className="btn ghost" onClick={() => setQuickRange(180)}>180 días</button>
          <button className="btn ghost" onClick={() => setQuickRange(365)}>365 días</button>
          <button className="btn ghost" onClick={() => { setDateFrom(''); setDateTo('') }}>Todo</button>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: '16px' }}>
        <div className="panel-title">
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#e6f1ff', margin: 0, fontFamily: 'var(--font-head)' }}>Métricas</h3>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {uniqueMetrics.map(metric => {
            const active = selectedMetrics.has(metric)
            return (
              <button
                key={metric}
                className={`btn ${active ? 'primary' : 'ghost'}`}
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => toggleMetric(metric)}
              >
                {metric}
              </button>
            )
          })}
        </div>
      </section>

      {filteredMeasurements.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {Array.from(selectedMetrics).map(metric => {
            const items = filteredMeasurements
              .filter(m => m.metric === metric)
              .sort((a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime())
            const stats = getStats(items)
            const color = METRIC_COLORS[metric] || '#94acd0'
            return (
              <div key={metric} className="card card-strong">
                <div style={{ marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#e6f1ff', margin: '0 0 4px 0', fontFamily: 'var(--font-head)' }}>{metric}</h4>
                  <span className={`badge ${metric.includes('IMC') ? 'violet' : 'green'} dtag`} style={{ fontSize: '10px' }}>
                    {metric.includes('IMC') ? 'DERIVADO' : 'OBSERVADO'}
                  </span>
                </div>
                <div style={{ height: 200 }}>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={items}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.1)" />
                      <XAxis dataKey="measured_at" tick={{ fontSize: 10, fill: '#5d7598' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#5d7598' }} />
                      <Tooltip cursor={{ fill: 'rgba(56,189,248,0.2)', stroke: color }} />
                      <Legend verticalAlign="top" align="right" height={36} />
                      <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px', marginTop: '10px' }}>
                  {[
                    { label: 'Primero', value: stats.first },
                    { label: 'Último', value: stats.last },
                    { label: 'Mín', value: stats.min },
                    { label: 'Máx', value: stats.max },
                    { label: 'Media', value: stats.avg }
                  ].map(s => (
                    <div key={s.label} style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: '#5d7598', marginBottom: '2px' }}>{s.label}</div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: '#e6f1ff' }}>{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="empty">No hay datos de mediciones para los filtros seleccionados.</div>
      )}

      <section className="panel" style={{ marginTop: '24px' }}>
        <div className="panel-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap size={16} color="#ec4899" />
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#e6f1ff', margin: 0, fontFamily: 'var(--font-head)' }}>Comparación entre fechas</h3>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
          <label style={{ fontSize: '12px', color: '#94acd0', minWidth: '70px' }}>Fecha A</label>
          <input type="date" value={dateA} onChange={e => setDateA(e.target.value)} className="input" style={{ width: '140px' }} />
          <label style={{ fontSize: '12px', color: '#94acd0', minWidth: '70px' }}>Fecha B</label>
          <input type="date" value={dateB} onChange={e => setDateB(e.target.value)} className="input" style={{ width: '140px' }} />
        </div>
        {dateA && dateB ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '20%' }}>MÉTRICA</th>
                  <th style={{ width: '20%' }}>FECHA A</th>
                  <th style={{ width: '20%' }}>FECHA B</th>
                  <th style={{ width: '20%' }}>DIFERENCIA</th>
                  <th style={{ width: '20%' }}>OBSERVACIÓN</th>
                </tr>
              </thead>
              <tbody>
                {Array.from(selectedMetrics).map(metric => {
                  const itemsA = measurements.filter(m => m.metric === metric && dateA && new Date(m.measured_at).toISOString().split('T')[0] === dateA)
                  const itemsB = measurements.filter(m => m.metric === metric && dateB && new Date(m.measured_at).toISOString().split('T')[0] === dateB)
                  if (itemsA.length === 0 || itemsB.length === 0) return null
                  const valA = itemsA[0].value
                  const valB = itemsB[0].value
                  const diffNum = valB - valA
                  const diff = diffNum.toFixed(1)
                  const obs = diffNum > 0 ? 'Incremento' : diffNum < 0 ? 'Descenso' : 'Sin cambio'
                  return (
                    <tr key={metric}>
                      <td style={{ fontSize: '12px', color: '#e6f1ff' }}>{metric}</td>
                      <td style={{ fontSize: '12px', color: '#94acd0' }}>{valA}</td>
                      <td style={{ fontSize: '12px', color: '#94acd0' }}>{valB}</td>
                      <td style={{ fontSize: '12px', fontWeight: 600, color: diffNum > 0 ? '#ec4899' : diffNum < 0 ? '#22c55e' : '#94acd0' }}>{diffNum > 0 ? '+' : ''}{diff}</td>
                      <td style={{ fontSize: '11px', color: '#5d7598' }}>{obs}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ fontSize: '12px', color: '#94acd0', marginTop: '12px' }}>
            Selecciona Fecha A y Fecha B para comparar métricas entre dos momentos.
          </p>
        )}
      </section>

      <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(9, 24, 54, 0.3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#94acd0', lineHeight: 1.6 }}>
        <p style={{ margin: 0 }}>
          Las correlaciones simples no implican causalidad. Los datos simulados no se incluyen.
          Las mediciones son estimaciones visuales de referencia, no válidas para diagnóstico clínico.
        </p>
      </div>
    </div>
  )
}
