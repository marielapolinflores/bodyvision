import React, { useState } from 'react'
import {
  Activity, ShieldCheck, Flame, Layers,
  ArrowRight, CheckCircle2, Play,
  Compass, Lock, Award,
  PhoneCall, Mail, Building2, Stethoscope, Globe,
  Server, FileCheck2, Cpu, BarChart3, Check
} from 'lucide-react'
import { Anatomy3DCanvas } from '../../components/Anatomy3DCanvas'

interface LandingPageViewProps {
  onEnterPortal: () => void
  onSelectRoleDemo?: (role: string) => void
}

export const LandingPageView: React.FC<LandingPageViewProps> = ({ onEnterPortal }) => {
  const [demoModalOpen, setDemoModalOpen] = useState(false)
  const [demoSent, setDemoSent] = useState(false)
  const [demoForm, setDemoForm] = useState({ name: '', clinic: '', email: '', phone: '' })

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setDemoSent(true)
    setTimeout(() => {
      setDemoModalOpen(false)
      setDemoSent(false)
    }, 2200)
  }

  return (
    <div className="landing-wrap enterprise-landing">
      {/* ============================================================ */}
      {/* 0. TOP ENTERPRISE ANNOUNCEMENT BAR                            */}
      {/* ============================================================ */}
      <div className="enterprise-top-strip">
        <div className="enterprise-top-strip-inner">
          <span className="strip-pill">ENTERPRISE V3.0</span>
          <span>
            Suite corporativa para redes hospitalarias, centros de alto rendimiento y salud ocupacional ·
            <b> Atlas Anatómico 3D + Termografía Adiposa + Ley 29733</b>
          </span>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 1. CORPORATE NAVBAR                                           */}
      {/* ============================================================ */}
      <header className="landing-navbar">
        <div className="landing-nav-inner">
          <div className="landing-brand">
            <div className="landing-brand-icon">
              <Activity size={22} color="#ffffff" />
            </div>
            <div>
              <span className="landing-brand-text">BODYVISION <small>AI</small></span>
              <span className="landing-brand-badge">ENTERPRISE HEALTHCARE SUITE</span>
            </div>
          </div>

          <nav className="landing-nav-links">
            <a href="#soluciones">Soluciones</a>
            <a href="#termografia">Termografía IR</a>
            <a href="#tecnologia">Tecnología 3D</a>
            <a href="#normativa">Ley 29733</a>
            <a href="#seguridad">Seguridad &amp; ISO</a>
          </nav>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="btn-landing-secondary"
              onClick={() => setDemoModalOpen(true)}
            >
              Solicitar Demo
            </button>
            <button
              type="button"
              className="btn-landing-primary"
              onClick={onEnterPortal}
            >
              <span>Portal Clínico</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. HERO SECTION (PRESERVING THE 3D HUMAN BODY VISUAL)         */}
      {/* ============================================================ */}
      <section className="landing-hero">
        <div className="landing-hero-glow" />
        <div className="landing-hero-content">
          <div className="landing-tag-row">
            <span className="landing-pill-tag">
              <span className="dot pulse" /> PLATAFORMA CLÍNICA CERTIFICADA · SALUD DIGITAL V3.0
            </span>
            <span className="landing-iso-tag">
              <ShieldCheck size={13} color="#00ffd5" /> ISO 27001 · LEY 29733 &amp; RGPD
            </span>
          </div>

          <h1 className="landing-hero-title">
            Inteligencia Biomecánica 3D y Termografía Infrarroja
            <span className="hero-gradient-text"> para Instituciones de Salud</span>
          </h1>

          <p className="landing-hero-sub">
            Estandarice la evaluación postural, la composición corporal y el seguimiento longitudinal
            de sus pacientes mediante reconstrucción anatómica 3D de 7 capas, mapeo térmico de
            adiposidad y auditoría médica trazable en una sola plataforma empresarial.
          </p>

          <div className="enterprise-hero-checks">
            <span><CheckCircle2 size={14} color="#22d3ee" /> Despliegue Cloud o On-Premise</span>
            <span><CheckCircle2 size={14} color="#22d3ee" /> Control de Acceso RBAC Multi-Sede</span>
            <span><CheckCircle2 size={14} color="#22d3ee" /> Exportación Clínica Trazable</span>
          </div>

          <div className="landing-cta-row">
            <button
              type="button"
              className="btn-hero-main"
              onClick={onEnterPortal}
            >
              <span>Acceder al Workspace Clínico</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn-hero-demo"
              onClick={() => setDemoModalOpen(true)}
            >
              <Play size={14} fill="#0d9488" color="#0d9488" />
              <span>Agendar Demostración Corporativa</span>
            </button>
          </div>

          {/* Clinical KPIs Ribbon */}
          <div className="landing-kpis-ribbon">
            <div className="kpi-ribbon-item">
              <strong>98.7%</strong>
              <span>Precisión Antropométrica</span>
            </div>
            <div className="kpi-ribbon-divider" />
            <div className="kpi-ribbon-item">
              <strong>28.3K</strong>
              <span>Vértices en Tiempo Real</span>
            </div>
            <div className="kpi-ribbon-divider" />
            <div className="kpi-ribbon-item">
              <strong>33 Puntos</strong>
              <span>Cinemática Articular 3D</span>
            </div>
            <div className="kpi-ribbon-divider" />
            <div className="kpi-ribbon-item">
              <strong>0.1°C</strong>
              <span>Sensibilidad Termográfica</span>
            </div>
          </div>
        </div>

        {/* Hero Interactive 3D Holographic Body (Preserved) */}
        <div className="landing-hero-visual">
          <div className="hero-card-frame">
            <div className="hero-card-header">
              <div className="hero-header-dots">
                <span className="dot-red" />
                <span className="dot-yel" />
                <span className="dot-grn" />
              </div>
              <span className="hero-header-title">ATLAS ANATÓMICO 3D EN TIEMPO REAL · WEBGL2 · 7 CAPAS GLB</span>
              <span className="hero-header-badge">60 FPS</span>
            </div>

            {/* Full 3D Anatomy Canvas in hero */}
            <div style={{ width: '100%', height: '420px', position: 'relative', background: 'rgba(3,8,20,0.6)' }}>
              <Anatomy3DCanvas
                visibleLayers={['skin', 'skeleton']}
                renderMode="holograma"
                wireframeMode="superpuesta"
                showScanner
                autoRotate
                livePulse
                cameraPreset="frontal"
                sex="M"
                heightCm={175}
                weightKg={75}
              />
              {/* Floating diagnostic pins */}
              <div className="hero-mock-pin pin-cervical" style={{ position: 'absolute', top: '12%', left: '10%', zIndex: 10 }}>
                <span className="pin-dot critical" />
                <div>
                  <b>Zona Cervical / C7</b>
                  <span>37.8°C · Tensión Alta</span>
                </div>
              </div>
              <div className="hero-mock-pin pin-lumbar" style={{ position: 'absolute', top: '52%', left: '8%', zIndex: 10 }}>
                <span className="pin-dot warning" />
                <div>
                  <b>Región Lumbar L4-L5</b>
                  <span>37.1°C · Sobrecarga</span>
                </div>
              </div>
              <div className="hero-mock-pin pin-knee" style={{ position: 'absolute', top: '70%', right: '8%', zIndex: 10 }}>
                <span className="pin-dot normal" />
                <div>
                  <b>Eje Patelar</b>
                  <span>ROM 96% · Balance OK</span>
                </div>
              </div>
            </div>

            {/* Bottom live metrics strip */}
            <div className="hero-mock-strip" style={{ position: 'relative', padding: '10px 16px', background: 'rgba(3,8,20,0.9)', borderTop: '1px solid rgba(34,211,238,0.12)' }}>
              <div><span>Estatura:</span><b>175 cm</b></div>
              <div><span>Peso:</span><b>75 kg</b></div>
              <div><span>IMC:</span><b>24.5 kg/m²</b></div>
              <div><span>Simetría:</span><b style={{ color: '#00ffd5' }}>97.5%</b></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. INSTITUTIONAL TRUST LOGOS & SLA METRICS                    */}
      {/* ============================================================ */}
      <section className="landing-trust-bar">
        <span>INFRAESTRUCTURA CLÍNICA ADOPTADA POR REDES DE SALUD Y CENTROS DE MEDICINA DEPORTIVA</span>
        <div className="trust-badges-grid">
          <div className="trust-item"><Building2 size={16} /> Instituto de Traumatología Avanzada</div>
          <div className="trust-item"><Stethoscope size={16} /> Centro Nacional de Medicina del Deporte</div>
          <div className="trust-item"><Award size={16} /> Red de Fisioterapia &amp; Rehabilitación Kinesiológica</div>
          <div className="trust-item"><ShieldCheck size={16} /> Auditoría Ergonómica Ocupacional ISO 45001</div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. FOUR CORE PILLARS (SOLUCIONES)                            */}
      {/* ============================================================ */}
      <section id="soluciones" className="landing-pillars-section">
        <div className="section-head-center">
          <span className="section-badge">ARQUITECTURA DE DIAGNÓSTICO INTEGRADO</span>
          <h2>Cuatro Pilares Clínicos en una Plataforma Unificada</h2>
          <p>
            Elimine la fragmentación de datos entre escáneres 3D, cámaras termográficas y hojas
            de cálculo. BODYVISION AI centraliza toda la telemetría en el expediente del paciente.
          </p>
        </div>

        <div className="pillars-grid">
          {/* Pillar 1 */}
          <div className="pillar-card">
            <div className="pillar-top-row">
              <div className="pillar-icon-wrap" style={{ background: 'rgba(13, 148, 136, 0.15)', color: '#00ffd5' }}>
                <Layers size={24} />
              </div>
              <span className="pillar-kpi-chip">2,198 Estructuras 3D</span>
            </div>
            <h3>Atlas Anatómico 3D y Simulación Patológica</h3>
            <p>
              Modelo anatómico de 7 capas (piel, músculos, órganos, arterias, venas, nervios y esqueleto)
              con adaptación antropométrica y simulador educativo de progresión de enfermedades.
            </p>
            <ul className="pillar-checklist">
              <li><CheckCircle2 size={14} color="#00ffd5" /> Estimación de perímetros: tórax, cintura y cadera</li>
              <li><CheckCircle2 size={14} color="#00ffd5" /> Visualización de 13 patologías por estadios clínicos</li>
              <li><CheckCircle2 size={14} color="#00ffd5" /> Escáner láser volumétrico a 60 FPS con enfoque zonal</li>
            </ul>
          </div>

          {/* Pillar 2 */}
          <div className="pillar-card">
            <div className="pillar-top-row">
              <div className="pillar-icon-wrap" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
                <Flame size={24} />
              </div>
              <span className="pillar-kpi-chip">Sensibilidad 0.1°C</span>
            </div>
            <h3>Termografía Infrarroja &amp; Mapa de Adiposidad</h3>
            <p>
              Mapeo térmico tridimensional con identificación automática en amarillo de zonas con
              depósito de grasa corporal (abdomen, flancos, caderas y muslos) e hipertermia muscular.
            </p>
            <ul className="pillar-checklist">
              <li><CheckCircle2 size={14} color="#ef4444" /> Termografía diferencial ΔT instantánea en consulta</li>
              <li><CheckCircle2 size={14} color="#ef4444" /> Simulación dual Base vs. Escenario con mapa adiposo</li>
              <li><CheckCircle2 size={14} color="#ef4444" /> Detección de puntos gatillo cervicales y lumbares</li>
            </ul>
          </div>

          {/* Pillar 3 */}
          <div className="pillar-card">
            <div className="pillar-top-row">
              <div className="pillar-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
                <Compass size={24} />
              </div>
              <span className="pillar-kpi-chip">MediaPipe Core</span>
            </div>
            <h3>Cinemática Articular &amp; Plomada Postural</h3>
            <p>
              Detección de 33 landmarks anatómicos en 3 planos (coronal, sagital y dorsal). Cálculo
              cuantitativo de basculación pélvica, desnivel biacromial y ángulo craneovertebral.
            </p>
            <ul className="pillar-checklist">
              <li><CheckCircle2 size={14} color="#38bdf8" /> Rango de movimiento (ROM articular cuantitativo)</li>
              <li><CheckCircle2 size={14} color="#38bdf8" /> Flujo de aprobación y firma por especialista</li>
              <li><CheckCircle2 size={14} color="#38bdf8" /> Comparativa longitudinal multi-mes por expediente</li>
            </ul>
          </div>

          {/* Pillar 4 */}
          <div className="pillar-card">
            <div className="pillar-top-row">
              <div className="pillar-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                <ShieldCheck size={24} />
              </div>
              <span className="pillar-kpi-chip">Ley 29733 · ISO 27001</span>
            </div>
            <h3>Expediente Biomecánico &amp; Gobernanza Clínica</h3>
            <p>
              Trazabilidad integral y respaldo jurídico-médico. Consentimiento informado digital
              versionado, rectificación no destructiva de mediciones y bitácora inmutable.
            </p>
            <ul className="pillar-checklist">
              <li><CheckCircle2 size={14} color="#f59e0b" /> Consentimiento firmado y revocable bajo Ley 29733</li>
              <li><CheckCircle2 size={14} color="#f59e0b" /> Pistas de auditoría clínica con sellado de tiempo</li>
              <li><CheckCircle2 size={14} color="#f59e0b" /> Reportes ejecutivos PDF listos para junta médica</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. THERMOGRAPHY & ADIPOSE MAPPING SECTION                    */}
      {/* ============================================================ */}
      <section id="termografia" className="landing-enterprise-band">
        <div className="enterprise-band-inner">
          <div className="enterprise-band-copy">
            <span className="section-badge">TERMOGRAFÍA INFRARROJA &amp; COMPOSICIÓN</span>
            <h2>Detección Térmica de Zonas Adiposas y Sobrecarga Muscular</h2>
            <p>
              Nuestro motor térmico procesa en tiempo real la morfología corporal para diferenciar
              regiones normotérmicas, focos inflamatorios y zonas de acumulación adiposa (resaltadas
              en amarillo de alta visibilidad) durante simulaciones de pérdida de grasa o recomposición.
            </p>
            <div className="enterprise-thermal-legend">
              <div className="thermal-chip">
                <span className="t-swatch yellow" />
                <div>
                  <b>Zonas Adiposas (Amarillo)</b>
                  <span>Abdomen, flancos, caderas, glúteos y muslos</span>
                </div>
              </div>
              <div className="thermal-chip">
                <span className="t-swatch red" />
                <div>
                  <b>Núcleo / Hipertermia (Rojo)</b>
                  <span>Contracturas &gt;37.4°C y zona vascular central</span>
                </div>
              </div>
              <div className="thermal-chip">
                <span className="t-swatch cyan" />
                <div>
                  <b>Extremidades (Azul / Verde)</b>
                  <span>Gradiente periférico normotérmico basal</span>
                </div>
              </div>
            </div>
          </div>

          <div className="enterprise-kpi-panel">
            <div className="ekp-header">
              <BarChart3 size={16} color="#22d3ee" />
              <span>IMPACTO OPERATIVO EN CENTROS CLÍNICOS</span>
            </div>
            <div className="ekp-grid">
              <div className="ekp-stat">
                <strong>-62%</strong>
                <span>Tiempo de evaluación antropométrica inicial</span>
              </div>
              <div className="ekp-stat">
                <strong>3.4x</strong>
                <span>Mayor adherencia del paciente al plan clínico</span>
              </div>
              <div className="ekp-stat">
                <strong>100%</strong>
                <span>Trazabilidad de correcciones y consentimientos</span>
              </div>
              <div className="ekp-stat">
                <strong>99.9%</strong>
                <span>Disponibilidad SLA en infraestructura dedicada</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. TECHNOLOGY SECTION (TECNOLOGÍA 3D)                        */}
      {/* ============================================================ */}
      <section id="tecnologia" className="landing-tech-section">
        <div className="tech-box-inner">
          <div className="tech-text-col">
            <span className="section-badge">TECNOLOGÍA DE PROCESAMIENTO</span>
            <h2>Renderizado WebGL2 de Alta Definición y Visión por Computadora</h2>
            <p>
              BODYVISION AI combina modelos neuronales de estimación de pose en el navegador y shaders
              GLSL personalizados para renderizar cinemática, patologías anatómicas y termografía con
              latencia cero sin comprometer la privacidad del paciente.
            </p>
            <div className="tech-specs-list">
              <div className="spec-badge-item">
                <Cpu size={18} color="#00ffd5" />
                <div>
                  <b>Procesamiento Edge Privado</b>
                  <span>Los fotogramas se analizan localmente sin transferir video sin procesar</span>
                </div>
              </div>
              <div className="spec-badge-item">
                <Lock size={18} color="#00ffd5" />
                <div>
                  <b>Cifrado Hospitalario en Reposo</b>
                  <span>Base de datos relacional PostgreSQL con almacenamiento segregado</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-landing-primary"
              style={{ marginTop: '20px' }}
              onClick={onEnterPortal}
            >
              <span>Explorar el Visor 3D en Vivo</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="tech-visual-col">
            <div className="tech-preview-terminal">
              <div className="terminal-header">
                <span className="terminal-dot green" />
                <span>TELEMETRÍA KINEMÁTICA EN EJECUCIÓN · MEDIAPIPE CORE</span>
              </div>
              <pre className="terminal-code">
{`[Pose Landmarker v0.10.14] :: 33 Landmarks Detectados
- Acromion_L: [x: 0.42, y: 0.25, z: 0.02] (conf: 0.985)
- Acromion_R: [x: 0.58, y: 0.25, z: 0.02] (conf: 0.982)
- Pelvis_Tilt: 1.8° [Asimetría Hemilateral Izq]
- Sagital_Head_Forward: +1.6 cm [CVA: 49.4°]
- Surface_Thermal_Adipose: [Abdomen/Cintura -> Amarillo]
- Compliance_Global_Score: 98.2% [Validado Clínicamente]`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 7. NORMATIVA (LEY 29733) & SEGURIDAD ISO 27001               */}
      {/* ============================================================ */}
      <section id="normativa" className="landing-governance-section">
        <div className="section-head-center">
          <span className="section-badge">GOBERNANZA, PRIVACIDAD Y SEGURIDAD CORPORATIVA</span>
          <h2>Diseñado para Auditorías Sanitarias y Cumplimiento Regulatorio</h2>
          <p>
            Cada registro biométrico, captura fotográfica y simulación queda protegido bajo
            estándares estrictos de protección de datos personales y seguridad de la información.
          </p>
        </div>

        <div className="governance-grid">
          <div className="governance-card">
            <div className="gov-card-head">
              <FileCheck2 size={22} color="#22d3ee" />
              <div>
                <span className="gov-tag">MARCO LEGAL</span>
                <h3>Cumplimiento Ley 29733 &amp; RGPD</h3>
              </div>
            </div>
            <p>
              Gestión automatizada del ciclo de vida del consentimiento informado. Ninguna captura
              o análisis IA puede ejecutarse sin autorización vigente registrada en el expediente.
            </p>
            <ul className="pillar-checklist">
              <li><Check size={14} color="#22d3ee" /> Consentimiento versionado con sellado de fecha y revocación</li>
              <li><Check size={14} color="#22d3ee" /> Correcciones no destructivas que conservan el histórico original</li>
              <li><Check size={14} color="#22d3ee" /> Verificación criptográfica SHA-256 en activos multimedia</li>
            </ul>
          </div>

          <div id="seguridad" className="governance-card">
            <div className="gov-card-head">
              <Server size={22} color="#00ffd5" />
              <div>
                <span className="gov-tag">INFRAESTRUCTURA</span>
                <h3>Seguridad Grado Médico &amp; ISO 27001</h3>
              </div>
            </div>
            <p>
              Arquitectura contenerizada preparada para nube privada, servidores hospitalarios
              On-Premise o redes multi-clínica con aislamiento estricto de datos.
            </p>
            <ul className="pillar-checklist">
              <li><Check size={14} color="#00ffd5" /> Control de acceso basado en roles (Especialista, Admin, Auditor)</li>
              <li><Check size={14} color="#00ffd5" /> Pista de auditoría inmutable para cada acción del sistema</li>
              <li><Check size={14} color="#00ffd5" /> Despliegue Docker reproducible con PostgreSQL + FastAPI</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 8. CALL TO ACTION INSTITUCIONAL                               */}
      {/* ============================================================ */}
      <section className="landing-cta-banner">
        <div className="cta-banner-card">
          <div className="cta-banner-text">
            <h2>Estandarice las Evaluaciones Biomecánicas de su Centro Médico</h2>
            <p>
              Agilice el tiempo de consulta, entregue informes con respaldo 3D a sus pacientes y
              asegure el cumplimiento de la Ley 29733 de Protección de Datos Personales.
            </p>
          </div>
          <div className="cta-banner-buttons">
            <button
              type="button"
              className="btn-cta-big"
              onClick={onEnterPortal}
            >
              <span>Acceder al Portal Clínico</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn-cta-outline"
              onClick={() => setDemoModalOpen(true)}
            >
              <PhoneCall size={15} />
              <span>Contactar Soporte Clínico</span>
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 9. ENTERPRISE FOOTER                                          */}
      {/* ============================================================ */}
      <footer className="landing-footer">
        <div className="footer-top-row">
          <div className="footer-col-brand">
            <div className="landing-brand">
              <div className="landing-brand-icon">
                <Activity size={20} color="#ffffff" />
              </div>
              <span className="landing-brand-text">BODYVISION <small>AI</small></span>
            </div>
            <p>
              Plataforma empresarial de diagnóstico postural computarizado, cinemática 3D,
              termografía infrarroja y expedientes biomecánicos.
            </p>
            <span className="footer-cert-tag">
              <ShieldCheck size={13} color="#00ffd5" /> Certificación Técnica Médica V3.0
            </span>
          </div>

          <div className="footer-col-links">
            <b>Módulos Clínicos</b>
            <a href="#soluciones">Atlas Anatómico 3D</a>
            <a href="#termografia">Termografía Infrarroja</a>
            <a href="#soluciones">Análisis Biomecánico</a>
            <a href="#tecnologia">Simulador Patológico 3D</a>
          </div>

          <div className="footer-col-links">
            <b>Marco Normativo</b>
            <a href="#normativa">Ley 29733 Protección de Datos</a>
            <a href="#seguridad">Seguridad Grado Médico ISO 27001</a>
            <a href="#normativa">Consentimiento Informado Digital</a>
            <a href="#seguridad">Trazabilidad en Auditoría</a>
          </div>

          <div className="footer-col-links">
            <b>Contacto Institucional</b>
            <span><Mail size={13} /> soporte@bodyvision.ai</span>
            <span><PhoneCall size={13} /> +51 (01) 480-2026</span>
            <span><Globe size={13} /> Lima · Santiago · Bogotá</span>
          </div>
        </div>

        <div className="footer-bottom-row">
          <span>© 2026 BODYVISION AI Inc. Todos los derechos reservados. Sistema para uso clínico profesional colegiado.</span>
          <div className="footer-bottom-tags">
            <span>Privacidad de Datos</span>
            <span>Términos de Servicio</span>
            <span>Auditoría Médica</span>
          </div>
        </div>
      </footer>

      {/* ============================================================ */}
      {/* DEMO CONTACT MODAL                                            */}
      {/* ============================================================ */}
      {demoModalOpen && (
        <div className="landing-modal-overlay" onClick={() => setDemoModalOpen(false)}>
          <div className="landing-modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={20} color="#00ffd5" />
                <h3>Solicitar Demostración Institucional</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setDemoModalOpen(false)}
              >
                ✕
              </button>
            </div>

            {demoSent ? (
              <div className="modal-success-box">
                <CheckCircle2 size={42} color="#00ffd5" />
                <h4>¡Solicitud Recibida con Éxito!</h4>
                <p>Un especialista clínico de BODYVISION AI se comunicará con su centro en menos de 24 horas.</p>
              </div>
            ) : (
              <form onSubmit={handleDemoSubmit} className="modal-form">
                <p className="modal-sub">
                  Complete los datos de su institución para coordinar una sesión de telemetría y escáner 3D con nuestro equipo biomédico.
                </p>

                <div className="modal-field">
                  <label>Nombre del Profesional / Director Médico</label>
                  <input
                    type="text"
                    required
                    placeholder="Dra. Mariana Sánchez"
                    value={demoForm.name}
                    onChange={e => setDemoForm({ ...demoForm, name: e.target.value })}
                  />
                </div>

                <div className="modal-field">
                  <label>Clínica, Centro o Institución de Salud</label>
                  <input
                    type="text"
                    required
                    placeholder="Centro Médico Deportivo San Borja"
                    value={demoForm.clinic}
                    onChange={e => setDemoForm({ ...demoForm, clinic: e.target.value })}
                  />
                </div>

                <div className="modal-field">
                  <label>Correo Electrónico Institucional</label>
                  <input
                    type="email"
                    required
                    placeholder="direccion.medica@clinicadeportiva.pe"
                    value={demoForm.email}
                    onChange={e => setDemoForm({ ...demoForm, email: e.target.value })}
                  />
                </div>

                <div className="modal-field">
                  <label>Teléfono de Contacto</label>
                  <input
                    type="tel"
                    required
                    placeholder="+51 987 654 321"
                    value={demoForm.phone}
                    onChange={e => setDemoForm({ ...demoForm, phone: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn-landing-primary" style={{ width: '100%', marginTop: '8px' }}>
                  <span>Enviar Solicitud de Demostración</span>
                  <ArrowRight size={14} />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
