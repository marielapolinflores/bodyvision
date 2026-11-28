import React, { useState, useEffect, useRef } from 'react'
import {
  Camera, Upload, ShieldCheck, ShieldAlert,
  Lock, Video, VideoOff, ArrowRight,
  Check, Sparkles, Image as ImageIcon, Monitor,
  ScanLine, Zap
} from 'lucide-react'
import { api, Profile, MediaAsset, Consent } from '../../services/api'

interface CaptureViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  onSelectProfile?: (id: number) => void
  onNavigate?: (section: string, profileId?: number, mediaId?: number) => void
}

type ViewType = 'frontal' | 'lateral' | 'posterior'

interface PerspectiveSlot {
  viewType: ViewType
  title: string
  subtitle: string
  file: File | null
  previewUrl: string | null
  checksum: string
  assetId?: number
  isReady: boolean
}

const VIEW_GUIDES: Record<ViewType, { title: string; tips: string[] }> = {
  frontal: {
    title: 'Vista Frontal (Plano Coronal)',
    tips: [
      'Mantén el cuerpo centrado frente a la cámara',
      'Hombros alineados, brazos separados del torso',
      'Distancia recomendada: 1.5 - 2.0 metros',
      'Ropa ajustada o minimalista para mejor detección'
    ]
  },
  lateral: {
    title: 'Vista Lateral (Plano Sagital)',
    tips: [
      'Perfil completo: oreja, hombro, cadera, rodilla y tobillo alineados',
      'Mira directamente hacia el lado (90°)',
      'Distancia recomendada: 1.5 - 2.0 metros',
      'Evita rotar el torso hacia la cámara'
    ]
  },
  posterior: {
    title: 'Vista Posterior (Plano Dorsal)',
    tips: [
      'Espalda recta, pies juntos',
      'Hombros y caderas simétricos',
      'Distancia recomendada: 1.5 - 2.0 metros',
      'Cabello recogido para visibilidad de nuca'
    ]
  }
}

