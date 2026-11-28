import React, { useState, useEffect } from 'react'
import {
  RotateCw, ZoomIn, ZoomOut, RefreshCw, Heart, ChevronDown, ChevronUp, Info
} from 'lucide-react'
import { api, Profile, Measurement } from '../../services/api'
import {
  Anatomy3DCanvas,
  AnatomyLayerId,
  RenderMode,
  WireframeMode,
  CameraPreset
} from '../../components/Anatomy3DCanvas'

interface BodyViewerViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  onSelectProfile?: (id: number) => void
}

interface LayerDef {
  id: AnatomyLayerId
  name: string
  parts: number
  dotColor: string
}

const LAYERS: LayerDef[] = [
  { id: 'skin', name: 'Piel', parts: 256, dotColor: '#f59e0b' },
  { id: 'muscles', name: 'Músculos', parts: 476, dotColor: '#ef4444' },
  { id: 'organs', name: 'Órganos', parts: 297, dotColor: '#ec4899' },
  { id: 'arteries', name: 'Arterias', parts: 417, dotColor: '#dc2626' },
  { id: 'veins', name: 'Venas', parts: 226, dotColor: '#3b82f6' },
  { id: 'nerves', name: 'Nervios', parts: 255, dotColor: '#facc15' },
  { id: 'skeleton', name: 'Huesos', parts: 271, dotColor: '#e2e8f0' },
]

const QUICK_VIEWS: Array<{ label: string; layers: AnatomyLayerId[] }> = [
  { label: 'Cuerpo completo', layers: ['skin', 'muscles', 'organs', 'arteries', 'veins', 'nerves', 'skeleton'] },
  { label: 'Solo músculos', layers: ['muscles'] },
  { label: 'Solo órganos', layers: ['organs'] },
  { label: 'Vasos sanguíneos', layers: ['arteries', 'veins'] },
  { label: 'Solo arterias', layers: ['arteries'] },
  { label: 'Solo venas', layers: ['veins'] },
  { label: 'Solo nervios', layers: ['nerves'] },
  { label: 'Solo huesos', layers: ['skeleton'] },
  { label: 'Corazón y circulación', layers: ['organs', 'arteries', 'veins'] },
  { label: 'Músculos + esqueleto', layers: ['muscles', 'skeleton'] },
  { label: 'Todo interno', layers: ['organs', 'arteries', 'veins', 'nerves', 'skeleton'] },
]

