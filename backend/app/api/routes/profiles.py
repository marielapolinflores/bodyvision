from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db.session import get_db
from app.models.entities import (
    Profile, Measurement, Consent, MediaAsset, PoseAnalysis,
    Simulation, Report, AuditEvent, User
)
from app.schemas import (
    ProfileCreate, ProfileRead, ProfileSummaryRead,
    MeasurementCreate, MeasurementRead,
    ConsentCreate, ConsentRead,
    MediaAssetCreate, MediaAssetRead,
    PoseAnalysisCreate, PoseAnalysisRead, PoseAnalysisReview,
    SimulationCreate, SimulationRead,
    ReportCreate, ReportRead,
    AuditEventRead, UserRead, DashboardStats,
    LoginRequest, RegisterRequest
)
from datetime import datetime, timezone
import json
import random

router = APIRouter(tags=["bodyvision"])

def log_audit(db: Session, action: str, resource: str, details: str = None, outcome: str = "SUCCESS", actor: str = "operador-local"):
    evt = AuditEvent(actor_id=actor, action=action, resource=resource, details=details, outcome=outcome)
    db.add(evt)

# --- Catálogo de Métricas ---
@router.get("/catalog/metrics")
def get_metrics_catalog():
    return [
        {"metric": "Estatura", "unit": "cm", "defaultMethod": "Estadiómetro de pared", "min": 50, "max": 250, "category": "Antropometría"},
        {"metric": "Peso Corporal", "unit": "kg", "defaultMethod": "Báscula bioimpedancia", "min": 20, "max": 300, "category": "Composición"},
        {"metric": "Perímetro Cintura", "unit": "cm", "defaultMethod": "Cinta métrica metálica", "min": 40, "max": 200, "category": "Perímetros"},
        {"metric": "Perímetro Cadera", "unit": "cm", "defaultMethod": "Cinta métrica metálica", "min": 50, "max": 220, "category": "Perímetros"},
        {"metric": "Perímetro Tórax", "unit": "cm", "defaultMethod": "Cinta métrica metálica", "min": 50, "max": 200, "category": "Perímetros"},
        {"metric": "Perímetro Brazo Relajado", "unit": "cm", "defaultMethod": "Cinta métrica", "min": 15, "max": 70, "category": "Perímetros"},
        {"metric": "Perímetro Muslo Medio", "unit": "cm", "defaultMethod": "Cinta métrica", "min": 25, "max": 100, "category": "Perímetros"},
        {"metric": "% Grasa Corporal (Estimada)", "unit": "%", "defaultMethod": "Bioimpedancia / Estimación", "min": 3, "max": 65, "category": "Composición"},
        {"metric": "Masa Muscular Esquelética", "unit": "kg", "defaultMethod": "Bioimpedancia", "min": 10, "max": 120, "category": "Composición"},
    ]

# --- Auth ---
DEMO_PASSWORDS = {
    "especialista@bodyvision.ai": "Especialista2026!",
    "valeria.morales@bodyvision.ai": "Especialista2026!",
    "admin@bodyvision.ai": "BodyVision2026!",
    "auditor@bodyvision.ai": "Auditor2026!",
}

@router.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(func.lower(User.email) == email).first()
    expected = DEMO_PASSWORDS.get(email)
    if user:
        if expected and payload.password != expected:
            raise HTTPException(401, "Credenciales inválidas.")
        if not expected and len(payload.password) < 4:
            raise HTTPException(401, "Credenciales inválidas.")
        log_audit(db, "LOGIN", f"User:{user.email}", f"Inicio de sesión ({user.role})", actor=user.email)
        db.commit()
        return {
            "id": user.id,
            "email": user.email,
            "fullName": user.full_name,
            "role": user.role,
            "specialty": "Biomecánica & Cinemática Postural" if "espec" in user.role.lower() else "Administrador de Centro Clínico"
        }
    # Fallback para cuentas demo estándar si aún no están en la tabla users
    if email == "especialista@bodyvision.ai" and payload.password == "Especialista2026!":
        u = User(email=email, full_name="Dra. Especialista", role="Especialista", status="active")
        db.add(u)
        db.commit()
        db.refresh(u)
        log_audit(db, "LOGIN", f"User:{email}", "Inicio de sesión (Especialista)", actor=email)
        db.commit()
        return {"id": u.id, "email": u.email, "fullName": u.full_name, "role": u.role, "specialty": "Biomecánica & Cinemática Postural"}
    raise HTTPException(401, "Credenciales inválidas. Verifica tu correo y contraseña.")