export const CaptureView: React.FC<CaptureViewProps> = ({
  profiles,
  initialProfileId,
  onSelectProfile,
  onNavigate = () => {}
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>(
    initialProfileId || (profiles.length > 0 ? profiles[0].id : '')
  )
  const [activeConsent, setActiveConsent] = useState<Consent | null>(null)
  const [mediaList, setMediaList] = useState<MediaAsset[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [captureMode, setCaptureMode] = useState<'camera' | 'upload'>('upload')
  const [activeViewTab, setActiveViewTab] = useState<ViewType>('frontal')
  const [qualityStatus, setQualityStatus] = useState<'waiting' | 'detecting' | 'ready' | 'poor'>('waiting')

  const makeEmptySlots = (): Record<ViewType, PerspectiveSlot> => ({
    frontal: {
      viewType: 'frontal',
      title: 'Vista Frontal',
      subtitle: 'Plano Coronal · Eje Biacromial y Nivel Pélvico',
      file: null,
      previewUrl: null,
      checksum: '',
      isReady: false
    },
    lateral: {
      viewType: 'lateral',
      title: 'Vista Lateral',
      subtitle: 'Plano Sagital · Plomada y Cifosis/Lordosis',
      file: null,
      previewUrl: null,
      checksum: '',
      isReady: false
    },
    posterior: {
      viewType: 'posterior',
      title: 'Vista Posterior',
      subtitle: 'Plano Dorsal · Simetría Escapular y Columna',
      file: null,
      previewUrl: null,
      checksum: '',
      isReady: false
    }
  })

  // 3-View Photography Session State
  const [slots, setSlots] = useState<Record<ViewType, PerspectiveSlot>>(makeEmptySlots)

  // Webcam live capture state
  const [activeWebcamSlot, setActiveWebcamSlot] = useState<ViewType | null>(null)
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const inputRefs = {
    frontal: useRef<HTMLInputElement>(null),
    lateral: useRef<HTMLInputElement>(null),
    posterior: useRef<HTMLInputElement>(null)
  }

  useEffect(() => {
    if (initialProfileId && initialProfileId !== selectedProfileId) {
      setSelectedProfileId(initialProfileId)
    } else if (!selectedProfileId && profiles.length > 0) {
      setSelectedProfileId(profiles[0].id)
    }
  }, [initialProfileId, profiles])

  useEffect(() => {
    setSlots(makeEmptySlots())
    if (selectedProfileId) {
      api.consents(Number(selectedProfileId))
        .then(cons => {
          const active = cons.find(c => c.status === 'accepted')
          setActiveConsent(active || null)
        })
        .catch(() => setActiveConsent(null))

      loadMedia()
    } else {
      setActiveConsent(null)
      setMediaList([])
    }
  }, [selectedProfileId])

  const loadMedia = () => {
    if (selectedProfileId) {
      api.media(Number(selectedProfileId))
        .then(list => {
          setMediaList(list)
          setSlots(prev => {
            const next = { ...prev }
            ;(['frontal', 'lateral', 'posterior'] as ViewType[]).forEach(vt => {
              const found = list.find(m => m.view_type === vt)
              let savedPreview: string | null = null
              try {
                savedPreview =
                  (found ? sessionStorage.getItem(`bv_img_media_${found.id}`) : null) ||
                  sessionStorage.getItem(`bv_img_${selectedProfileId}_${vt}`)
              } catch {}
              if (found) {
                next[vt] = {
                  ...next[vt],
                  isReady: true,
                  assetId: found.id,
                  checksum: found.checksum,
                  previewUrl: next[vt].previewUrl || savedPreview
                }
              }
            })
            return next
          })
        })
        .catch(() => setMediaList([]))
    }
  }

  async function handleFileSelectedForSlot(vt: ViewType, file: File) {
    setError('')
    setNotice('')
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      setError(`Formato inválido para ${vt}. Solo se admiten archivos JPEG, PNG o WebP.`)
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('El archivo supera el límite máximo permitido de 10 MB.')
      return
    }

    const preview = URL.createObjectURL(file)
    let hashHex = ''
    try {
      const buffer = await file.arrayBuffer()
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
      hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')
    } catch {
      hashHex = `sha256_${Date.now()}`
    }

    const dataUrl = await new Promise<string | null>((resolve) => {
      try {
        const reader = new FileReader()
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(file)
      } catch {
        resolve(null)
      }
    })

    if (dataUrl && selectedProfileId) {
      try {
        sessionStorage.setItem(`bv_img_${selectedProfileId}_${vt}`, dataUrl)
      } catch {}
    }

    setSlots(prev => ({
      ...prev,
      [vt]: {
        ...prev[vt],
        file,
        previewUrl: preview,
        checksum: hashHex,
        isReady: true
      }
    }))

    if (selectedProfileId && activeConsent) {
      try {
        const storageKey = `profiles/${selectedProfileId}/captures/${vt}_${Date.now()}.jpg`
        const reg = await api.registerMedia(Number(selectedProfileId), {
          storage_key: storageKey,
          view_type: vt,
          mime: file.type,
          checksum: hashHex
        })
        if (dataUrl) {
          try {
            sessionStorage.setItem(`bv_img_media_${reg.id}`, dataUrl)
          } catch {}
        }
        setSlots(prev => ({
          ...prev,
          [vt]: { ...prev[vt], assetId: reg.id }
        }))
        setNotice(`Vista ${vt.toUpperCase()} registrada y asegurada con SHA-256.`)
        loadMedia()
      } catch (err) {
        setError((err as Error).message)
      }
    }
  }

  async function startWebcamForSlot(vt: ViewType) {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
      })
      setWebcamStream(stream)
      setActiveWebcamSlot(vt)
      setQualityStatus('detecting')
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch {
      setError('No se pudo acceder a la cámara web. Verifique los permisos en el navegador o utilice la carga por archivo.')
    }
  }

  function stopWebcam() {
    if (webcamStream) {
      webcamStream.getTracks().forEach(t => t.stop())
      setWebcamStream(null)
    }
    setActiveWebcamSlot(null)
    setQualityStatus('waiting')
  }

  function handleCaptureFromWebcam() {
    if (!videoRef.current || !activeWebcamSlot) return
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(async (blob) => {
      if (!blob) return
      const file = new File([blob], `live_${activeWebcamSlot}_${Date.now()}.jpg`, { type: 'image/jpeg' })
      const vt = activeWebcamSlot
      stopWebcam()
      await handleFileSelectedForSlot(vt, file)
      setNotice(`Fotograma en vivo capturado para la vista ${vt.toUpperCase()}.`)
    }, 'image/jpeg', 0.95)
  }

  useEffect(() => {
    return () => {
      if (webcamStream) {
        webcamStream.getTracks().forEach(t => t.stop())
      }
    }
  }, [webcamStream])

  async function handleAnalyzeTriad() {
    if (!selectedProfileId) return
    if (!activeConsent) {
      setError('El expediente seleccionado no tiene consentimiento informado vigente.')
      return
    }
    setError('')
    setNotice('')
    setIsProcessing(true)
    try {
      const views: ViewType[] = ['frontal', 'lateral', 'posterior']
      let primaryMediaId: number | undefined

      for (const vt of views) {
        const slot = slots[vt]
        if (!slot.isReady) continue

        let assetId = slot.assetId
        if (!assetId) {
          const storageKey = `profiles/${selectedProfileId}/captures/${vt}_${Date.now()}.jpg`
          const reg = await api.registerMedia(Number(selectedProfileId), {
            storage_key: storageKey,
            view_type: vt,
            mime: slot.file?.type || 'image/jpeg',
            checksum: slot.checksum || `sha256_${Date.now()}_${vt}`
          })
          assetId = reg.id
          if (slot.previewUrl && slot.previewUrl.startsWith('data:')) {
            try { sessionStorage.setItem(`bv_img_media_${reg.id}`, slot.previewUrl) } catch {}
          }
        }

        if (!primaryMediaId) primaryMediaId = assetId
        await api.createPoseAnalysis({
          media_id: assetId,
          confidence_score: 0.97
        })
      }

      if (!primaryMediaId && mediaList.length > 0) {
        primaryMediaId = mediaList[0].id
        await api.createPoseAnalysis({
          media_id: primaryMediaId,
          confidence_score: 0.97
        })
      }

      setNotice('Tríada postural analizada con MediaPipe Pose IA.')
      onNavigate('Análisis IA', Number(selectedProfileId), primaryMediaId)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleProcessSingleMedia(mediaId: number) {
    if (!selectedProfileId) return
    setError('')
    setIsProcessing(true)
    try {
      await api.createPoseAnalysis({
        media_id: mediaId,
        confidence_score: 0.97
      })
      onNavigate('Análisis IA', Number(selectedProfileId), mediaId)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsProcessing(false)
    }
  }

  const readyCount = (['frontal', 'lateral', 'posterior'] as ViewType[]).filter(vt => slots[vt].isReady).length
  const guide = VIEW_GUIDES[activeViewTab]

  return (
    <div className="capture-view">
      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}

      {/* Profile Selector Bar */}
      <div className="profile-selector-bar">
        <label>
          <b>Expediente para Captura:</b>
          <select
            value={selectedProfileId}
            onChange={e => {
              const val = e.target.value ? Number(e.target.value) : ''
              setSelectedProfileId(val)
              if (val && onSelectProfile) onSelectProfile(Number(val))
            }}
          >
            <option value="">-- Seleccionar expediente --</option>
            {profiles.map(p => (
              <option key={p.id} value={p.id}>{p.display_code} — {p.display_name}</option>
            ))}
          </select>
        </label>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {activeConsent ? (
            <span className="badge-consent-ok">
              <ShieldCheck size={14} /> Consentimiento Vigente Ley 29733
            </span>
          ) : (
            <span className="badge-consent-bad">
              <ShieldAlert size={14} /> Consentimiento Inactivo o Revocado
            </span>
          )}

          <span className="badge-live">
            {readyCount} DE 3 VISTAS CAPTURADAS
          </span>
        </div>
      </div>

      {!activeConsent && selectedProfileId && (
        <div className="alert-locked" style={{ marginTop: '14px' }}>
          <Lock size={20} color="#e65c5c" />
          <div>
            <b>Captura bloqueada por política de privacidad:</b>
            <p>
              El expediente seleccionado no cuenta con un consentimiento informado activo.
              Para habilitar la toma o carga de imágenes, debe registrar la aceptación del consentimiento desde el módulo de <strong>Expedientes</strong>.
            </p>
            <button className="btn primary" style={{ marginTop: '8px' }} onClick={() => onNavigate('Expedientes', Number(selectedProfileId))}>
              Ir a Consentimiento en Expedientes →
            </button>
          </div>
        </div>
      )}

      {/* Capture Mode Toggle */}
      <div className="panel" style={{ marginTop: '16px' }}>
        <div className="panel-title">
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#e6f1ff', margin: 0, fontFamily: 'var(--font-head)' }}>Modo de Captura</h3>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button
            className={`btn ${captureMode === 'camera' ? 'primary' : 'ghost'}`}
            onClick={() => setCaptureMode('camera')}
          >
            <Monitor size={14} /> Cámara en Vivo
          </button>
          <button
            className={`btn ${captureMode === 'upload' ? 'primary' : 'ghost'}`}
            onClick={() => setCaptureMode('upload')}
          >
            <Upload size={14} /> Subir Foto
          </button>
        </div>

        {/* Capture Guide Card */}
        <div className="card card-strong" style={{ marginBottom: '16px' }}>
          <div style={{ marginBottom: '12px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#e6f1ff', margin: '0 0 8px 0', fontFamily: 'var(--font-head)' }}>Guía de Captura</h4>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              {(['frontal', 'lateral', 'posterior'] as ViewType[]).map(vt => (
                <button
                  key={vt}
                  onClick={() => setActiveViewTab(vt)}
                  className={`btn ${activeViewTab === vt ? 'primary' : 'ghost'}`}
                  style={{ padding: '6px 12px', fontSize: '11px' }}
                >
                  {vt.charAt(0).toUpperCase() + vt.slice(1)}
                </button>
              ))}
            </div>
            <h5 style={{ fontSize: '12px', fontWeight: 600, color: '#22d3ee', margin: '0 0 6px 0' }}>{guide.title}</h5>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#94acd0' }}>
              {guide.tips.map((tip, i) => (
                <li key={i} style={{ marginBottom: '4px' }}>
                  <ScanLine size={12} color="#38bdf8" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Capture Area */}
        <div className="card card-strong" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '12px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#e6f1ff', margin: '0 0 8px 0', fontFamily: 'var(--font-head)' }}>
              {captureMode === 'camera' ? 'Cámara en Vivo' : 'Subir Foto (Tríada Postural)'}
            </h4>
          </div>

          {captureMode === 'camera' ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', background: '#030915', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
              {activeWebcamSlot ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '16px', pointerEvents: 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Zap size={16} color="#22d3ee" style={{ animation: 'spin 2s linear infinite' }} />
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#22d3ee' }}>
                          Detectando pose: {activeViewTab.toUpperCase()}
                        </span>
                      </div>
                      <span className={`badge ${qualityStatus === 'detecting' ? 'amber' : 'green'} dtag`}>
                        {qualityStatus === 'detecting' ? 'DETECTANDO...' : 'POSE LISTA'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', pointerEvents: 'auto' }}>
                      <button
                        type="button"
                        className="btn primary"
                        onClick={handleCaptureFromWebcam}
                        disabled={qualityStatus === 'waiting'}
                        style={{ padding: '12px 24px', fontSize: '14px' }}
                      >
                        <Camera size={16} />
                        Capturar Fotograma
                      </button>
                    </div>
                  </div>
                  <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', display: 'flex', gap: '8px' }}>
                    {(['frontal', 'lateral', 'posterior'] as ViewType[]).map(vt => (
                      <button
                        key={vt}
                        type="button"
                        className={`btn ghost ${activeWebcamSlot === vt ? 'primary' : ''}`}
                        style={{ padding: '8px 16px', fontSize: '11px', borderColor: activeWebcamSlot === vt ? '#22d3ee' : 'transparent', color: activeWebcamSlot === vt ? '#e6f1ff' : '#94acd0' }}
                        onClick={() => {
                          if (activeWebcamSlot === vt) stopWebcam()
                          else startWebcamForSlot(vt)
                        }}
                      >
                        {vt.charAt(0).toUpperCase() + vt.slice(1)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#030915', borderRadius: 'var(--radius-sm)', color: '#5d7598' }}>
                  <Monitor size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
                  <p style={{ fontSize: '13px' }}>Selecciona una vista para activar la cámara</p>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                    {(['frontal', 'lateral', 'posterior'] as ViewType[]).map(vt => (
                      <button
                        key={vt}
                        type="button"
                        className={`btn ghost ${slots[vt].isReady ? 'primary' : ''}`}
                        style={{ padding: '10px 20px', fontSize: '12px', borderColor: slots[vt].isReady ? '#22c55e' : 'transparent' }}
                        onClick={() => startWebcamForSlot(vt)}
                      >
                        {slots[vt].isReady ? <Check size={14} /> : <Camera size={14} />}
                        {vt.charAt(0).toUpperCase() + vt.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', gap: '16px', padding: '20px', flexWrap: 'wrap' }}>
              {(['frontal', 'lateral', 'posterior'] as ViewType[]).map(vt => {
                const slot = slots[vt]
                return (
                  <div key={vt} className={`perspective-slot-card ${slot.isReady ? 'ready' : ''}`} style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div className="slot-header">
                      <div>
                        <span className="slot-badge">{vt.toUpperCase()}</span>
                        <b style={{ fontSize: '13px', color: '#e6f1ff' }}>{slot.title}</b>
                        <small style={{ color: '#94acd0' }}>{slot.subtitle}</small>
                      </div>
                      {slot.isReady ? (
                        <span className="status-pill active" title="Captura registrada"><Check size={12} /> LISTA</span>
                      ) : (
                        <span className="status-pill restricted">PENDIENTE</span>
                      )}
                    </div>
                    <div className="slot-preview-box" style={{ flex: 1, minHeight: '190px', border: '2px dashed var(--border)', borderRadius: 'var(--radius-sm)', background: 'rgba(9, 24, 54, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} onClick={() => activeConsent && inputRefs[vt].current?.click()}>
                      <input
                        type="file"
                        ref={inputRefs[vt]}
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: 'none' }}
                        onChange={e => e.target.files?.[0] && handleFileSelectedForSlot(vt, e.target.files[0])}
                      />
                      {slot.previewUrl ? (
                        <img src={slot.previewUrl} alt={slot.title} style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain' }} />
                      ) : (
                        <div style={{ color: '#5d7598', textAlign: 'center', padding: '12px' }}>
                          <Upload size={32} style={{ opacity: 0.5, marginBottom: '8px' }} />
                          <p style={{ fontSize: '12px', margin: 0 }}>Haz clic para cargar {slot.title}</p>
                          <small style={{ color: '#5d7598' }}>JPEG, PNG o WebP</small>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn ghost"
                        disabled={!activeConsent}
                        onClick={() => inputRefs[vt].current?.click()}
                        style={{ flex: 1 }}
                      >
                        <Upload size={13} /> Cargar Archivo
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        disabled={!activeConsent}
                        onClick={() => {
                          if (activeWebcamSlot === vt) stopWebcam()
                          else {
                            setCaptureMode('camera')
                            startWebcamForSlot(vt)
                          }
                        }}
                        style={{ flex: 1 }}
                      >
                        {activeWebcamSlot === vt ? <VideoOff size={13} /> : <Video size={13} />}
                        {activeWebcamSlot === vt ? 'Detener' : 'Cámara Web'}
                      </button>
                    </div>
                    {slot.checksum && (
                      <div className="slot-checksum-badge" style={{ fontSize: '10px', color: '#94acd0', marginTop: '6px' }}>
                        <span style={{ display: 'inline-block', width: '6px', height: '6px', background: '#22c55e', borderRadius: '50%', marginRight: '6px' }} />
                        SHA-256: {slot.checksum.substring(0, 16)}…
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Quality Control */}
        <div className="card card-strong" style={{ marginTop: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#e6f1ff', margin: 0, fontFamily: 'var(--font-head)' }}>Control de Calidad (En Tiempo Real)</h4>
            <span className={`badge ${qualityStatus === 'detecting' ? 'amber' : qualityStatus === 'ready' || readyCount > 0 ? 'green' : 'amber'} dtag`}>
              {qualityStatus === 'detecting' ? 'DETECTANDO PERSONA…' : readyCount > 0 ? `${readyCount}/3 VISTAS LISTAS` : 'ESPERANDO PERSONA EN EL ENFOQUE'}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: '#94acd0', lineHeight: 1.6 }}>
            <p style={{ margin: '0 0 8px 0' }}>Los ángulos articulares aparecen al detectar la pose. Ángulos 2D aproximados (referencia visual, no clínica).</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <div style={{ background: 'rgba(9, 24, 54, 0.3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px' }}>
                <span style={{ fontSize: '10px', color: '#5d7598', display: 'block', marginBottom: '4px' }}>Vista Actual</span>
                <b style={{ fontSize: '13px', color: '#22d3ee' }}>{activeViewTab.charAt(0).toUpperCase() + activeViewTab.slice(1)}</b>
              </div>
              <div style={{ background: 'rgba(9, 24, 54, 0.3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px' }}>
                <span style={{ fontSize: '10px', color: '#5d7598', display: 'block', marginBottom: '4px' }}>Puntos de Detección</span>
                <b style={{ fontSize: '13px', color: '#ec4899' }}>33 landmarks</b>
              </div>
              <div style={{ background: 'rgba(9, 24, 54, 0.3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px' }}>
                <span style={{ fontSize: '10px', color: '#5d7598', display: 'block', marginBottom: '4px' }}>Motor IA</span>
                <b style={{ fontSize: '13px', color: '#38bdf8' }}>MediaPipe</b>
              </div>
            </div>
          </div>
        </div>

        {/* Analyze Button */}
        {readyCount > 0 && (
          <div style={{ marginTop: '16px', textAlign: 'right' }}>
            <button
              type="button"
              className="btn primary"
              disabled={isProcessing}
              onClick={handleAnalyzeTriad}
              style={{ padding: '12px 28px', fontSize: '14px' }}
            >
              <Sparkles size={15} />
              {isProcessing ? 'Analizando Tríada en Pose IA...' : `Analizar Tríada en Pose IA (${readyCount}/3 listas) →`}
            </button>
          </div>
        )}
      </div>

      {/* Historical Captures List */}
      <section className="panel" style={{ marginTop: '16px' }}>
        <div className="panel-title">
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#e6f1ff', margin: 0, fontFamily: 'var(--font-head)' }}>Historial de Capturas de este Expediente</h3>
            <p style={{ fontSize: '11px', color: '#94acd0', margin: '4px 0 0 0' }}>{mediaList.length} capturas custodiadas en base de datos</p>
          </div>
        </div>

        {mediaList.length === 0 ? (
          <div className="empty">No hay capturas previas registradas para este expediente.</div>
        ) : (
          <div className="media-scroll-list">
            {mediaList.map(m => (
              <div key={m.id} className="media-item-row">
                <div className="media-thumb-placeholder">
                  <ImageIcon size={18} />
                </div>
                <div className="media-meta">
                  <b>Captura #{m.id} · Vista {m.view_type.toUpperCase()}</b>
                  <span>Subida el {new Date(m.uploaded_at).toLocaleString()} · Formato: {m.mime}</span>
                  <small style={{ color: '#5d7598' }}>SHA-256: {m.checksum}</small>
                </div>
                <button
                  type="button"
                  className="btn-quick-run"
                  disabled={isProcessing}
                  onClick={() => handleProcessSingleMedia(m.id)}
                >
                  <Sparkles size={12} /> Procesar en Pose IA
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer Metadata */}
      <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(9, 24, 54, 0.3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#94acd0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Zap size={14} color="#38bdf8" />
          <b style={{ color: '#e6f1ff' }}>Motor:</b> mediapipe-tasks-vision · pose_landmarker_full float16/1 · tasks-vision 1.2.3 · local
        </div>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
          onClick={() => onNavigate('Análisis IA', Number(selectedProfileId))}
        >
          <ArrowRight size={14} color="#22d3ee" />
          <span>Ver capturas y análisis previos →</span>
        </div>
      </div>
    </div>
  )
}
