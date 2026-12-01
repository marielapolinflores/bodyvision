import React, { useState, useEffect } from 'react'
import { AlertTriangle, Save, Trash2, Archive } from 'lucide-react'
import { api, Profile, Measurement, Simulation } from '../../services/api'
import { Anatomy3DCanvas, RenderMode } from '../../components/Anatomy3DCanvas'

interface SimulationsViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  onSelectProfile?: (id: number) => void
}

function getBmiBadge(bmi: number): { label: string; color: string; bg: string } {
  if (bmi < 18.5) return { label: 'bajo peso', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' }
  if (bmi < 25) return { label: 'normal', color: '#4ade80', bg: 'rgba(34,197,94,0.16)' }
  if (bmi < 30) return { label: 'sobrepeso', color: '#fbbf24', bg: 'rgba(245,158,11,0.16)' }
  return { label: 'obesidad', color: '#f87171', bg: 'rgba(239,68,68,0.16)' }
}

export const SimulationsView: React.FC<SimulationsViewProps> = ({
  profiles,
  initialProfileId,
  onSelectProfile,
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>(
    initialProfileId || (profiles.length > 0 ? profiles[0].id : '')
  )
  const [measurements, setMeasurements] = useState<Measurement[]>([])
  const [savedSimulations, setSavedSimulations] = useState<Simulation[]>([])
  const [renderMode, setRenderMode] = useState<RenderMode>('realista')

  // Sliders matching Screenshot #3
  const [targetWeight, setTargetWeight] = useState<number>(75)
  const [fatDelta, setFatDelta] = useState<number>(0)
  const [muscleDelta, setMuscleDelta] = useState<number>(0)
  const [title, setTitle] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialProfileId && initialProfileId !== selectedProfileId) {
      setSelectedProfileId(initialProfileId)
    } else if (!selectedProfileId && profiles.length > 0) {
      setSelectedProfileId(profiles[0].id)
    }
  }, [initialProfileId, profiles])

  const loadSimulations = () => {
    if (!selectedProfileId) return
    api.simulations(Number(selectedProfileId))
      .then(setSavedSimulations)
      .catch(() => setSavedSimulations([]))
  }

  useEffect(() => {
    if (!selectedProfileId) {
      setMeasurements([])
      setSavedSimulations([])
      return
    }
    api.measurements(Number(selectedProfileId))
      .then((meas) => {
        setMeasurements(meas)
        const w = meas.find(m => m.metric.toLowerCase().includes('peso'))?.value
        if (w) setTargetWeight(Math.max(40, Math.round(w - 5)))
      })
      .catch(() => setMeasurements([]))
    loadSimulations()
  }, [selectedProfileId])

  const activeProfile = profiles.find(p => p.id === Number(selectedProfileId))
  const baseWeight = Math.round(measurements.find(m => m.metric.toLowerCase().includes('peso'))?.value || 80)
  const baseHeight = Math.round(measurements.find(m => m.metric.toLowerCase().includes('estatura'))?.value || 175)

  const baseBmi = Math.round((baseWeight / Math.pow(baseHeight / 100, 2)) * 10) / 10
  const simBmi = Math.round((targetWeight / Math.pow(baseHeight / 100, 2)) * 10) / 10
  const weightDiff = Math.round((targetWeight - baseWeight) * 10) / 10
  const waistEst = Math.round((weightDiff * 0.9 + fatDelta * 0.6) * 10) / 10

  const baseBmiBadge = getBmiBadge(baseBmi)
  const simBmiBadge = getBmiBadge(simBmi)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProfileId) return
    setError('')
    setNotice('')
    const scenarioTitle = title.trim() || `${weightDiff >= 0 ? '+' : ''}${weightDiff} kg con ${muscleDelta >= 0 ? '+' : ''}${muscleDelta}% músculo`
    try {
      await api.createSimulation(Number(selectedProfileId), {
        title: scenarioTitle,
        params_json: JSON.stringify({
          base_weight: baseWeight,
          target_weight: targetWeight,
          fat_delta_pct: fatDelta,
          muscle_delta_pct: muscleDelta,
          base_bmi: baseBmi,
          sim_bmi: simBmi,
          waist_delta_cm: waistEst,
          engine: 'bodyvision-morph 1.0.0',
        }),
      })
      setTitle('')
      setNotice(`Escenario "${scenarioTitle}" guardado en la base de datos.`)
      loadSimulations()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleDeleteSim = async (simId: number) => {
    if (!selectedProfileId) return
    try {
      await api.deleteSimulation(Number(selectedProfileId), simId)
      loadSimulations()
    } catch {}
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top badges & title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ background: 'rgba(139,92,246,0.2)', color: '#c4b5fd', padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700 }}>
              SIMULACIÓN
            </span>
            <span style={{ background: 'rgba(15,23,42,0.9)', border: '1px solid rgba(148,163,184,0.22)', color: '#94a3b8', padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem' }}>
              bodyvision-morph 1.0.0
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 700, color: '#f8fafc' }}>Simulación de cambios</h2>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '3px' }}>
            {activeProfile?.display_code} · {activeProfile?.display_name} — escenarios hipotéticos aislados de los datos observados.
          </div>
        </div>

        <select
          value={selectedProfileId}
          onChange={e => {
            const v = e.target.value ? Number(e.target.value) : ''
            setSelectedProfileId(v)
            if (v && onSelectProfile) onSelectProfile(Number(v))
          }}
          style={{
            background: '#0b1426',
            border: '1px solid rgba(56,189,248,0.25)',
            borderRadius: '10px',
            padding: '8px 12px',
            color: '#f8fafc',
            fontSize: '0.82rem',
          }}
        >
          {profiles.map(p => (
            <option key={p.id} value={p.id}>{p.display_code} — {p.display_name}</option>
          ))}
        </select>
      </div>

      {/* Warning Banner */}
      <div
        style={{
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '10px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.8rem',
          color: '#fde68a',
        }}
      >
        <AlertTriangle size={16} color="#f59e0b" style={{ flexShrink: 0 }} />
        <span>
          <b>SIMULACIÓN ILUSTRATIVA.</b> La deformación 3D y los valores resultantes son aproximaciones visuales sin validación clínica; nunca modifican las mediciones registradas.
        </span>
      </div>

      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}

      {/* Main Grid: Left Dual 3D Comparison + Right Sliders & Result */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.95fr', gap: '16px', alignItems: 'stretch' }}>
        {/* Left: Base vs escenario */}
        <div
          style={{
            background: 'rgba(10, 18, 34, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.18)',
            borderRadius: '16px',
            position: 'relative',
            minHeight: '460px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: '12px 16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 }}>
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
              Base vs escenario
            </span>
          </div>

          {/* Labels above bodies */}
          <div
            style={{
              position: 'absolute',
              top: '54px',
              left: 0,
              right: 0,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              textAlign: 'center',
              zIndex: 2,
              pointerEvents: 'none',
            }}
          >
            <div>
              <span style={{ background: 'rgba(34,197,94,0.16)', border: '1px solid rgba(34,197,94,0.35)', color: '#4ade80', padding: '3px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
                BASE · OBSERVADO
              </span>
            </div>
            <div>
              <span style={{ background: 'rgba(139,92,246,0.18)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd', padding: '3px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
                SIMULACIÓN
              </span>
            </div>
          </div>

          {/* 3D Dual Anatomy Canvas */}
          <div style={{ flex: 1, minHeight: '390px', position: 'relative' }}>
            <Anatomy3DCanvas
              dualMode
              visibleLayers={['skin']}
              renderMode={renderMode}
              sex={activeProfile?.sex === 'F' ? 'F' : 'M'}
              heightCm={baseHeight}
              weightKg={baseWeight}
              simWeightKg={targetWeight}
              simFatDeltaPct={fatDelta}
              simMuscleDeltaPct={muscleDelta}
              livePulse={false}
            />
          </div>

          {/* Thermal Fat Legend (when Mapa térmico is active) */}
          {renderMode === 'termico' && (
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                left: '14px',
                zIndex: 2,
                background: 'rgba(6, 12, 24, 0.9)',
                border: '1px solid rgba(250, 204, 21, 0.45)',
                borderRadius: '10px',
                padding: '8px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                maxWidth: '285px',
                pointerEvents: 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.72rem', fontWeight: 700, color: '#fde047' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#facc15', boxShadow: '0 0 8px #facc15' }} />
                <span>Zonas con depósito de grasa (Amarillo)</span>
              </div>
              <div style={{ fontSize: '0.67rem', color: '#cbd5e1', lineHeight: 1.35 }}>
                Abdomen, cintura/flancos, caderas, glúteos, muslos y zona pectoral.
              </div>
              <div style={{ display: 'flex', gap: '10px', fontSize: '0.65rem', color: '#94a3b8', marginTop: '2px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444' }} /> Núcleo cálido
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981' }} /> Normotérmico
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0ea5e9' }} /> Extremidades
                </span>
              </div>
            </div>
          )}

          {/* Bottom mode switcher */}
          <div
            style={{
              position: 'absolute',
              bottom: '12px',
              right: '14px',
              display: 'flex',
              gap: '6px',
              zIndex: 2,
              background: 'rgba(10, 18, 34, 0.85)',
              padding: '4px',
              borderRadius: '10px',
              border: '1px solid rgba(148,163,184,0.2)',
            }}
          >
            {([
              { id: 'realista', label: 'Realista' },
              { id: 'holograma', label: 'Holograma' },
              { id: 'termico', label: 'Mapa térmico' },
            ] as Array<{ id: RenderMode; label: string }>).map(m => (
              <button
                key={m.id}
                onClick={() => setRenderMode(m.id)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '7px',
                  border: renderMode === m.id
                    ? (m.id === 'termico' ? '1px solid #facc15' : '1px solid #22d3ee')
                    : '1px solid transparent',
                  background: renderMode === m.id
                    ? (m.id === 'termico' ? 'rgba(250,204,21,0.18)' : 'rgba(34,211,238,0.16)')
                    : 'transparent',
                  color: renderMode === m.id
                    ? (m.id === 'termico' ? '#fde047' : '#67e8f9')
                    : '#cbd5e1',
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Parámetros + Resultado del escenario */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Parámetros */}
          <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px' }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', marginBottom: '12px' }}>Parámetros</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: '#cbd5e1' }}>Peso objetivo: <b>{targetWeight} kg</b></span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={140}
                  value={targetWeight}
                  onChange={e => setTargetWeight(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: '#cbd5e1' }}>Grasa corporal: <b>{fatDelta} puntos porcentuales</b></span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={fatDelta}
                  onChange={e => setFatDelta(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: '#cbd5e1' }}>Masa muscular: <b>{muscleDelta}%</b></span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={25}
                  step={1}
                  value={muscleDelta}
                  onChange={e => setMuscleDelta(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </div>

          {/* Resultado del escenario */}
          <form
            onSubmit={handleSave}
            style={{
              background: 'rgba(13, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.16)',
              borderRadius: '14px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              flex: 1,
            }}
          >
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>Resultado del escenario</div>
              <span style={{ display: 'inline-block', marginTop: '4px', background: 'rgba(139,92,246,0.18)', color: '#c4b5fd', padding: '1px 8px', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 700 }}>
                SIMULACIÓN
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '6px 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
              <span style={{ color: '#94a3b8' }}>Peso</span>
              <b>{baseWeight} → {targetWeight} kg ({weightDiff >= 0 ? `+${weightDiff}` : weightDiff} kg)</b>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', padding: '6px 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
              <span style={{ color: '#94a3b8' }}>IMC</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <b>{baseBmi}</b>
                <span style={{ background: baseBmiBadge.bg, color: baseBmiBadge.color, padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem' }}>{baseBmiBadge.label}</span>
                <span>→</span>
                <b>{simBmi}</b>
                <span style={{ background: simBmiBadge.bg, color: simBmiBadge.color, padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem' }}>{simBmiBadge.label}</span>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '6px 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
              <span style={{ color: '#94a3b8' }}>Cintura (estimación ilustrativa)</span>
              <b>{waistEst >= 0 ? `+${waistEst}` : waistEst} cm</b>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: '#94a3b8', marginBottom: '5px' }}>
                Título del escenario
              </label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Ej.: -5 kg con +5% músculo"
                style={{
                  width: '100%',
                  background: '#060c18',
                  border: '1px solid rgba(148,163,184,0.2)',
                  borderRadius: '8px',
                  padding: '9px 12px',
                  color: '#f8fafc',
                  fontSize: '0.84rem',
                }}
              />
            </div>

            <button
              type="submit"
              style={{
                marginTop: 'auto',
                width: '100%',
                padding: '10px 16px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <Save size={15} /> Simular y guardar escenario
            </button>
          </form>
        </div>
      </div>

      {/* Escenarios guardados */}
      <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px' }}>
        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>Escenarios guardados</div>
        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px', marginBottom: '12px' }}>
          Parámetros, versión del motor y salida; se pueden comparar o descartar.
        </div>

        {savedSimulations.length === 0 ? (
          <div style={{ padding: '26px', textAlign: 'center', color: '#64748b' }}>
            <Archive size={28} style={{ opacity: 0.45, marginBottom: '6px' }} />
            <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>Sin escenarios guardados</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
            {savedSimulations.map(sim => {
              let parsed: any = {}
              try { parsed = JSON.parse(sim.params_json) } catch {}
              return (
                <div key={sim.id} style={{ background: '#060c18', border: '1px solid rgba(56,189,248,0.16)', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: '0.84rem', color: '#f8fafc' }}>{sim.title}</b>
                    <button onClick={() => handleDeleteSim(sim.id)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }} title="Descartar">
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                    Peso objetivo: <b style={{ color: '#22d3ee' }}>{parsed.target_weight ?? parsed.projected_weight ?? '—'} kg</b> · IMC: <b>{parsed.sim_bmi ?? '—'}</b>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                    Motor: {sim.engine_version} · {new Date(sim.created_at).toLocaleDateString('es-ES')}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