export const BodyViewerView: React.FC<BodyViewerViewProps> = ({
  profiles,
  initialProfileId,
  onSelectProfile,
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>(
    initialProfileId || (profiles.length > 0 ? profiles[0].id : '')
  )
  const [activeLayers, setActiveLayers] = useState<AnatomyLayerId[]>(['organs', 'skeleton'])
  const [quickView, setQuickView] = useState('Todo interno')
  const [renderMode, setRenderMode] = useState<RenderMode>('holograma')
  const [wireframeMode, setWireframeMode] = useState<WireframeMode>('apagada')
  const [showLandmarks, setShowLandmarks] = useState(true)
  const [showScanner, setShowScanner] = useState(true)
  const [autoRotate, setAutoRotate] = useState(false)
  const [livePulse, setLivePulse] = useState(true)
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('frontal')
  const [zoomTrigger, setZoomTrigger] = useState(0)
  const [resetTrigger, setResetTrigger] = useState(0)

  // Morphology from DB measurements
  const [sex, setSex] = useState<'M' | 'F'>('M')
  const [heightCm, setHeightCm] = useState(175)
  const [weightKg, setWeightKg] = useState(80)
  const [dbWeightKg, setDbWeightKg] = useState(80)
  const [hoveredPart, setHoveredPart] = useState<string | null>(null)
  const [loadPct, setLoadPct] = useState(38)
  const [loadLabel, setLoadLabel] = useState('Piernas y pies')
  const [showTechInfo, setShowTechInfo] = useState(false)

  useEffect(() => {
    if (initialProfileId && initialProfileId !== selectedProfileId) {
      setSelectedProfileId(initialProfileId)
    } else if (!selectedProfileId && profiles.length > 0) {
      setSelectedProfileId(profiles[0].id)
    }
  }, [initialProfileId, profiles])

  const selectedProfile = profiles.find(p => p.id === Number(selectedProfileId))

  useEffect(() => {
    if (!selectedProfileId) return
    if (selectedProfile?.sex === 'F') setSex('F')
    else setSex('M')

    api.measurements(Number(selectedProfileId))
      .then((meas: Measurement[]) => {
        const w = meas.find(m => m.metric.toLowerCase().includes('peso'))?.value
        const h = meas.find(m => m.metric.toLowerCase().includes('estatura'))?.value
        if (h) setHeightCm(Math.round(h))
        if (w) {
          setWeightKg(Math.round(w))
          setDbWeightKg(Math.round(w))
        }
      })
      .catch(() => {})
  }, [selectedProfileId, selectedProfile?.sex])

  const bmi = Math.round((weightKg / Math.pow(heightCm / 100, 2)) * 10) / 10
  const bmiLabel = bmi < 18.5 ? 'bajo peso' : bmi < 25 ? 'normal' : bmi < 30 ? 'sobrepeso' : 'obesidad'

  const toggleLayer = (id: AnatomyLayerId) => {
    setActiveLayers(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const applyQuickView = (qv: { label: string; layers: AnatomyLayerId[] }) => {
    setQuickView(qv.label)
    setActiveLayers(qv.layers)
  }

  return (
    <div
      style={{
        position: 'relative',
        height: 'calc(100vh - 96px)',
        minHeight: '620px',
        background: 'radial-gradient(circle at 50% 45%, rgba(6, 182, 212, 0.1) 0%, #050b18 65%, #030712 100%)',
        borderRadius: '16px',
        border: '1px solid rgba(56, 189, 248, 0.16)',
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: '250px 1fr 270px',
        gap: '12px',
        padding: '12px',
      }}
    >
      {/* LEFT PANEL: Capas anatómicas + Vistas rápidas + Modo + Malla */}
      <div
        style={{
          background: 'rgba(10, 18, 34, 0.88)',
          border: '1px solid rgba(56, 189, 248, 0.18)',
          borderRadius: '14px',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          overflowY: 'auto',
          zIndex: 2,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>Capas anatómicas</span>
          <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', color: '#94a3b8', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={activeLayers.length === LAYERS.length}
              onChange={e => setActiveLayers(e.target.checked ? LAYERS.map(l => l.id) : ['skin', 'skeleton'])}
            />
            Combinar
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {LAYERS.map(l => {
            const active = activeLayers.includes(l.id)
            return (
              <button
                key={l.id}
                onClick={() => toggleLayer(l.id)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: active ? '1px solid rgba(34, 211, 238, 0.45)' : '1px solid rgba(148, 163, 184, 0.12)',
                  background: active ? 'rgba(34, 211, 238, 0.12)' : 'rgba(6, 12, 24, 0.55)',
                  color: active ? '#f8fafc' : '#94a3b8',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: l.dotColor }} />
                  {l.name}
                </span>
                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{l.parts} partes</span>
              </button>
            )
          })}
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#64748b', fontWeight: 700, marginBottom: '7px' }}>
            VISTAS RÁPIDAS
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {QUICK_VIEWS.map(qv => {
              const isSel = quickView === qv.label
              return (
                <button
                  key={qv.label}
                  onClick={() => applyQuickView(qv)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '999px',
                    border: isSel ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.18)',
                    background: isSel ? 'rgba(34, 211, 238, 0.16)' : 'rgba(6, 12, 24, 0.7)',
                    color: isSel ? '#67e8f9' : '#cbd5e1',
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                  }}
                >
                  {qv.label}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#64748b', fontWeight: 700, marginBottom: '7px' }}>
            MODO DE VISUALIZACIÓN
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {([
              { id: 'realista', label: 'Realista' },
              { id: 'holograma', label: 'Holograma' },
              { id: 'rayos-x', label: 'Rayos X' },
              { id: 'termico', label: 'Mapa térmico' },
            ] as Array<{ id: RenderMode; label: string }>).map(m => (
              <button
                key={m.id}
                onClick={() => setRenderMode(m.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: renderMode === m.id ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.18)',
                  background: renderMode === m.id ? 'rgba(34, 211, 238, 0.18)' : 'rgba(6, 12, 24, 0.7)',
                  color: renderMode === m.id ? '#67e8f9' : '#cbd5e1',
                  fontSize: '0.71rem',
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            ))}
            <button
              onClick={() => setShowLandmarks(v => !v)}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                border: showLandmarks ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.18)',
                background: showLandmarks ? 'rgba(56, 189, 248, 0.2)' : 'rgba(6, 12, 24, 0.7)',
                color: showLandmarks ? '#7dd3fc' : '#cbd5e1',
                fontSize: '0.71rem',
                cursor: 'pointer',
              }}
            >
              ◎ Landmarks
            </button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#64748b', fontWeight: 700, marginBottom: '7px' }}>
            MALLA (WIREFRAME)
          </div>
          <div style={{ display: 'flex', gap: '5px' }}>
            {([
              { id: 'apagada', label: 'Apagada' },
              { id: 'superpuesta', label: 'Superpuesta' },
              { id: 'solo-malla', label: 'Solo malla' },
            ] as Array<{ id: WireframeMode; label: string }>).map(w => (
              <button
                key={w.id}
                onClick={() => setWireframeMode(w.id)}
                style={{
                  flex: 1,
                  padding: '5px 4px',
                  borderRadius: '8px',
                  border: wireframeMode === w.id ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.16)',
                  background: wireframeMode === w.id ? 'rgba(34, 211, 238, 0.16)' : 'rgba(6, 12, 24, 0.7)',
                  color: wireframeMode === w.id ? '#67e8f9' : '#94a3b8',
                  fontSize: '0.68rem',
                  cursor: 'pointer',
                }}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CENTER: 3D CANVAS + TOP SCAN BANNER + BOTTOM CAMERA BAR */}
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden' }}>
        {/* Top Scan Banner */}
        <div
          style={{
            alignSelf: 'center',
            background: 'rgba(10, 18, 34, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '12px',
            padding: '8px 20px',
            textAlign: 'center',
            zIndex: 2,
            minWidth: '250px',
          }}
        >
          <div style={{ fontSize: '0.66rem', letterSpacing: '0.1em', color: '#38bdf8', fontWeight: 700 }}>
            {loadPct >= 100 ? 'ESCANEO CORPORAL COMPLETADO' : 'ESCANEO CORPORAL EN CURSO'}
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>
            {hoveredPart || loadLabel}
          </div>
          <div style={{ height: '3px', background: 'rgba(148,163,184,0.2)', borderRadius: '999px', margin: '6px 0 4px', overflow: 'hidden' }}>
            <div style={{ width: `${loadPct}%`, height: '100%', background: 'linear-gradient(90deg, #22d3ee, #3b82f6)' }} />
          </div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
            {loadPct}% · revelando huesos y órganos
          </div>
        </div>

        {/* 3D Canvas */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
          <Anatomy3DCanvas
            visibleLayers={activeLayers}
            renderMode={renderMode}
            wireframeMode={wireframeMode}
            showLandmarks={showLandmarks}
            showScanner={showScanner}
            autoRotate={autoRotate}
            livePulse={livePulse}
            cameraPreset={cameraPreset}
            cameraZoomTrigger={zoomTrigger}
            cameraResetTrigger={resetTrigger}
            sex={sex}
            heightCm={heightCm}
            weightKg={weightKg}
            onHoverPart={setHoveredPart}
            onLoadProgress={(pct, lbl) => {
              setLoadPct(pct)
              setLoadLabel(lbl)
            }}
          />
        </div>

        {/* Bottom Camera Toolbar */}
        <div
          style={{
            alignSelf: 'center',
            background: 'rgba(10, 18, 34, 0.9)',
            border: '1px solid rgba(56, 189, 248, 0.22)',
            borderRadius: '12px',
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            flexWrap: 'wrap',
            zIndex: 2,
          }}
        >
          {([
            { id: 'frontal', label: 'Frontal' },
            { id: 'posterior', label: 'Posterior' },
            { id: 'lateral-izq', label: 'Lateral izq.' },
            { id: 'lateral-der', label: 'Lateral der.' },
            { id: 'perspectiva', label: 'Perspectiva' },
          ] as Array<{ id: CameraPreset; label: string }>).map(cam => (
            <button
              key={cam.id}
              onClick={() => setCameraPreset(cam.id)}
              style={{
                padding: '5px 9px',
                borderRadius: '7px',
                border: cameraPreset === cam.id ? '1px solid #22d3ee' : '1px solid transparent',
                background: cameraPreset === cam.id ? 'rgba(34,211,238,0.16)' : 'transparent',
                color: cameraPreset === cam.id ? '#67e8f9' : '#cbd5e1',
                fontSize: '0.73rem',
                cursor: 'pointer',
              }}
            >
              {cam.label}
            </button>
          ))}
          <button
            onClick={() => setAutoRotate(a => !a)}
            style={{
              padding: '5px 9px',
              borderRadius: '7px',
              border: autoRotate ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
              background: autoRotate ? 'rgba(34,211,238,0.22)' : 'transparent',
              color: autoRotate ? '#67e8f9' : '#cbd5e1',
              fontSize: '0.73rem',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <RotateCw size={12} /> 360°
          </button>
          <button
            onClick={() => setZoomTrigger(z => (z > 0 ? z + 1 : 1))}
            style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid rgba(148,163,184,0.2)', background: 'transparent', color: '#cbd5e1', cursor: 'pointer' }}
            title="Acercar"
          >
            <ZoomIn size={13} />
          </button>
          <button
            onClick={() => setZoomTrigger(z => (z < 0 ? z - 1 : -1))}
            style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid rgba(148,163,184,0.2)', background: 'transparent', color: '#cbd5e1', cursor: 'pointer' }}
            title="Alejar"
          >
            <ZoomOut size={13} />
          </button>
          <button
            onClick={() => {
              setCameraPreset('frontal')
              setResetTrigger(r => r + 1)
            }}
            style={{ padding: '5px 9px', borderRadius: '7px', border: '1px solid rgba(148,163,184,0.2)', background: 'transparent', color: '#cbd5e1', fontSize: '0.73rem', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
          >
            <RefreshCw size={12} /> Reset
          </button>
          <button
            onClick={() => setShowScanner(s => !s)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: 'none',
              background: showScanner ? '#0ea5e9' : 'rgba(148,163,184,0.2)',
              color: '#fff',
              fontSize: '0.73rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {showScanner ? 'Detener' : 'Escanear'}
          </button>
          <button
            onClick={() => setLivePulse(p => !p)}
            style={{
              padding: '5px 9px',
              borderRadius: '7px',
              border: livePulse ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
              background: livePulse ? 'rgba(34,211,238,0.16)' : 'transparent',
              color: livePulse ? '#67e8f9' : '#94a3b8',
              fontSize: '0.73rem',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <Heart size={12} /> Vida
          </button>
        </div>
      </div>

      {/* RIGHT PANEL: Morfología */}
      <div
        style={{
          background: 'rgba(10, 18, 34, 0.88)',
          border: '1px solid rgba(56, 189, 248, 0.18)',
          borderRadius: '14px',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          overflowY: 'auto',
          zIndex: 2,
        }}
      >
        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f8fafc' }}>Morfología</div>
        <div>
          <span style={{ background: 'rgba(139,92,246,0.18)', color: '#c4b5fd', padding: '2px 8px', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 700 }}>
            RECONSTRUCCIÓN APROXIMADA
          </span>
        </div>

        <select
          value={selectedProfileId}
          onChange={e => {
            const v = e.target.value ? Number(e.target.value) : ''
            setSelectedProfileId(v)
            if (v && onSelectProfile) onSelectProfile(Number(v))
          }}
          style={{
            width: '100%',
            background: '#060c18',
            border: '1px solid rgba(148,163,184,0.22)',
            borderRadius: '8px',
            padding: '7px 10px',
            color: '#f8fafc',
            fontSize: '0.78rem',
          }}
        >
          {profiles.map(p => (
            <option key={p.id} value={p.id}>{p.display_code} — {p.display_name}</option>
          ))}
        </select>

        <div style={{ fontSize: '0.74rem', color: '#94a3b8', lineHeight: 1.4 }}>
          {selectedProfile?.display_code} · {selectedProfile?.display_name} · mediciones del expediente (verificar procedencia)
        </div>

        {/* Hombre / Mujer */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            onClick={() => setSex('M')}
            style={{
              padding: '7px',
              borderRadius: '8px',
              border: sex === 'M' ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
              background: sex === 'M' ? 'rgba(34,211,238,0.16)' : '#060c18',
              color: sex === 'M' ? '#67e8f9' : '#94a3b8',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ♂ Hombre
          </button>
          <button
            onClick={() => setSex('F')}
            style={{
              padding: '7px',
              borderRadius: '8px',
              border: sex === 'F' ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
              background: sex === 'F' ? 'rgba(34,211,238,0.16)' : '#060c18',
              color: sex === 'F' ? '#67e8f9' : '#94a3b8',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ♀ Mujer
          </button>
        </div>

        {/* Estatura */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
            <span style={{ color: '#94a3b8' }}>Estatura</span>
            <b style={{ color: '#f8fafc' }}>{heightCm} cm</b>
          </div>
          <input
            type="range"
            min={140}
            max={210}
            value={heightCm}
            onChange={e => setHeightCm(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        {/* Peso hipotético */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
            <span style={{ color: '#94a3b8' }}>Peso hipotético (simulación)</span>
            <b style={{ color: '#f8fafc' }}>{weightKg} kg</b>
          </div>
          <input
            type="range"
            min={40}
            max={150}
            value={weightKg}
            onChange={e => setWeightKg(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', paddingTop: '4px' }}>
          <span style={{ color: '#94a3b8' }}>IMC del escenario simulado</span>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 700, color: '#f8fafc' }}>{bmi}</div>
            <span style={{ background: 'rgba(245,158,11,0.18)', color: '#fbbf24', padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 600 }}>
              {bmiLabel}
            </span>
          </div>
        </div>

        <div style={{ fontSize: '0.72rem', color: '#64748b', lineHeight: 1.45 }}>
          Peso registrado: {dbWeightKg} kg. El control anterior no cambia tu expediente.
          <br /><br />
          Pasa el cursor sobre el cuerpo para ver el nombre de cada estructura; haz clic para seleccionarla.
        </div>

        <div style={{ borderTop: '1px solid rgba(148,163,184,0.14)', paddingTop: '10px' }}>
          <button
            onClick={() => setShowTechInfo(t => !t)}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              color: '#cbd5e1',
              fontSize: '0.78rem',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Info size={14} color="#38bdf8" /> Información técnica
            </span>
            {showTechInfo ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showTechInfo && (
            <div style={{ marginTop: '8px', fontSize: '0.72rem', color: '#94a3b8', lineHeight: 1.4 }}>
              Motor WebGL2 · 7 capas GLB Draco (Z-Anatomy / BodyParts3D) · 2,198 estructuras anatómicas · shaders procedurales en tiempo real.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