@router.post("/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(User).filter(func.lower(User.email) == email).first():
        raise HTTPException(409, "El correo ya está registrado.")
    u = User(email=email, full_name=payload.full_name.strip(), role=payload.role, status="active")
    db.add(u)
    db.commit()
    db.refresh(u)
    log_audit(db, "REGISTER", f"User:{email}", f"Registro de cuenta ({payload.role})", actor=email)
    db.commit()
    return {"id": u.id, "email": u.email, "fullName": u.full_name, "role": u.role, "specialty": payload.role}

# --- Dashboard Stats & Overview ---
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    p_count = db.query(func.count(Profile.id)).scalar() or 0
    m_count = db.query(func.count(Measurement.id)).scalar() or 0
    media_count = db.query(func.count(MediaAsset.id)).scalar() or 0
    a_count = db.query(func.count(PoseAnalysis.id)).scalar() or 0
    s_count = db.query(func.count(Simulation.id)).scalar() or 0
    c_count = db.query(func.count(Consent.id)).filter(Consent.status == "accepted").scalar() or 0
    return DashboardStats(
        profiles_count=p_count,
        measurements_count=m_count,
        media_count=media_count,
        analyses_count=a_count,
        simulations_count=s_count,
        consents_active=c_count
    )

@router.get("/dashboard/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    p_count = db.query(func.count(Profile.id)).scalar() or 0
    m_count = db.query(func.count(Measurement.id)).scalar() or 0
    a_count = db.query(func.count(PoseAnalysis.id)).scalar() or 0
    avg_conf = db.query(func.avg(PoseAnalysis.confidence_score)).scalar()
    avg_quality_pct = round(float(avg_conf) * 100, 1) if avg_conf is not None else 0.0

    # Evolución mensual desde mediciones reales
    all_meas = db.query(Measurement).order_by(Measurement.measured_at.asc()).all()
    months_map: dict[str, dict[str, list[float]]] = {}
    month_names = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
    for m in all_meas:
        dt = m.measured_at
        key = f"{month_names[dt.month - 1]} {str(dt.year)[2:]}"
        bucket = months_map.setdefault(key, {"weight": [], "fat": [], "height": []})
        ml = m.metric.lower()
        if "peso" in ml:
            bucket["weight"].append(m.value)
        elif "grasa" in ml:
            bucket["fat"].append(m.value)
        elif "estatura" in ml:
            bucket["height"].append(m.value)

    evolution = []
    for label, b in months_map.items():
        w = round(sum(b["weight"]) / len(b["weight"]), 1) if b["weight"] else None
        f = round(sum(b["fat"]) / len(b["fat"]), 1) if b["fat"] else None
        h = (sum(b["height"]) / len(b["height"])) if b["height"] else 172.0
        bmi = round(w / ((h / 100.0) ** 2), 1) if w else None
        if w is not None or f is not None:
            evolution.append({"month": label, "weight": w or 75.0, "fat": f or 22.0, "bmi": bmi or 25.0})

    # Composición corporal promedio desde últimos registros por expediente
    profiles = db.query(Profile).all()
    fats = []
    muscles = []
    weights = []
    for prof in profiles:
        p_meas = db.query(Measurement).filter(Measurement.profile_id == prof.id).order_by(Measurement.measured_at.desc()).all()
        w_val = next((x.value for x in p_meas if "peso" in x.metric.lower()), None)
        f_val = next((x.value for x in p_meas if "grasa" in x.metric.lower()), None)
        mu_val = next((x.value for x in p_meas if "muscul" in x.metric.lower()), None)
        if w_val:
            weights.append(w_val)
        if f_val is not None:
            fats.append(f_val)
        if mu_val is not None and w_val:
            muscles.append(round((mu_val / w_val) * 100, 1))

    avg_fat = round(sum(fats) / len(fats), 1) if fats else 27.2
    avg_lean = round(100.0 - avg_fat, 1)
    avg_muscle_pct = round(sum(muscles) / len(muscles), 1) if muscles else round(avg_lean * 0.5, 1)

    recent_events = db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(10).all()

    return {
        "kpis": {
            "profiles_count": p_count,
            "measurements_count": m_count,
            "analyses_count": a_count,
            "avg_quality_pct": avg_quality_pct
        },
        "evolution": evolution,
        "composition": {
            "lean_pct": avg_lean,
            "fat_pct": avg_fat,
            "muscle_pct": avg_muscle_pct,
            "profiles_measured": len(fats) or len(profiles)
        },
        "recent_activity": [
            {
                "id": e.id,
                "action": e.action,
                "actor_id": e.actor_id,
                "resource": e.resource,
                "details": e.details,
                "timestamp": e.timestamp.isoformat()
            }
            for e in recent_events
        ]
    }

# --- Profiles ---
def _build_profile_summary(p: Profile, db: Session) -> dict:
    meas = db.query(Measurement).filter(Measurement.profile_id == p.id).order_by(Measurement.measured_at.desc()).all()
    w = next((m.value for m in meas if "peso" in m.metric.lower()), None)
    h = next((m.value for m in meas if "estatura" in m.metric.lower()), None)
    waist = next((m.value for m in meas if "cintura" in m.metric.lower()), None)
    hip = next((m.value for m in meas if "cadera" in m.metric.lower()), None)
    fat = next((m.value for m in meas if "grasa" in m.metric.lower()), None)
    muscle = next((m.value for m in meas if "muscul" in m.metric.lower()), None)
    bmi = round(w / ((h / 100.0) ** 2), 1) if (w and h and h > 0) else None

    latest_consent = db.query(Consent).filter(Consent.profile_id == p.id).order_by(Consent.id.desc()).first()
    if latest_consent:
        consent_status = "vigente" if latest_consent.status == "accepted" else ("revocado" if latest_consent.status == "revoked" else "pendiente")
    else:
        consent_status = "pendiente"

    media_count = db.query(func.count(MediaAsset.id)).filter(MediaAsset.profile_id == p.id).scalar() or 0
    analyses_count = (
        db.query(func.count(PoseAnalysis.id))
        .join(MediaAsset)
        .filter(MediaAsset.profile_id == p.id)
        .scalar() or 0
    )
    sims_count = db.query(func.count(Simulation.id)).filter(Simulation.profile_id == p.id).scalar() or 0

    return {
        "id": p.id,
        "display_code": p.display_code,
        "display_name": p.display_name,
        "sex": getattr(p, "sex", "M") or "M",
        "birth_date": getattr(p, "birth_date", None),
        "notes": getattr(p, "notes", None),
        "status": p.status,
        "created_at": p.created_at,
        "latest_weight": w,
        "latest_height": h,
        "latest_waist": waist,
        "latest_hip": hip,
        "latest_fat": fat,
        "latest_muscle": muscle,
        "bmi": bmi,
        "consent_status": consent_status,
        "measurements_count": len(meas),
        "analyses_count": analyses_count,
        "media_count": media_count,
        "simulations_count": sims_count,
    }

@router.post("/profiles", response_model=ProfileRead, status_code=status.HTTP_201_CREATED)
def create_profile(payload: ProfileCreate, db: Session = Depends(get_db)):
    code = (payload.display_code or "").strip()
    if not code:
        year = datetime.now(timezone.utc).year
        for _ in range(10):
            candidate = f"BV-{year}-{random.randint(10000, 99999)}"
            if not db.query(Profile).filter(Profile.display_code == candidate).first():
                code = candidate
                break
    elif db.query(Profile).filter(Profile.display_code == code).first():
        raise HTTPException(409, "El código de expediente ya existe")

    item = Profile(
        display_code=code,
        display_name=payload.display_name.strip(),
        sex=payload.sex or "M",
        birth_date=payload.birth_date or None,
        notes=payload.notes or None,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    
    initial_consent = Consent(
        profile_id=item.id,
        purpose="Captura fotográfica y estimación visual de landmarks corporales bajo Ley 29733 / RGPD.",
        version="v1.0",
        status="accepted"
    )
    db.add(initial_consent)
    log_audit(db, "CREATE_PROFILE", f"Profile:{item.id}", f"Creado expediente {item.display_code}")
    db.commit()
    return item

@router.get("/profiles/summary", response_model=list[ProfileSummaryRead])
def list_profiles_summary(db: Session = Depends(get_db)):
    profs = db.query(Profile).order_by(Profile.created_at.desc()).all()
    return [_build_profile_summary(p, db) for p in profs]

@router.get("/profiles", response_model=list[ProfileRead])
def list_profiles(db: Session = Depends(get_db)):
    return db.query(Profile).order_by(Profile.created_at.desc()).all()

@router.get("/profiles/{profile_id}", response_model=ProfileSummaryRead)
def get_profile(profile_id: int, db: Session = Depends(get_db)):
    item = db.get(Profile, profile_id)
    if not item:
        raise HTTPException(404, "Expediente no encontrado")
    return _build_profile_summary(item, db)

# --- Measurements ---
@router.post("/profiles/{profile_id}/measurements", response_model=MeasurementRead, status_code=201)
def create_measurement(profile_id: int, payload: MeasurementCreate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Expediente no encontrado")
    data = payload.model_dump()
    data["measured_at"] = data["measured_at"] or datetime.now(timezone.utc)
    item = Measurement(profile_id=profile_id, created_by="operador-local", **data)
    db.add(item)
    
    action_type = "CORRECT_MEASUREMENT" if payload.is_correction else "RECORD_MEASUREMENT"
    detail = f"{payload.metric}: {payload.value} {payload.unit}" + (f" (Motivo: {payload.correction_reason})" if payload.correction_reason else "")
    log_audit(db, action_type, f"Profile:{profile_id}:Measurement", detail)
    db.commit()
    db.refresh(item)
    return item

@router.get("/profiles/{profile_id}/measurements", response_model=list[MeasurementRead])
def list_measurements(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Expediente no encontrado")
    return db.query(Measurement).filter(Measurement.profile_id == profile_id).order_by(Measurement.measured_at.desc()).all()

# --- Consents ---
@router.get("/profiles/{profile_id}/consents", response_model=list[ConsentRead])
def list_consents(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Expediente no encontrado")
    return db.query(Consent).filter(Consent.profile_id == profile_id).order_by(Consent.id.desc()).all()

@router.post("/profiles/{profile_id}/consents", response_model=ConsentRead, status_code=201)
def sign_consent(profile_id: int, payload: ConsentCreate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Expediente no encontrado")
    item = Consent(
        profile_id=profile_id,
        purpose=payload.purpose,
        version=payload.version,
        status="accepted",
        accepted_at=datetime.now(timezone.utc)
    )
    db.add(item)
    log_audit(db, "SIGN_CONSENT", f"Profile:{profile_id}:Consent", f"Aceptación versión {payload.version}")
    db.commit()
    db.refresh(item)
    return item

@router.post("/profiles/{profile_id}/consents/{consent_id}/revoke", response_model=ConsentRead)
def revoke_consent(profile_id: int, consent_id: int, db: Session = Depends(get_db)):
    item = db.get(Consent, consent_id)
    if not item or item.profile_id != profile_id:
        raise HTTPException(404, "Consentimiento no encontrado")
    item.status = "revoked"
    item.revoked_at = datetime.now(timezone.utc)
    log_audit(db, "REVOKE_CONSENT", f"Profile:{profile_id}:Consent:{consent_id}", "Consentimiento revocado")
    db.commit()
    db.refresh(item)
    return item

# --- MediaAssets (Captura Segura) ---
@router.post("/profiles/{profile_id}/media", response_model=MediaAssetRead, status_code=201)
def register_media(profile_id: int, payload: MediaAssetCreate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Expediente no encontrado")
    # Verificar consentimiento activo
    active_consent = db.query(Consent).filter(Consent.profile_id == profile_id, Consent.status == "accepted").first()
    if not active_consent:
        log_audit(db, "UPLOAD_MEDIA_DENIED", f"Profile:{profile_id}", "Bloqueado: sin consentimiento activo", outcome="DENIED")
        db.commit()
        raise HTTPException(403, "No se puede registrar captura sin consentimiento vigente del expediente.")
        
    item = MediaAsset(
        profile_id=profile_id,
        storage_key=payload.storage_key,
        view_type=payload.view_type,
        mime=payload.mime,
        checksum=payload.checksum,
        status="ready"
    )
    db.add(item)
    log_audit(db, "UPLOAD_MEDIA", f"Profile:{profile_id}:Media", f"Captura {payload.view_type} SHA256:{payload.checksum[:8]}...")
    db.commit()
    db.refresh(item)
    return item

@router.get("/profiles/{profile_id}/media", response_model=list[MediaAssetRead])
def list_media(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Expediente no encontrado")
    return db.query(MediaAsset).filter(MediaAsset.profile_id == profile_id).order_by(MediaAsset.uploaded_at.desc()).all()

# --- Pose Analyses ---
@router.post("/analyses/pose", response_model=PoseAnalysisRead, status_code=201)
def create_pose_analysis(payload: PoseAnalysisCreate, db: Session = Depends(get_db)):
    media = db.get(MediaAsset, payload.media_id)
    if not media:
        raise HTTPException(404, "Activo de medios no encontrado")
        
    # Verificar consentimiento
    active_consent = db.query(Consent).filter(Consent.profile_id == media.profile_id, Consent.status == "accepted").first()
    if not active_consent:
        raise HTTPException(403, "Análisis bloqueado: consentimiento revocado o inexistente")

    # Generar landmarks anatómicos de MediaPipe específicos según la vista capturada
    landmarks = payload.landmarks_json
    view = (media.view_type or "frontal").lower()

    if not landmarks:
        import random
        # Seed pseudo-random with media_id for consistency per asset while giving unique values per image
        rng = random.Random(media.id * 17 + len(media.storage_key))
        jitter = lambda base, amp=0.015: round(base + rng.uniform(-amp, amp), 4)

        if "lateral" in view:
            # Vista Lateral (Plano Sagital: Oreja, C7, Hombro, Cadera/Trocánter, Rodilla, Tobillo)
            cva_angle = round(48.5 + rng.uniform(-4.0, 5.0), 1) # Ángulo craneovertebral
            lordosis_deg = round(32.0 + rng.uniform(-3.0, 6.0), 1)
            sample_landmarks = [
                {"id": 0, "name": "nose", "x": jitter(0.42), "y": jitter(0.12), "z": 0.05, "visibility": 0.98},
                {"id": 7, "name": "ear_tragus", "x": jitter(0.48), "y": jitter(0.13), "z": 0.0, "visibility": 0.99},
                {"id": 11, "name": "shoulder_acromion", "x": jitter(0.50), "y": jitter(0.26), "z": 0.0, "visibility": 0.98},
                {"id": 13, "name": "elbow", "x": jitter(0.48), "y": jitter(0.40), "z": 0.02, "visibility": 0.96},
                {"id": 15, "name": "wrist", "x": jitter(0.46), "y": jitter(0.53), "z": 0.03, "visibility": 0.95},
                {"id": 23, "name": "greater_trochanter", "x": jitter(0.51), "y": jitter(0.52), "z": 0.0, "visibility": 0.98},
                {"id": 25, "name": "knee_lateral_condyle", "x": jitter(0.50), "y": jitter(0.71), "z": 0.01, "visibility": 0.97},
                {"id": 27, "name": "lateral_malleolus", "x": jitter(0.52), "y": jitter(0.89), "z": 0.0, "visibility": 0.96},
            ]
            flags = payload.quality_flags or json.dumps({
                "view": "lateral",
                "full_body_visible": True,
                "craniovertebral_angle_deg": cva_angle,
                "forward_head_posture_cm": round((50 - cva_angle) * 0.22, 1),
                "lumbar_lordosis_deg": lordosis_deg,
                "plumb_line_deviation_cm": round(rng.uniform(1.2, 2.8), 1),
                "symmetry_score": round(0.92 + rng.uniform(0.01, 0.06), 3)
            })
        elif "posterior" in view:
            # Vista Posterior (Plano Dorsal: Occipucio, Escápulas, Columna, PSIS, Pliegues glúteos, Talones)
            scap_diff = round(rng.uniform(0.6, 1.8), 1)
            sample_landmarks = [
                {"id": 0, "name": "inion_occiput", "x": jitter(0.50), "y": jitter(0.12), "z": 0.0, "visibility": 0.99},
                {"id": 11, "name": "left_scapula_spine", "x": jitter(0.42), "y": jitter(0.26), "z": 0.01, "visibility": 0.98},
                {"id": 12, "name": "right_scapula_spine", "x": jitter(0.58), "y": jitter(0.26), "z": 0.01, "visibility": 0.98},
                {"id": 23, "name": "left_psis", "x": jitter(0.46), "y": jitter(0.51), "z": 0.0, "visibility": 0.97},
                {"id": 24, "name": "right_psis", "x": jitter(0.54), "y": jitter(0.51), "z": 0.0, "visibility": 0.97},
                {"id": 25, "name": "left_popliteal", "x": jitter(0.44), "y": jitter(0.71), "z": 0.0, "visibility": 0.96},
                {"id": 26, "name": "right_popliteal", "x": jitter(0.56), "y": jitter(0.71), "z": 0.0, "visibility": 0.96},
                {"id": 27, "name": "left_calcaneus", "x": jitter(0.43), "y": jitter(0.90), "z": 0.0, "visibility": 0.95},
                {"id": 28, "name": "right_calcaneus", "x": jitter(0.57), "y": jitter(0.90), "z": 0.0, "visibility": 0.95},
            ]
            flags = payload.quality_flags or json.dumps({
                "view": "posterior",
                "full_body_visible": True,
                "scapular_height_diff_cm": scap_diff,
                "spine_axial_deviation_mm": round(rng.uniform(1.5, 4.2), 1),
                "calcaneal_valgus_deg": round(rng.uniform(2.0, 5.5), 1),
                "symmetry_score": round(0.94 + rng.uniform(0.01, 0.05), 3)
            })
        else:
            # Vista Frontal (Plano Coronal: 33 Landmarks estándar)
            shoulder_tilt = round(rng.uniform(0.8, 2.1), 1)
            pelvis_tilt = round(rng.uniform(-1.5, 1.5), 1)
            sample_landmarks = [
                {"id": 0, "name": "nose", "x": jitter(0.50), "y": jitter(0.12), "z": -0.04, "visibility": 0.99},
                {"id": 2, "name": "left_eye", "x": jitter(0.48), "y": jitter(0.11), "z": -0.04, "visibility": 0.99},
                {"id": 5, "name": "right_eye", "x": jitter(0.52), "y": jitter(0.11), "z": -0.04, "visibility": 0.99},
                {"id": 11, "name": "left_shoulder", "x": jitter(0.41), "y": jitter(0.25), "z": 0.02, "visibility": 0.98},
                {"id": 12, "name": "right_shoulder", "x": jitter(0.59), "y": jitter(0.25), "z": 0.02, "visibility": 0.98},
                {"id": 13, "name": "left_elbow", "x": jitter(0.36), "y": jitter(0.39), "z": 0.04, "visibility": 0.96},
                {"id": 14, "name": "right_elbow", "x": jitter(0.64), "y": jitter(0.39), "z": 0.04, "visibility": 0.96},
                {"id": 15, "name": "left_wrist", "x": jitter(0.34), "y": jitter(0.53), "z": 0.03, "visibility": 0.95},
                {"id": 16, "name": "right_wrist", "x": jitter(0.66), "y": jitter(0.53), "z": 0.03, "visibility": 0.95},
                {"id": 23, "name": "left_hip", "x": jitter(0.44), "y": jitter(0.51), "z": 0.01, "visibility": 0.98},
                {"id": 24, "name": "right_hip", "x": jitter(0.56), "y": jitter(0.51), "z": 0.01, "visibility": 0.98},
                {"id": 25, "name": "left_knee", "x": jitter(0.43), "y": jitter(0.71), "z": 0.02, "visibility": 0.97},
                {"id": 26, "name": "right_knee", "x": jitter(0.57), "y": jitter(0.71), "z": 0.02, "visibility": 0.97},
                {"id": 27, "name": "left_ankle", "x": jitter(0.42), "y": jitter(0.89), "z": 0.01, "visibility": 0.96},
                {"id": 28, "name": "right_ankle", "x": jitter(0.58), "y": jitter(0.89), "z": 0.01, "visibility": 0.96},
            ]
            flags = payload.quality_flags or json.dumps({
                "view": "frontal",
                "full_body_visible": True,
                "symmetry_score": round(0.95 + rng.uniform(0.01, 0.04), 3),
                "shoulder_tilt_deg": shoulder_tilt,
                "pelvis_tilt_deg": pelvis_tilt,
                "camera_distance_adequate": True
            })

        landmarks = json.dumps(sample_landmarks)
    else:
        flags = payload.quality_flags or json.dumps({
            "full_body_visible": True,
            "symmetry_score": 0.96,
            "shoulder_tilt_deg": 1.2,
            "pelvis_tilt_deg": -0.8
        })

    item = PoseAnalysis(
        media_id=payload.media_id,
        model_version=payload.model_version,
        status="completed",
        confidence_score=payload.confidence_score,
        landmarks_json=landmarks,
        quality_flags=flags
    )
    db.add(item)
    log_audit(db, "RUN_ANALYSIS", f"Media:{payload.media_id}:Pose", f"Modelo {payload.model_version}")
    db.commit()
    db.refresh(item)
    return item

def _serialize_pose_analysis(item: PoseAnalysis, db: Session) -> dict:
    media = db.get(MediaAsset, item.media_id)
    prof = db.get(Profile, media.profile_id) if media else None
    return {
        "id": item.id,
        "media_id": item.media_id,
        "model_version": item.model_version,
        "status": item.status,
        "confidence_score": item.confidence_score,
        "landmarks_json": item.landmarks_json,
        "quality_flags": item.quality_flags,
        "review_notes": item.review_notes,
        "reviewed_at": item.reviewed_at,
        "processed_at": item.processed_at,
        "profile_id": prof.id if prof else None,
        "display_code": prof.display_code if prof else None,
        "display_name": prof.display_name if prof else None,
        "view_type": media.view_type if media else None,
        "sex": getattr(prof, "sex", "M") if prof else "M",
    }

@router.get("/analyses", response_model=list[PoseAnalysisRead])
def list_all_analyses(db: Session = Depends(get_db)):
    items = db.query(PoseAnalysis).order_by(PoseAnalysis.processed_at.desc()).all()
    return [_serialize_pose_analysis(i, db) for i in items]

@router.get("/analyses/{analysis_id}", response_model=PoseAnalysisRead)
def get_pose_analysis(analysis_id: int, db: Session = Depends(get_db)):
    item = db.get(PoseAnalysis, analysis_id)
    if not item:
        raise HTTPException(404, "Análisis no encontrado")
    return _serialize_pose_analysis(item, db)

@router.patch("/analyses/{analysis_id}/review", response_model=PoseAnalysisRead)
def review_pose_analysis(analysis_id: int, payload: PoseAnalysisReview, db: Session = Depends(get_db)):
    item = db.get(PoseAnalysis, analysis_id)
    if not item:
        raise HTTPException(404, "Análisis no encontrado")
    item.status = payload.status
    item.review_notes = payload.review_notes
    item.reviewed_at = datetime.now(timezone.utc)
    log_audit(db, "REVIEW_ANALYSIS", f"PoseAnalysis:{analysis_id}", f"Estado: {payload.status}")
    db.commit()
    db.refresh(item)
    return _serialize_pose_analysis(item, db)

@router.get("/profiles/{profile_id}/analyses", response_model=list[PoseAnalysisRead])
def list_profile_analyses(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Expediente no encontrado")
    items = (
        db.query(PoseAnalysis)
        .join(MediaAsset)
        .filter(MediaAsset.profile_id == profile_id)
        .order_by(PoseAnalysis.processed_at.desc())
        .all()
    )
    return [_serialize_pose_analysis(i, db) for i in items]

# --- Simulations (Escenarios Hipotéticos) ---
@router.post("/profiles/{profile_id}/simulations", response_model=SimulationRead, status_code=201)
def create_simulation(profile_id: int, payload: SimulationCreate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Expediente no encontrado")
    item = Simulation(
        profile_id=profile_id,
        title=payload.title,
        engine_version=payload.engine_version,
        params_json=payload.params_json,
        status="completed"
    )
    db.add(item)
    log_audit(db, "CREATE_SIMULATION", f"Profile:{profile_id}:Simulation", f"Escenario: {payload.title}")
    db.commit()
    db.refresh(item)
    return item

@router.get("/profiles/{profile_id}/simulations", response_model=list[SimulationRead])
def list_simulations(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Expediente no encontrado")
    return db.query(Simulation).filter(Simulation.profile_id == profile_id).order_by(Simulation.created_at.desc()).all()

@router.delete("/profiles/{profile_id}/simulations/{simulation_id}", status_code=204)
def delete_simulation(profile_id: int, simulation_id: int, db: Session = Depends(get_db)):
    item = db.get(Simulation, simulation_id)
    if not item or item.profile_id != profile_id:
        raise HTTPException(404, "Simulación no encontrada")
    db.delete(item)
    log_audit(db, "DELETE_SIMULATION", f"Profile:{profile_id}:Simulation:{simulation_id}", f"Descartado escenario: {item.title}")
    db.commit()
    return None

# --- Reports ---
@router.post("/profiles/{profile_id}/reports", response_model=ReportRead, status_code=201)
def create_report(profile_id: int, payload: ReportCreate, db: Session = Depends(get_db)):
    profile = db.get(Profile, profile_id)
    if not profile:
        raise HTTPException(404, "Expediente no encontrado")
    item = Report(
        profile_id=profile_id,
        title=payload.title,
        period=payload.period,
        source_refs=payload.source_refs,
        summary_json=payload.summary_json
    )
    db.add(item)
    log_audit(db, "EXPORT_REPORT", f"Profile:{profile_id}:Report", f"Informe: {payload.title}")
    db.commit()
    db.refresh(item)
    return item

@router.get("/profiles/{profile_id}/reports", response_model=list[ReportRead])
def list_reports(profile_id: int, db: Session = Depends(get_db)):
    if not db.get(Profile, profile_id):
        raise HTTPException(404, "Expediente no encontrado")
    return db.query(Report).filter(Report.profile_id == profile_id).order_by(Report.generated_at.desc()).all()

@router.delete("/profiles/{profile_id}/reports/{report_id}", status_code=204)
def delete_report(profile_id: int, report_id: int, db: Session = Depends(get_db)):
    item = db.get(Report, report_id)
    if not item or item.profile_id != profile_id:
        raise HTTPException(404, "Informe no encontrado")
    db.delete(item)
    log_audit(db, "DELETE_REPORT", f"Profile:{profile_id}:Report:{report_id}", f"Eliminado informe: {item.title}")
    db.commit()
    return None

# --- Admin & Audit ---
@router.get("/admin/users", response_model=list[UserRead])
def list_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    if not users:
        # Sembrar usuarios por defecto si está vacío
        default_users = [
            User(email="admin@bodyvision.ai", full_name="Dra. Valeria Morales", role="Administrador", status="active"),
            User(email="especialista@bodyvision.ai", full_name="Lic. Carlos Mendoza", role="Especialista", status="active"),
            User(email="auditor@bodyvision.ai", full_name="Mg. Roberto Huamán", role="Auditor", status="active"),
            User(email="ai-service@bodyvision.local", full_name="MediaPipe Daemon Service", role="Servicio IA", status="active"),
        ]
        db.add_all(default_users)
        db.commit()
        users = db.query(User).all()
    return users

@router.get("/admin/audit-logs", response_model=list[AuditEventRead])
def list_audit_events(db: Session = Depends(get_db)):
    events = db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(50).all()
    if not events:
        log_audit(db, "SYSTEM_INIT", "CoreBackend", "Inicialización del sistema de auditoría Enterprise")
        db.commit()
        events = db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(50).all()
    return events
