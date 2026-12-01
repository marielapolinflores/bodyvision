import React, { useState, useEffect, useMemo } from 'react'
import {
  FileText, Download, Printer, CheckCircle2, Eye, Plus
} from 'lucide-react'
import {
  api, Profile, Measurement, Consent, PoseAnalysis, Report, Simulation
} from '../../services/api'

interface ReportsViewProps {
  profiles: Profile[]
  initialProfileId?: number | null
  onSelectProfile?: (id: number) => void
}

const PLATFORM_VERSION = 'BODYVISION AI 1.0.0'
const RESPONSABLE = 'especialista@bodyvision.ai'

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const fmtDate = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().slice(0, 10)
}

const fmtDateTime = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
}

const normalize = (s: string): string => s.toLowerCase().trim()

interface ReportData {
  profile: Profile
  title: string
  period: string
  measurements: Measurement[]
  analyses: PoseAnalysis[]
  simulations: Simulation[]
  consents: Consent[]
  includeAI: boolean
  includeConsent: boolean
  generatedAt: string
}

const isWeight = (m: Measurement) => normalize(m.metric).includes('peso')
const isHeight = (m: Measurement) => normalize(m.metric).includes('estatura')

function buildReportBody(data: ReportData): string {
  const {
    profile, title, period, measurements, analyses, simulations,
    consents, includeAI, includeConsent, generatedAt
  } = data

  const sortedMeasurements = [...measurements].sort(
    (a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime()
  )
  const latestWeight = [...sortedMeasurements].reverse().find(isWeight)
  const latestHeight = [...sortedMeasurements].reverse().find(isHeight)
  const weightVal = latestWeight?.value ?? null
  const heightVal = latestHeight?.value ?? null
  const bmi = weightVal && heightVal && heightVal > 0
    ? (weightVal / ((heightVal / 100) ** 2)).toFixed(1)
    : null

  const activeConsent = consents.find(c => c.status === 'accepted')
  const approvedAnalyses = analyses.filter(a => a.status === 'approved')
  const sexLabel = profile.sex === 'F' ? 'Femenino' : profile.sex === 'M' ? 'Masculino' : (profile.sex || '—')

  const rows: string[] = []

  // 1. Identificación
  rows.push(`
    <div class="report-section">
      <h4>1. Identificación</h4>
      <table class="report-table">
        <thead><tr><th>Código de expediente</th><th>Sexo</th><th>Periodo</th><th>Estado</th></tr></thead>
        <tbody><tr>
          <td><code>${escapeHtml(profile.display_code)}</code></td>
          <td>${escapeHtml(sexLabel)}</td>
          <td>${escapeHtml(period)}</td>
          <td>${escapeHtml(profile.status)}</td>
        </tr></tbody>
      </table>
      <p class="report-empty">Se minimizan datos personales: el reporte identifica el expediente por código.</p>
    </div>`)

  // 2. Resumen
  const summaryRows = [
    `<tr><td>Peso corporal</td><td>${weightVal != null ? escapeHtml(weightVal) + ' kg' : '—'}</td><td>${fmtDate(latestWeight?.measured_at)}</td><td>${escapeHtml(latestWeight?.method || '—')}</td></tr>`,
    `<tr><td>Estatura</td><td>${heightVal != null ? escapeHtml(heightVal) + ' cm' : '—'}</td><td>${fmtDate(latestHeight?.measured_at)}</td><td>${escapeHtml(latestHeight?.method || '—')}</td></tr>`,
    `<tr><td>IMC (calculado)</td><td>${bmi ? escapeHtml(bmi) + ' kg/m²' : '—'}</td><td>derivado</td><td>peso / estatura²</td></tr>`,
  ].join('')
  rows.push(`
    <div class="report-section">
      <h4>2. Resumen</h4>
      <table class="report-table">
        <thead><tr><th>Indicador</th><th>Valor</th><th>Fecha</th><th>Método</th></tr></thead>
        <tbody>${summaryRows}</tbody>
      </table>
      <p class="report-empty">Análisis de pose en el periodo: ${analyses.length} (revisados y aprobados: ${approvedAnalyses.length}).</p>
    </div>`)

  // 3. Mediciones
  const measRows = sortedMeasurements.length === 0
    ? '<tr><td colspan="6">— Sin mediciones —</td></tr>'
    : sortedMeasurements.map(m => `
        <tr>
          <td>${fmtDate(m.measured_at)}</td>
          <td>${escapeHtml(m.metric)}</td>
          <td>${escapeHtml(m.value)} ${escapeHtml(m.unit)}</td>
          <td>${escapeHtml(m.method)}</td>
          <td>${m.is_correction ? 'Corrección' : 'Registrado por profesional'}</td>
          <td>Activa</td>
        </tr>`).join('')
  rows.push(`
    <div class="report-section">
      <h4>3. Mediciones</h4>
      <table class="report-table">
        <thead><tr><th>Fecha</th><th>Métrica</th><th>Valor</th><th>Método</th><th>Tipo</th><th>Estado</th></tr></thead>
        <tbody>${measRows}</tbody>
      </table>
    </div>`)

  // 4. Análisis visual (ESTIMACIÓN)
  const analysisRows = !includeAI || analyses.length === 0
    ? '<tr><td colspan="5">— Sin análisis —</td></tr>'
    : analyses.map(a => `
        <tr>
          <td>${fmtDate(a.processed_at)}</td>
          <td>${escapeHtml(a.model_version || '—')}</td>
          <td>${escapeHtml(a.status || '—')}</td>
          <td>${a.confidence_score != null ? (a.confidence_score * 100).toFixed(1) + '%' : '—'}</td>
          <td>${escapeHtml(a.quality_flags || '—')}</td>
        </tr>`).join('')
  rows.push(`
    <div class="report-section">
      <h4>4. Análisis visual (ESTIMACIÓN)</h4>
      <table class="report-table">
        <thead><tr><th>Fecha</th><th>Motor / versión</th><th>Estado</th><th>Calidad</th><th>Advertencias</th></tr></thead>
        <tbody>${analysisRows}</tbody>
      </table>
    </div>`)

  // 5. Visualización 3D
  rows.push(`
    <div class="report-section">
      <h4>5. Visualización 3D (RECONSTRUCCIÓN APROXIMADA)</h4>
      <p class="report-note">
        Activo: atlas anatómico de 7 capas (piel, músculos, órganos, arterias, venas, nervios y huesos;
        2.198 estructuras) derivado de Z-Anatomy / BodyParts3D (CC BY-SA 4.0) vía el repositorio
        3d-human-body-anatomy. Motor de morfología: bodyvision-morph 1.0.0 (deformación paramétrica por
        sexo, estatura e IMC). Carácter aproximado.
      </p>
    </div>`)

  // 6. Comparaciones
  const groups = new Map<string, Measurement[]>()
  sortedMeasurements.forEach(m => {
    const key = m.metric
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(m)
  })
  const comparable = [...groups.entries()].filter(([, arr]) => arr.length >= 2)
  const compRows = comparable.length === 0
    ? '<tr><td colspan="5">Registros insuficientes — — — —</td></tr>'
    : comparable.map(([metric, arr]) => {
        const first = arr[0]
        const last = arr[arr.length - 1]
        const compatible = first.unit === last.unit
        const change = compatible ? (last.value - first.value) : null
        const changeStr = change == null ? '—' : (change > 0 ? '+' : '') + change.toFixed(1) + ' ' + last.unit
        return `<tr><td>${escapeHtml(metric)}</td><td>${escapeHtml(first.value)} ${escapeHtml(first.unit)}</td><td>${escapeHtml(last.value)} ${escapeHtml(last.unit)}</td><td>${changeStr}</td><td>${arr.length}</td></tr>`
      }).join('')
  rows.push(`
    <div class="report-section">
      <h4>6. Comparaciones</h4>
      <table class="report-table">
        <thead><tr><th>Métrica</th><th>Primer valor</th><th>Último valor</th><th>Cambio</th><th>Registros</th></tr></thead>
        <tbody>${compRows}</tbody>
      </table>
      <p class="report-empty">Método: diferencia entre el primer y el último registro activo del periodo con unidades compatibles.</p>
    </div>`)

  // 7. Simulaciones
  const simRows = simulations.length === 0
    ? '<tr><td colspan="5">— Sin simulaciones —</td></tr>'
    : simulations.map(s => `
        <tr>
          <td>${fmtDate(s.created_at)}</td>
          <td>${escapeHtml(s.title)}</td>
          <td><code>${escapeHtml(s.params_json)}</code></td>
          <td>${escapeHtml(s.status)}</td>
          <td>${escapeHtml(s.engine_version || '—')}</td>
        </tr>`).join('')
  rows.push(`
    <div class="report-section">
      <h4>7. Simulaciones (SIMULACIÓN — hipotético)</h4>
      <table class="report-table">
        <thead><tr><th>Fecha</th><th>Título</th><th>Parámetros</th><th>Resultado</th><th>Motor</th></tr></thead>
        <tbody>${simRows}</tbody>
      </table>
    </div>`)

  // 8. Limitaciones
  rows.push(`
    <div class="report-section">
      <h4>8. Limitaciones</h4>
      <ul class="report-limitations">
        <li>BODYVISION AI no es un dispositivo médico ni una herramienta diagnóstica.</li>
        <li>Los landmarks de pose son estimaciones visuales: no equivalen a perímetros, composición corporal ni mediciones clínicas.</li>
        <li>La visualización 3D es una reconstrucción aproximada sobre un activo anatómico genérico (Z-Anatomy, CC BY-SA 4.0).</li>
        <li>Las simulaciones son escenarios hipotéticos ilustrativos y nunca modifican las mediciones observadas.</li>
        <li>Los periodos sin registros se indican como faltantes; no se interpolan valores.</li>
      </ul>
    </div>`)

  // 9. Trazabilidad
  rows.push(`
    <div class="report-section">
      <h4>9. Trazabilidad</h4>
      <table class="report-table">
        <thead><tr><th>Generado</th><th>Responsable</th><th>Registros incluidos</th><th>Versión plataforma</th></tr></thead>
        <tbody><tr>
          <td>${escapeHtml(generatedAt)}</td>
          <td>${escapeHtml(RESPONSABLE)}</td>
          <td>${measurements.length}</td>
          <td>${escapeHtml(PLATFORM_VERSION)}</td>
        </tr></tbody>
      </table>
      ${includeConsent ? `<p class="report-empty">Consentimiento informado: ${activeConsent ? 'VIGENTE (' + escapeHtml(activeConsent.version) + ')' : 'NO REGISTRADO'}.</p>` : ''}
    </div>`)

  return `
    <div class="report-header">
      <div>
        <span class="report-brand">BODYVISION AI · Reporte trazable</span>
        <h2>${escapeHtml(title)}</h2>
        <span class="report-period">Análisis · Simulación · Transformación — documento generado automáticamente</span>
      </div>
      <div class="report-meta-box">
        <div><b>CÓDIGO:</b> <code>${escapeHtml(profile.display_code)}</code></div>
        <div><b>FECHA:</b> ${fmtDate(generatedAt)}</div>
      </div>
    </div>
    <hr class="report-divider" />
    ${rows.join('')}
    <div class="report-footer-disclaimer">
      <b>DOCUMENTO NO CLÍNICO</b>
      <p>Datos observados, estimados, reconstruidos y simulados rotulados por separado. BODYVISION AI no constituye diagnóstico médico ni sustituye el criterio de profesionales sanitarios colegiados.</p>
    </div>`
}

const REPORT_STANDALONE_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; color: #1a1a2e; font-family: 'Segoe UI', system-ui, sans-serif; }
  .report-paper { padding: 32px 40px; max-width: 900px; margin: 0 auto; }
  .report-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; }
  .report-brand { display: block; font-size: 10px; font-weight: 700; letter-spacing: 2px; color: #0ea5e9; text-transform: uppercase; margin-bottom: 6px; }
  .report-header h2 { margin: 0 0 4px 0; font-size: 18px; color: #0f172a; }
  .report-period { font-size: 10px; color: #64748b; font-weight: 600; }
  .report-meta-box { text-align: right; font-size: 11px; color: #475569; line-height: 1.8; }
  .report-meta-box code { background: #f1f5f9; padding: 1px 6px; border-radius: 4px; font-size: 11px; color: #0ea5e9; }
  .report-divider { border: none; border-top: 2px solid #e2e8f0; margin: 16px 0; }
  .report-section { margin-bottom: 14px; page-break-inside: avoid; }
  .report-section h4 { font-size: 12px; font-weight: 700; color: #0ea5e9; text-transform: uppercase; letter-spacing: .5px; margin: 0 0 8px 0; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0; }
  .report-table { width: 100%; border-collapse: collapse; font-size: 11px; color: #334155; }
  .report-table th { text-align: left; padding: 6px 8px; border-bottom: 2px solid #e2e8f0; font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; }
  .report-table td { padding: 6px 8px; border-bottom: 1px solid #f1f5f9; color: #0f172a; }
  .report-empty { font-size: 11px; color: #94a3b8; font-style: italic; margin: 6px 0; }
  .report-note { font-size: 11px; color: #334155; line-height: 1.6; margin: 6px 0; }
  .report-limitations { font-size: 11px; color: #334155; line-height: 1.6; margin: 6px 0; padding-left: 18px; }
  .report-footer-disclaimer { margin-top: 20px; padding: 12px 16px; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; font-size: 11px; color: #7c2d12; line-height: 1.6; }
  .report-footer-disclaimer b { display: block; color: #9a3412; margin-bottom: 4px; }
  @media print {
    @page { margin: 14mm; }
    body { background: #fff; }
    .report-paper { padding: 0; }
  }
`

export const ReportsView: React.FC<ReportsViewProps> = ({ profiles, initialProfileId, onSelectProfile }) => {
  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>(
    initialProfileId || (profiles.length > 0 ? profiles[0].id : '')
  )
  const [measurements, setMeasurements] = useState<Measurement[]>([])
  const [consents, setConsents] = useState<Consent[]>([])
  const [analyses, setAnalyses] = useState<PoseAnalysis[]>([])
  const [simulations, setSimulations] = useState<Simulation[]>([])
  const [savedReports, setSavedReports] = useState<Report[]>([])

  const [title, setTitle] = useState('Informe de Valoración Antropométrica y Simetría Corporal')
  const [period, setPeriod] = useState('Noviembre 2026 - Evaluación Periódica')
  const [includeAI, setIncludeAI] = useState(true)
  const [includeConsent, setIncludeConsent] = useState(true)
  const [isPreviewActive, setIsPreviewActive] = useState(false)
  const [generatedAt, setGeneratedAt] = useState<string>(new Date().toISOString())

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
    if (selectedProfileId) {
      const pid = Number(selectedProfileId)
      api.measurements(pid).then(setMeasurements).catch(() => setMeasurements([]))
      api.consents(pid).then(setConsents).catch(() => setConsents([]))
      api.analyses(pid).then(setAnalyses).catch(() => setAnalyses([]))
      api.simulations(pid).then(setSimulations).catch(() => setSimulations([]))
      api.reports(pid).then(setSavedReports).catch(() => setSavedReports([]))
    } else {
      setMeasurements([])
      setConsents([])
      setAnalyses([])
      setSimulations([])
      setSavedReports([])
    }
  }, [selectedProfileId])

  const selectedProfile = profiles.find(p => p.id === selectedProfileId)

  const reportData: ReportData | null = useMemo(() => {
    if (!selectedProfile) return null
    return {
      profile: selectedProfile,
      title,
      period,
      measurements,
      analyses,
      simulations,
      consents,
      includeAI,
      includeConsent,
      generatedAt,
    }
  }, [selectedProfile, title, period, measurements, analyses, simulations, consents, includeAI, includeConsent, generatedAt])

  const reportBodyHtml = useMemo(
    () => (reportData ? buildReportBody(reportData) : ''),
    [reportData]
  )

  async function handleGenerateReport(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProfileId) return
    setError('')
    const now = new Date().toISOString()
    setGeneratedAt(now)
    try {
      const summary = {
        measurements_count: measurements.length,
        analyses_count: analyses.length,
        simulations_count: simulations.length,
        has_active_consent: !!consents.find(c => c.status === 'accepted'),
        operator: RESPONSABLE,
      }
      await api.createReport(Number(selectedProfileId), {
        title,
        period,
        source_refs: `Profile:${selectedProfileId};Measurements:${measurements.length};Consent:${consents.find(c => c.status === 'accepted')?.id || 'none'}`,
        summary_json: JSON.stringify(summary),
      })
      setNotice('Informe generado y archivado con registro de procedencia.')
      setIsPreviewActive(true)
      api.reports(Number(selectedProfileId)).then(setSavedReports)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function handleDownloadPdf() {
    if (!reportData) return
    const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8" />
<title>${escapeHtml(title)} · ${escapeHtml(selectedProfile?.display_code || '')}</title>
<style>${REPORT_STANDALONE_CSS}</style></head>
<body><div class="report-paper">${reportBodyHtml}</div></body></html>`

    const win = window.open('', '_blank', 'width=900,height=1000')
    if (!win) {
      setError('Permite las ventanas emergentes para descargar el PDF.')
      return
    }
    win.document.open()
    win.document.write(html)
    win.document.close()
    win.focus()
    // Dar tiempo a que el documento se renderice antes de abrir el diálogo de impresión
    setTimeout(() => {
      win.print()
    }, 350)
  }

  return (
    <div className="reports-view">
      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="profile-selector-bar">
        <label>
          <b>Expediente para Informe:</b>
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
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="primary" onClick={() => setIsPreviewActive(!isPreviewActive)} disabled={!selectedProfileId}>
            <Eye size={14} /> {isPreviewActive ? 'Ocultar Vista Previa' : 'Previsualizar Documento'}
          </button>
          <button className="btn-preset" onClick={handleDownloadPdf} disabled={!selectedProfileId}>
            <Download size={14} /> Descargar PDF
          </button>
          <button className="btn-preset" onClick={handleDownloadPdf} disabled={!selectedProfileId}>
            <Printer size={14} /> Imprimir
          </button>
        </div>
      </div>

      <div className="grid-two" style={{ marginTop: '16px' }}>
        <section className="panel">
          <div className="panel-title">
            <div>
              <h3>Configuración de Informe Técnico</h3>
              <p>Defina parámetros, fuentes y cobertura del documento</p>
            </div>
            <FileText size={18} color="#45cbbd" />
          </div>

          <form onSubmit={handleGenerateReport} className="form">
            <label>
              Título del Documento
              <input required value={title} onChange={e => setTitle(e.target.value)} />
            </label>

            <label>
              Periodo de Evaluación
              <input required value={period} onChange={e => setPeriod(e.target.value)} />
            </label>

            <div className="checklist-group" style={{ marginTop: '10px' }}>
              <label className="checkbox-item">
                <input type="checkbox" checked={includeConsent} onChange={e => setIncludeConsent(e.target.checked)} />
                <div>
                  <b>Incluir Estado del Consentimiento Informado</b>
                  <span>Trazabilidad de aceptación según Ley 29733.</span>
                </div>
              </label>

              <label className="checkbox-item">
                <input type="checkbox" checked={includeAI} onChange={e => setIncludeAI(e.target.checked)} />
                <div>
                  <b>Incluir Análisis de Pose y Simetría IA</b>
                  <span>Métricas de alineación coronal y nivel de confianza.</span>
                </div>
              </label>
            </div>

            <button className="primary" type="submit" disabled={!selectedProfileId} style={{ marginTop: '14px' }}>
              <Plus size={15} /> Generar y Registrar Informe
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-title">
            <div>
              <h3>Informes Generados Previamente</h3>
              <p>{savedReports.length} documentos archivados</p>
            </div>
          </div>

          {savedReports.length === 0 ? (
            <div className="empty">No hay informes emitidos previamente para este expediente.</div>
          ) : (
            <div className="history-analysis-list">
              {savedReports.map(rep => (
                <div key={rep.id} className="history-analysis-card">
                  <FileText size={18} color="#45cbbd" />
                  <div style={{ flex: 1 }}>
                    <b>{rep.title}</b>
                    <span>Periodo: {rep.period} · {new Date(rep.generated_at).toLocaleString()}</span>
                  </div>
                  <button className="btn-icon-subtle" onClick={() => setIsPreviewActive(true)}>
                    <Eye size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedProfile && (isPreviewActive || savedReports.length > 0) && (
        <div className="report-paper-container" style={{ marginTop: '24px' }}>
          <div className="report-paper" dangerouslySetInnerHTML={{ __html: reportBodyHtml }} />
        </div>
      )}
    </div>
  )
}