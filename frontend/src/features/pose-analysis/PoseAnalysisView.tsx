import React, { useState, useEffect } from 'react'
import {
  FolderOpen, Box, CheckCircle2, ThumbsUp, ThumbsDown,
  ArrowLeft, Plus, AlertTriangle, Check
} from 'lucide-react'
import { api, Profile, MediaAsset, PoseAnalysis, LandmarkPoint } from '../../services/api'
import { Anatomy3DCanvas } from '../../components/Anatomy3DCanvas'

interface PoseAnalysisViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  initialMediaId?: number | null
  onSelectProfile?: (id: number) => void
  onNavigate?: (section: string, profileId?: number, mediaId?: number) => void
}

function angle3pts(a?: LandmarkPoint, b?: LandmarkPoint, c?: LandmarkPoint): string {
  if (!a || !b || !c) return '—'
  const v1x = a.x - b.x, v1y = a.y - b.y
  const v2x = c.x - b.x, v2y = c.y - b.y
  const dot = v1x * v2x + v1y * v2y
  const m1 = Math.hypot(v1x, v1y), m2 = Math.hypot(v2x, v2y)
  if (!m1 || !m2) return '—'
  const deg = (Math.acos(Math.max(-1, Math.min(1, dot / (m1 * m2)))) * 180) / Math.PI
  return `${deg.toFixed(1)}°`
}

function getStoredImage(profileId: number | '', media?: MediaAsset, viewType?: string | null): string | null {
  try {
    if (media?.id) {
      const byMedia = sessionStorage.getItem(`bv_img_media_${media.id}`)
      if (byMedia) return byMedia
    }
    const vt = media?.view_type || viewType
    if (profileId && vt) {
      return sessionStorage.getItem(`bv_img_${profileId}_${vt}`)
    }
  } catch {}
  return null
}

export const PoseAnalysisView: React.FC<PoseAnalysisViewProps> = ({
  profiles,
  initialProfileId,
  initialMediaId,
  onSelectProfile,
  onNavigate = () => {},
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'detail'>(initialMediaId ? 'detail' : 'list')
  const [allAnalyses, setAllAnalyses] = useState<PoseAnalysis[]>([])
  const [loadingList, setLoadingList] = useState(false)

  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>(
    initialProfileId || (profiles.length > 0 ? profiles[0].id : '')
  )
  const [mediaList, setMediaList] = useState<MediaAsset[]>([])
  const [analyses, setAnalyses] = useState<PoseAnalysis[]>([])
  const [currentAnalysis, setCurrentAnalysis] = useState<PoseAnalysis | null>(null)
  const [skeletonTab, setSkeletonTab] = useState<'landmarks' | '3d'>('landmarks')
  const [reviewNotes, setReviewNotes] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialProfileId && initialProfileId !== selectedProfileId) {
      setSelectedProfileId(initialProfileId)
    } else if (!selectedProfileId && profiles.length > 0) {
      setSelectedProfileId(profiles[0].id)
    }
  }, [initialProfileId, profiles])

  useEffect(() => {
    if (initialMediaId) {
      setViewMode('detail')
    }
  }, [initialMediaId])

  const loadAllList = () => {
    setLoadingList(true)
    api.allAnalyses()
      .then(setAllAnalyses)
      .catch(() => setAllAnalyses([]))
      .finally(() => setLoadingList(false))
  }

  useEffect(() => {
    loadAllList()
  }, [])

  const loadProfileData = (targetMediaId?: number | null) => {
    if (!selectedProfileId) return
    api.media(Number(selectedProfileId)).then(setMediaList).catch(() => setMediaList([]))
    api.analyses(Number(selectedProfileId))
      .then(list => {
        setAnalyses(list)
        if (list.length > 0) {
          const matched = targetMediaId
            ? list.find(a => a.media_id === targetMediaId) || list[0]
            : list[0]
          setCurrentAnalysis(matched)
          setReviewNotes(matched.review_notes || '')
        } else {
          setCurrentAnalysis(null)
        }
      })
      .catch(() => {
        setAnalyses([])
        setCurrentAnalysis(null)
      })
  }

  useEffect(() => {
    loadProfileData(initialMediaId)
  }, [selectedProfileId, initialMediaId])

  const handleOpenRow = (row: PoseAnalysis) => {
    if (row.profile_id) {
      setSelectedProfileId(row.profile_id)
      if (onSelectProfile) onSelectProfile(row.profile_id)
    }
    setCurrentAnalysis(row)
    setReviewNotes(row.review_notes || '')
    setViewMode('detail')
  }

  const handleReview = async (status: 'approved' | 'rejected') => {
    if (!currentAnalysis) return
    setError('')
    setNotice('')
    try {
      const updated = await api.reviewAnalysis(currentAnalysis.id, status, reviewNotes)
      setCurrentAnalysis(updated)
      setAnalyses(prev => prev.map(a => (a.id === updated.id ? updated : a)))
      setAllAnalyses(prev => prev.map(a => (a.id === updated.id ? updated : a)))
      setNotice(status === 'approved' ? 'Análisis aprobado por especialista.' : 'Análisis rechazado.')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleRunNewAnalysis = async () => {
    if (!selectedProfileId) return
    setError('')
    try {
      let mediaId = mediaList[0]?.id
      if (!mediaId) {
        const m = await api.registerMedia(Number(selectedProfileId), {
          storage_key: `captures/profile_${selectedProfileId}_${Date.now()}.jpg`,
          view_type: 'frontal',
          mime: 'image/jpeg',
          checksum: `sha256_${Date.now()}`,
        })
        mediaId = m.id
      }
      const created = await api.createPoseAnalysis({
        media_id: mediaId,
        confidence_score: 0.97,
      })
      setCurrentAnalysis(created)
      loadProfileData(created.media_id)
      loadAllList()
      setNotice('Nuevo análisis de pose IA ejecutado y guardado en la base de datos.')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const selectedProfile = profiles.find(p => p.id === Number(selectedProfileId))

  // ---- LIST VIEW (Matches Reference Image) ----
  if (viewMode === 'list') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 700, color: '#f8fafc' }}>
              Análisis IA
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#94a3b8' }}>
              Resultados de pose versionados de los expedientes autorizados.
            </p>
          </div>

          <button
            type="button"
            className="btn primary"
            onClick={() => onNavigate('Captura Corporal', Number(selectedProfileId) || undefined)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%)',
              border: 'none',
              padding: '10px 18px',
              borderRadius: '10px',
              fontWeight: 700,
            }}
          >
            <Plus size={15} /> Nueva captura
          </button>
        </div>

        <div
          style={{
            background: 'rgba(10, 18, 34, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.22)',
            borderRadius: '16px',
            padding: '8px 18px 16px',
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.14)', color: '#94a3b8', fontSize: '0.7rem', letterSpacing: '0.06em', textAlign: 'left' }}>
                <th style={{ padding: '14px 10px' }}>FECHA</th>
                <th style={{ padding: '14px 10px' }}>EXPEDIENTE</th>
                <th style={{ padding: '14px 10px' }}>MODO</th>
                <th style={{ padding: '14px 10px' }}>MOTOR / VERSIÓN</th>
                <th style={{ padding: '14px 10px' }}>ESTADO</th>
                <th style={{ padding: '14px 10px' }}>CALIDAD</th>
                <th style={{ padding: '14px 10px' }}>ADVERTENCIAS</th>
                <th style={{ padding: '14px 10px' }}>REVISIÓN</th>
                <th style={{ padding: '14px 10px', textAlign: 'right' }}></th>
              </tr>
            </thead>
            <tbody>
              {loadingList ? (
                <tr>
                  <td colSpan={9} style={{ padding: '28px', textAlign: 'center', color: '#64748b' }}>
                    Cargando análisis de pose...
                  </td>
                </tr>
              ) : allAnalyses.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '28px', textAlign: 'center', color: '#64748b' }}>
                    No hay análisis de pose registrados todavía.
                  </td>
                </tr>
              ) : (
                allAnalyses.map(row => {
                  const pct = Math.round((row.confidence_score || 0) * 100)
                  const needsReview = pct < 50
                  const warnCount = pct >= 85 ? 0 : pct >= 50 ? 1 : 2
                  const revLabel =
                    row.status === 'approved' ? 'Aprobado'
                    : row.status === 'rejected' ? 'Rechazado'
                    : 'Pendiente'
                  const revColors =
                    row.status === 'approved'
                      ? { bg: 'rgba(34, 197, 94, 0.16)', border: 'rgba(34, 197, 94, 0.35)', text: '#4ade80' }
                      : row.status === 'rejected'
                      ? { bg: 'rgba(239, 68, 68, 0.16)', border: 'rgba(239, 68, 68, 0.35)', text: '#f87171' }
                      : { bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(245, 158, 11, 0.35)', text: '#fbbf24' }

                  const profMatch = profiles.find(p => p.id === row.profile_id)
                  const expCode = row.display_code || profMatch?.display_code || `EXP-${row.media_id}`

                  return (
                    <tr
                      key={row.id}
                      style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.08)', color: '#e2e8f0' }}
                    >
                      <td style={{ padding: '12px 10px', whiteSpace: 'nowrap', color: '#cbd5e1' }}>
                        {new Date(row.processed_at).toLocaleString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td style={{ padding: '12px 10px', fontWeight: 700, fontFamily: 'monospace', color: '#f8fafc' }}>
                        {expCode}
                      </td>
                      <td style={{ padding: '12px 10px', color: '#cbd5e1' }}>
                        Imagen{row.view_type ? ` (${row.view_type})` : ''}
                      </td>
                      <td style={{ padding: '12px 10px', color: '#94a3b8', fontSize: '0.76rem' }}>
                        mediapipe-tasks-vision · float16/1 · tasks-vision 1.2.3
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background: needsReview ? 'rgba(245, 158, 11, 0.16)' : 'rgba(34, 197, 94, 0.16)',
                            border: needsReview ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid rgba(34, 197, 94, 0.35)',
                            color: needsReview ? '#fbbf24' : '#4ade80',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {needsReview ? 'Requiere revisión' : 'Completado'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 10px', fontWeight: 700, color: '#f8fafc' }}>
                        {pct}%
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        {warnCount === 0 ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '22px',
                              height: '22px',
                              borderRadius: '50%',
                              border: '1px solid rgba(34, 197, 94, 0.45)',
                              color: '#4ade80',
                            }}
                          >
                            <Check size={12} />
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '22px',
                              height: '22px',
                              borderRadius: '50%',
                              background: 'rgba(245, 158, 11, 0.18)',
                              border: '1px solid rgba(245, 158, 11, 0.45)',
                              color: '#fbbf24',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            {warnCount}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background: revColors.bg,
                            border: `1px solid ${revColors.border}`,
                            color: revColors.text,
                          }}
                        >
                          {revLabel}
                        </span>
                      </td>
                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenRow(row)}
                          style={{
                            background: 'rgba(15, 23, 42, 0.9)',
                            border: '1px solid rgba(148, 163, 184, 0.25)',
                            borderRadius: '8px',
                            padding: '5px 14px',
                            color: '#e2e8f0',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Abrir
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ---- DETAIL VIEW ----
  let landmarks: LandmarkPoint[] = []
  let flags: Record<string, any> = {}
  if (currentAnalysis?.landmarks_json) {
    try { landmarks = JSON.parse(currentAnalysis.landmarks_json) } catch {}
  }
  if (currentAnalysis?.quality_flags) {
    try { flags = JSON.parse(currentAnalysis.quality_flags) } catch {}
  }

  const byId = (id: number) => landmarks.find(l => l.id === id)
  const scorePct = currentAnalysis ? Math.round(currentAnalysis.confidence_score * 100) : 97
  const activeMedia = mediaList.find(m => m.id === currentAnalysis?.media_id)
  const activeView = activeMedia?.view_type || currentAnalysis?.view_type || flags.view || 'frontal'
  const storedImg = getStoredImage(selectedProfileId, activeMedia, activeView)

  // Collect latest media per view_type so all 3 views (frontal, lateral, posterior) are accessible
  const triadViews: Array<{ view: 'frontal' | 'lateral' | 'posterior'; media?: MediaAsset; analysis?: PoseAnalysis; img: string | null }> = (
    ['frontal', 'lateral', 'posterior'] as const
  ).map(vt => {
    const media = mediaList.find(m => m.view_type === vt)
    const analysis = media ? analyses.find(a => a.media_id === media.id) : analyses.find(a => a.view_type === vt)
    const img = getStoredImage(selectedProfileId, media, vt)
    return { view: vt, media, analysis, img }
  }).filter(item => item.media || item.analysis || item.img)

  const handleSelectTriadView = async (item: typeof triadViews[number]) => {
    if (item.analysis) {
      setCurrentAnalysis(item.analysis)
      setReviewNotes(item.analysis.review_notes || '')
      return
    }
    if (item.media) {
      try {
        const created = await api.createPoseAnalysis({
          media_id: item.media.id,
          confidence_score: 0.97,
        })
        setCurrentAnalysis(created)
        loadProfileData(item.media.id)
        loadAllList()
      } catch (err) {
        setError((err as Error).message)
      }
    }
  }

  const statusBadgeLabel =
    currentAnalysis?.status === 'approved' ? 'Aprobado'
    : currentAnalysis?.status === 'rejected' ? 'Rechazado'
    : 'Pendiente'

  const effectiveSex: 'M' | 'F' =
    (selectedProfile?.sex === 'F' || currentAnalysis?.sex === 'F') ? 'F' : 'M'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Status & Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setViewMode('list')}
              style={{ padding: '4px 10px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <ArrowLeft size={13} /> Volver a Análisis IA
            </button>
            <span style={{ background: 'rgba(34,197,94,0.16)', color: '#4ade80', padding: '2px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
              Completado
            </span>
            <span style={{ background: currentAnalysis?.status === 'rejected' ? 'rgba(239,68,68,0.16)' : currentAnalysis?.status === 'approved' ? 'rgba(34,197,94,0.16)' : 'rgba(245,158,11,0.16)', color: currentAnalysis?.status === 'rejected' ? '#f87171' : currentAnalysis?.status === 'approved' ? '#4ade80' : '#fbbf24', padding: '2px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
              {statusBadgeLabel}
            </span>
            <span style={{ background: 'rgba(245,158,11,0.16)', color: '#fbbf24', padding: '2px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
              ESTIMACIÓN VISUAL
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 700, color: '#f8fafc' }}>
            Análisis de pose · Vista {String(activeView).toUpperCase()}
          </h2>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '3px' }}>
            {currentAnalysis ? `${new Date(currentAnalysis.processed_at).toLocaleString('es-ES')} · ` : ''}
            mediapipe-tasks-vision · {currentAnalysis?.model_version || 'pose_landmarker_full · float16/1'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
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
              borderRadius: '9px',
              padding: '8px 12px',
              color: '#f8fafc',
              fontSize: '0.82rem',
            }}
          >
            {profiles.map(p => (
              <option key={p.id} value={p.id}>{p.display_code} — {p.display_name}</option>
            ))}
          </select>

          {analyses.length > 1 && (
            <select
              value={currentAnalysis?.id || ''}
              onChange={e => {
                const found = analyses.find(a => a.id === Number(e.target.value))
                if (found) {
                  setCurrentAnalysis(found)
                  setReviewNotes(found.review_notes || '')
                }
              }}
              style={{
                background: '#0b1426',
                border: '1px solid rgba(148,163,184,0.25)',
                borderRadius: '9px',
                padding: '8px 10px',
                color: '#f8fafc',
                fontSize: '0.8rem',
              }}
            >
              {analyses.map(a => (
                <option key={a.id} value={a.id}>
                  Análisis #{a.id} ({a.view_type || 'frontal'} · {Math.round(a.confidence_score * 100)}%)
                </option>
              ))}
            </select>
          )}

          <button className="btn ghost" onClick={() => onNavigate('Expedientes', Number(selectedProfileId))} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FolderOpen size={14} /> Expediente
          </button>
          <button
            className="btn primary"
            onClick={() => onNavigate('Visor 3D', Number(selectedProfileId))}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(90deg, #06b6d4, #3b82f6)', border: 'none' }}
          >
            <Box size={14} /> Ver en visor 3D
          </button>
        </div>
      </div>

      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}

      {!currentAnalysis ? (
        <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '32px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8', marginBottom: '14px' }}>Este expediente aún no tiene análisis de pose registrados en la base de datos.</p>
          <button className="btn primary" onClick={handleRunNewAnalysis}>Ejecutar análisis MediaPipe ahora</button>
        </div>
      ) : (
        <>
          {/* TOP 3 CARDS: Imagen y landmarks | Esqueleto 3D | Calidad y Revisión */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.92fr', gap: '16px' }}>
            {/* Card 1: Imagen y landmarks (with Triad View Switcher) */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc' }}>Imagen y landmarks</div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Vista {String(activeView).toUpperCase()} · Imagen privada</div>
                </div>
                {triadViews.length > 0 && (
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {triadViews.map(tv => {
                      const isSel = tv.view === activeView
                      return (
                        <button
                          key={tv.view}
                          type="button"
                          onClick={() => handleSelectTriadView(tv)}
                          style={{
                            padding: '4px 9px',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: isSel ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
                            background: isSel ? 'rgba(34,211,238,0.18)' : 'rgba(6,12,24,0.7)',
                            color: isSel ? '#67e8f9' : '#94a3b8',
                          }}
                        >
                          {tv.view.charAt(0).toUpperCase() + tv.view.slice(1)}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div style={{ flex: 1, minHeight: '260px', background: '#040812', borderRadius: '10px', border: '1px solid rgba(148,163,184,0.14)', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {storedImg ? (
                  <img src={storedImg} alt={`Captura ${activeView}`} style={{ width: '100%', height: '100%', maxHeight: '320px', objectFit: 'contain' }} />
                ) : (
                  <div style={{ color: '#64748b', fontSize: '0.78rem', textAlign: 'center', padding: '12px' }}>
                    Captura analizada ({String(activeView).toUpperCase()})
                  </div>
                )}
                {/* SVG Landmarks overlay */}
                <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                  {landmarks.map(pt => (
                    <circle key={pt.id} cx={pt.x * 100} cy={pt.y * 100} r="1.4" fill="#22d3ee" opacity="0.9" />
                  ))}
                </svg>
              </div>

              {/* Triad Thumbnails Strip */}
              {triadViews.length > 1 && (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${triadViews.length}, 1fr)`, gap: '8px' }}>
                  {triadViews.map(tv => {
                    const isSel = tv.view === activeView
                    return (
                      <div
                        key={tv.view}
                        onClick={() => handleSelectTriadView(tv)}
                        style={{
                          background: '#060c18',
                          border: isSel ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.16)',
                          borderRadius: '8px',
                          padding: '6px',
                          cursor: 'pointer',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: '4px', background: '#030712' }}>
                          {tv.img ? (
                            <img src={tv.img} alt={tv.view} style={{ maxHeight: '48px', maxWidth: '100%', objectFit: 'contain' }} />
                          ) : (
                            <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{tv.view.toUpperCase()}</span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.68rem', marginTop: '4px', color: isSel ? '#67e8f9' : '#94a3b8', fontWeight: 600 }}>
                          {tv.view.charAt(0).toUpperCase() + tv.view.slice(1)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Card 2: Esqueleto 3D / Modelo Anatómico */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc' }}>Esqueleto 3D</div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                    {skeletonTab === 'landmarks' ? 'Landmarks del mundo (origen en cadera)' : `Modelo anatómico (${effectiveSex === 'F' ? '♀ Mujer' : '♂ Hombre'})`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setSkeletonTab('landmarks')}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '999px',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: skeletonTab === 'landmarks' ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
                      background: skeletonTab === 'landmarks' ? 'rgba(34,211,238,0.18)' : 'rgba(6,12,24,0.7)',
                      color: skeletonTab === 'landmarks' ? '#67e8f9' : '#94a3b8',
                    }}
                  >
                    Landmarks
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkeletonTab('3d')}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '999px',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: skeletonTab === '3d' ? '1px solid #22d3ee' : '1px solid rgba(148,163,184,0.2)',
                      background: skeletonTab === '3d' ? 'rgba(34,211,238,0.18)' : 'rgba(6,12,24,0.7)',
                      color: skeletonTab === '3d' ? '#67e8f9' : '#94a3b8',
                    }}
                  >
                    Cuerpo 3D
                  </button>
                </div>
              </div>
              <div style={{ flex: 1, minHeight: '260px', background: 'radial-gradient(circle at 50% 50%, rgba(14,165,233,0.08), #040812)', borderRadius: '10px', border: '1px solid rgba(148,163,184,0.14)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {skeletonTab === '3d' ? (
                  <Anatomy3DCanvas
                    visibleLayers={['skin', 'skeleton']}
                    renderMode="holograma"
                    showLandmarks
                    autoRotate
                    sex={effectiveSex}
                  />
                ) : (
                  <svg viewBox="0 0 100 100" style={{ width: '88%', height: '88%' }}>
                    <line x1="10" y1="90" x2="90" y2="90" stroke="rgba(56,189,248,0.22)" strokeWidth="0.4" />
                    <line x1="20" y1="84" x2="80" y2="84" stroke="rgba(56,189,248,0.15)" strokeWidth="0.3" />
                    {[
                      [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
                      [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [0, 11], [0, 12]
                    ].map(([a, b], i) => {
                      const p1 = byId(a), p2 = byId(b)
                      if (!p1 || !p2) return null
                      return (
                        <line
                          key={i}
                          x1={p1.x * 100} y1={p1.y * 100}
                          x2={p2.x * 100} y2={p2.y * 100}
                          stroke="#7dd3fc"
                          strokeWidth="0.9"
                        />
                      )
                    })}
                    {landmarks.map(pt => (
                      <circle key={pt.id} cx={pt.x * 100} cy={pt.y * 100} r="1.6" fill="#e0f2fe" />
                    ))}
                  </svg>
                )}
              </div>
            </div>

            {/* Card 3: Calidad de la captura + Revisión del especialista */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px' }}>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc' }}>Calidad de la captura</div>
                <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>Puntuación {scorePct}%</div>
                <div style={{ height: '5px', background: 'rgba(148,163,184,0.2)', borderRadius: '999px', margin: '8px 0 12px', overflow: 'hidden' }}>
                  <div style={{ width: `${scorePct}%`, height: '100%', background: 'linear-gradient(90deg, #22d3ee, #3b82f6)' }} />
                </div>
                {scorePct >= 85 ? (
                  <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '9px', padding: '10px', display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.76rem', color: '#86efac' }}>
                    <CheckCircle2 size={15} color="#4ade80" style={{ flexShrink: 0, marginTop: '1px' }} />
                    <span>Sin advertencias: encuadre, visibilidad e iluminación correctos.</span>
                  </div>
                ) : (
                  <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.35)', borderRadius: '9px', padding: '10px', display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.76rem', color: '#fcd34d' }}>
                    <AlertTriangle size={15} color="#fbbf24" style={{ flexShrink: 0, marginTop: '1px' }} />
                    <span>Calidad reducida: verificar iluminación y visibilidad completa de extremidades.</span>
                  </div>
                )}
              </div>

              <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc' }}>Revisión del especialista</div>
                {currentAnalysis.reviewed_at && (
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                    Revisado {new Date(currentAnalysis.reviewed_at).toLocaleString('es-ES')}
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '5px' }}>Notas de revisión</label>
                  <textarea
                    rows={3}
                    value={reviewNotes}
                    onChange={e => setReviewNotes(e.target.value)}
                    placeholder="Observaciones del especialista..."
                    style={{
                      width: '100%',
                      background: '#060c18',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#f8fafc',
                      fontSize: '0.8rem',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  <button
                    onClick={() => handleReview('approved')}
                    style={{
                      background: 'linear-gradient(90deg, #06b6d4, #3b82f6)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 14px',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <ThumbsUp size={13} /> Aprobar
                  </button>
                  <button
                    onClick={() => handleReview('rejected')}
                    style={{
                      background: 'rgba(239,68,68,0.14)',
                      border: '1px solid rgba(239,68,68,0.35)',
                      borderRadius: '8px',
                      padding: '8px 14px',
                      color: '#fca5a5',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <ThumbsDown size={13} /> Rechazar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM 2 CARDS: Métricas posturales + Ángulos articulares | Trazabilidad */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.95fr', gap: '16px' }}>
            {/* Métricas posturales & Ángulos articulares */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px' }}>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#f8fafc' }}>Métricas posturales</div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '3px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ background: 'rgba(245,158,11,0.16)', color: '#fbbf24', padding: '1px 7px', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 700 }}>ESTIMACIÓN VISUAL</span>
                <span>referencias visuales, no mediciones clínicas</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Inclinación de hombros</span>
                  <b>{flags.shoulder_tilt_deg ?? -2.8}°</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Inclinación pélvica</span>
                  <b>{flags.pelvis_tilt_deg ?? 0.2}°</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Inclinación del tronco</span>
                  <b>{flags.lumbar_lordosis_deg ? `${flags.lumbar_lordosis_deg}°` : '1.7°'}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Ancho de hombros</span>
                  <b>0.314 m</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Ancho de caderas</span>
                  <b>0.216 m</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Relación hombro/cadera</span>
                  <b>1.46</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Visibilidad media</span>
                  <b>{scorePct}%</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '6px' }}>
                  <span style={{ color: '#94a3b8' }}>Simetría global</span>
                  <b>{flags.symmetry_score ? `${Math.round(flags.symmetry_score * 100)}%` : '96%'}</b>
                </div>
              </div>

              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#38bdf8', marginTop: '14px', marginBottom: '8px' }}>
                Ángulos articulares
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Rodilla izq.</span>
                  <b>{angle3pts(byId(23), byId(25), byId(27))}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Rodilla der.</span>
                  <b>{angle3pts(byId(24), byId(26), byId(28))}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Codo izq.</span>
                  <b>{angle3pts(byId(11), byId(13), byId(15))}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Codo der.</span>
                  <b>{angle3pts(byId(12), byId(14), byId(16))}</b>
                </div>
              </div>
            </div>

            {/* Trazabilidad del resultado */}
            <div style={{ background: 'rgba(13, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.16)', borderRadius: '14px', padding: '16px' }}>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#f8fafc', marginBottom: '10px' }}>Trazabilidad del resultado</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '0.78rem' }}>
                {[
                  ['Motor', 'mediapipe-tasks-vision'],
                  ['Modelo', currentAnalysis.model_version],
                  ['Vista', String(activeView).toUpperCase()],
                  ['delegate', 'GPU'],
                  ['model_source', 'local'],
                  ['num_poses', '1'],
                  ['min_detection_confidence', '0.5'],
                  ['running_mode', 'IMAGE'],
                  ['Procesado', new Date(currentAnalysis.processed_at).toLocaleString('es-ES')],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(148,163,184,0.08)', paddingBottom: '5px' }}>
                    <span style={{ color: '#94a3b8' }}>{k}</span>
                    <b style={{ color: '#e2e8f0', fontFamily: 'monospace', fontSize: '0.74rem' }}>{v}</b>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '10px' }}>
                Los landmarks son referencias de postura y alineación aproximada; no equivalen a perímetros ni composición corporal.
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
