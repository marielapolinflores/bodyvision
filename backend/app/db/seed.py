from datetime import datetime, timezone
from app.db.session import SessionLocal, engine, Base
from app.models.entities import (
    Profile, Measurement, Consent, MediaAsset, PoseAnalysis,
    Simulation, Report, User, AuditEvent
)
import json

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # 1. Users
    if db.query(User).count() == 0:
        users = [
            User(email="valeria.morales@bodyvision.ai", full_name="Dra. Valeria Morales", role="Especialista", status="active"),
            User(email="admin@bodyvision.ai", full_name="Lic. Carlos Mendoza", role="Administrador", status="active"),
            User(email="auditor@bodyvision.ai", full_name="Mg. Roberto Huamán", role="Auditor", status="active"),
            User(email="ai-daemon@bodyvision.local", full_name="MediaPipe Daemon Service", role="Servicio IA", status="active"),
        ]
        db.add_all(users)
        db.commit()

    # 2. Demo Profile (BV-2026-0001)
    profile = db.query(Profile).filter(Profile.display_code == "BV-2026-0001").first()
    if not profile:
        profile = Profile(
            display_code="BV-2026-0001",
            display_name="Elena Rostova",
            sex="F",
            birth_date="1994-08-22",
            status="active"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)

        # Consent
        consent = Consent(
            profile_id=profile.id,
            purpose="Consentimiento para captura antropométrica, estimación de landmarks y análisis morfológico bajo Ley 29733 / RGPD.",
            version="v1.0",
            status="accepted"
        )
        db.add(consent)

        # Measurements
        m1 = Measurement(profile_id=profile.id, metric="Estatura", value=168.0, unit="cm", method="Estadiómetro de pared", created_by="Dra. Valeria Morales")
        m2 = Measurement(profile_id=profile.id, metric="Peso Corporal", value=62.4, unit="kg", method="Báscula bioimpedancia InBody", created_by="Dra. Valeria Morales")
        m3 = Measurement(profile_id=profile.id, metric="Perímetro Cintura", value=68.5, unit="cm", method="Cinta métrica Cescorf", created_by="Dra. Valeria Morales")
        m4 = Measurement(profile_id=profile.id, metric="Perímetro Cadera", value=94.0, unit="cm", method="Cinta métrica Cescorf", created_by="Dra. Valeria Morales")
        m5 = Measurement(profile_id=profile.id, metric="Perímetro Tórax", value=88.0, unit="cm", method="Cinta métrica Cescorf", created_by="Dra. Valeria Morales")
        m6 = Measurement(profile_id=profile.id, metric="% Grasa Corporal (Estimada)", value=21.2, unit="%", method="Bioimpedancia eléctrica", created_by="Dra. Valeria Morales")
        db.add_all([m1, m2, m3, m4, m5, m6])

        # Media Asset
        media = MediaAsset(
            profile_id=profile.id,
            storage_key=f"profiles/{profile.id}/captures/frontal_demo.jpg",
            view_type="frontal",
            mime="image/jpeg",
            checksum="9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
            status="ready"
        )
        db.add(media)
        db.commit()
        db.refresh(media)

        # Pose Analysis (33 MediaPipe Landmarks)
        sample_landmarks = [
            {"id": 0, "name": "nose", "x": 0.50, "y": 0.12, "z": -0.04, "visibility": 0.99},
            {"id": 11, "name": "left_shoulder", "x": 0.42, "y": 0.25, "z": 0.02, "visibility": 0.98},
            {"id": 12, "name": "right_shoulder", "x": 0.58, "y": 0.25, "z": 0.02, "visibility": 0.98},
            {"id": 13, "name": "left_elbow", "x": 0.36, "y": 0.38, "z": 0.04, "visibility": 0.96},
            {"id": 14, "name": "right_elbow", "x": 0.64, "y": 0.38, "z": 0.04, "visibility": 0.96},
            {"id": 15, "name": "left_wrist", "x": 0.34, "y": 0.52, "z": 0.03, "visibility": 0.94},
            {"id": 16, "name": "right_wrist", "x": 0.66, "y": 0.52, "z": 0.03, "visibility": 0.94},
            {"id": 23, "name": "left_hip", "x": 0.45, "y": 0.52, "z": 0.01, "visibility": 0.97},
            {"id": 24, "name": "right_hip", "x": 0.55, "y": 0.52, "z": 0.01, "visibility": 0.97},
            {"id": 25, "name": "left_knee", "x": 0.44, "y": 0.72, "z": 0.02, "visibility": 0.96},
            {"id": 26, "name": "right_knee", "x": 0.56, "y": 0.72, "z": 0.02, "visibility": 0.96},
            {"id": 27, "name": "left_ankle", "x": 0.43, "y": 0.90, "z": 0.01, "visibility": 0.95},
            {"id": 28, "name": "right_ankle", "x": 0.57, "y": 0.90, "z": 0.01, "visibility": 0.95}
        ]
        flags = {
            "full_body_visible": True,
            "symmetry_score": 0.975,
            "shoulder_tilt_deg": 0.8,
            "pelvis_tilt_deg": -0.4,
            "camera_distance_adequate": True
        }
        analysis = PoseAnalysis(
            media_id=media.id,
            model_version="MediaPipe Pose Landmarker v0.10.14",
            status="completed",
            confidence_score=0.985,
            landmarks_json=json.dumps(sample_landmarks),
            quality_flags=json.dumps(flags)
        )
        db.add(analysis)

        # Simulation
        sim_params = {
            "muscle_delta_kg": 1.5,
            "fat_delta_percent": -3.0,
            "posture_correction_pct": 50,
            "base_weight": 62.4,
            "projected_weight": 61.2,
            "base_waist": 68.5,
            "projected_waist": 66.2,
            "engine": "v1.2-hypo"
        }
        simulation = Simulation(
            profile_id=profile.id,
            title="Proyección de Definición 8 Semanas",
            engine_version="v1.2-hypo",
            status="completed",
            params_json=json.dumps(sim_params)
        )
        db.add(simulation)

        # Audit Log
        audit = AuditEvent(
            actor_id="Dra. Valeria Morales",
            action="SEED_DATABASE",
            resource=f"Profile:{profile.id}",
            details="Inicialización de datos de prueba demostrativos Enterprise",
            outcome="SUCCESS"
        )
        db.add(audit)
        db.commit()

    # 3. Full Enterprise Demo Patient registered since June 2026 (BV-2026-DEMO)
    june_dt = datetime(2026, 6, 15, 9, 30, tzinfo=timezone.utc)
    demo_patient = db.query(Profile).filter(Profile.display_code == "BV-2026-DEMO").first()
    if not demo_patient:
        demo_patient = Profile(
            display_code="BV-2026-DEMO",
            display_name="Alejandro Mendoza",
            sex="M",
            birth_date="1988-05-14",
            notes="Paciente demo corporativo registrado desde junio 2026. Expediente longitudinal completo (Jun-Nov 2026) con antropometría, capturas en 3 planos, análisis MediaPipe, simulaciones morfológicas e informes clínicos.",
            status="active",
            created_at=june_dt,
        )
        db.add(demo_patient)
        db.commit()
        db.refresh(demo_patient)

    if db.query(Measurement).filter(Measurement.profile_id == demo_patient.id).count() == 0:
        # Consentimiento vigente desde junio 2026
        demo_consent = db.query(Consent).filter(Consent.profile_id == demo_patient.id).first()
        if not demo_consent:
            demo_consent = Consent(
                profile_id=demo_patient.id,
                purpose="Consentimiento integral para captura antropométrica, análisis IA y simulaciones bajo Ley 29733 / RGPD.",
                version="v1.0",
                status="accepted",
                accepted_at=datetime(2026, 6, 15, 9, 35, tzinfo=timezone.utc),
            )
            db.add(demo_consent)
            db.flush()

        # Mediciones longitudinales Jun -> Nov 2026 (6 meses completos)
        monthly_series = [
            (datetime(2026, 6, 15, 10, 0, tzinfo=timezone.utc), 86.4, 96.0, 102.0, 103.5, 33.4, 56.2, 26.2, 34.1),
            (datetime(2026, 7, 15, 10, 15, tzinfo=timezone.utc), 84.8, 94.2, 101.2, 103.2, 33.7, 56.4, 24.9, 34.6),
            (datetime(2026, 8, 15, 10, 10, tzinfo=timezone.utc), 83.1, 92.4, 100.4, 103.0, 34.0, 56.6, 23.5, 35.1),
            (datetime(2026, 9, 15, 10, 20, tzinfo=timezone.utc), 81.5, 90.5, 99.6, 102.9, 34.3, 56.8, 22.1, 35.6),
            (datetime(2026, 10, 15, 10, 5, tzinfo=timezone.utc), 79.9, 88.8, 98.8, 102.8, 34.6, 57.0, 20.8, 36.2),
            (datetime(2026, 11, 15, 10, 30, tzinfo=timezone.utc), 78.4, 87.0, 98.0, 102.6, 34.9, 57.2, 19.4, 36.8),
        ]

        # Estatura inicial + mensualidad
        db.add(Measurement(
            profile_id=demo_patient.id,
            metric="Estatura",
            value=176.0,
            unit="cm",
            method="Estadiómetro de pared",
            measured_at=june_dt,
            created_by="Dra. Valeria Morales",
        ))

        first_waist = None
        for idx, (dt, weight, waist, hip, chest, arm, thigh, fat, muscle) in enumerate(monthly_series):
            m_w = Measurement(profile_id=demo_patient.id, metric="Peso Corporal", value=weight, unit="kg", method="Báscula bioimpedancia InBody 770", measured_at=dt, created_by="Dra. Valeria Morales")
            m_wa = Measurement(profile_id=demo_patient.id, metric="Perímetro Cintura", value=waist, unit="cm", method="Cinta métrica Cescorf", measured_at=dt, created_by="Dra. Valeria Morales")
            m_h = Measurement(profile_id=demo_patient.id, metric="Perímetro Cadera", value=hip, unit="cm", method="Cinta métrica Cescorf", measured_at=dt, created_by="Dra. Valeria Morales")
            m_c = Measurement(profile_id=demo_patient.id, metric="Perímetro Tórax", value=chest, unit="cm", method="Cinta métrica Cescorf", measured_at=dt, created_by="Dra. Valeria Morales")
            m_a = Measurement(profile_id=demo_patient.id, metric="Perímetro Brazo Relajado", value=arm, unit="cm", method="Cinta métrica Cescorf", measured_at=dt, created_by="Dra. Valeria Morales")
            m_t = Measurement(profile_id=demo_patient.id, metric="Perímetro Muslo Medio", value=thigh, unit="cm", method="Cinta métrica Cescorf", measured_at=dt, created_by="Dra. Valeria Morales")
            m_f = Measurement(profile_id=demo_patient.id, metric="% Grasa Corporal (Estimada)", value=fat, unit="%", method="Bioimpedancia multifrecuencia", measured_at=dt, created_by="Dra. Valeria Morales")
            m_mu = Measurement(profile_id=demo_patient.id, metric="Masa Muscular Esquelética", value=muscle, unit="kg", method="Bioimpedancia multifrecuencia", measured_at=dt, created_by="Dra. Valeria Morales")
            db.add_all([m_w, m_wa, m_h, m_c, m_a, m_t, m_f, m_mu])
            if idx == 0:
                db.flush()
                first_waist = m_wa

        if first_waist:
            db.add(Measurement(
                profile_id=demo_patient.id,
                metric="Perímetro Cintura",
                value=95.6,
                unit="cm",
                method="Cinta métrica Cescorf (Rectificado)",
                measured_at=datetime(2026, 6, 15, 11, 0, tzinfo=timezone.utc),
                created_by="Dra. Valeria Morales",
                is_correction=True,
                correction_reason="Rectificación tras segunda toma en espiración suave",
                original_id=first_waist.id,
            ))

        # Capturas 3 vistas (Frontal, Lateral, Posterior) desde junio a noviembre
        media_frontal = MediaAsset(
            profile_id=demo_patient.id,
            storage_key=f"profiles/{demo_patient.id}/captures/2026_06_frontal.jpg",
            view_type="frontal",
            mime="image/jpeg",
            checksum="a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0",
            status="ready",
            uploaded_at=datetime(2026, 6, 15, 10, 30, tzinfo=timezone.utc),
        )
        media_lateral = MediaAsset(
            profile_id=demo_patient.id,
            storage_key=f"profiles/{demo_patient.id}/captures/2026_08_lateral.jpg",
            view_type="lateral",
            mime="image/jpeg",
            checksum="b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef1",
            status="ready",
            uploaded_at=datetime(2026, 8, 15, 10, 35, tzinfo=timezone.utc),
        )
        media_posterior = MediaAsset(
            profile_id=demo_patient.id,
            storage_key=f"profiles/{demo_patient.id}/captures/2026_11_posterior.jpg",
            view_type="posterior",
            mime="image/jpeg",
            checksum="c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef2",
            status="ready",
            uploaded_at=datetime(2026, 11, 15, 10, 45, tzinfo=timezone.utc),
        )
        db.add_all([media_frontal, media_lateral, media_posterior])
        db.commit()
        db.refresh(media_frontal)
        db.refresh(media_lateral)
        db.refresh(media_posterior)

        landmarks_frontal = [
            {"id": 0, "name": "nose", "x": 0.50, "y": 0.12, "z": -0.04, "visibility": 0.99},
            {"id": 2, "name": "left_eye", "x": 0.48, "y": 0.11, "z": -0.04, "visibility": 0.99},
            {"id": 5, "name": "right_eye", "x": 0.52, "y": 0.11, "z": -0.04, "visibility": 0.99},
            {"id": 11, "name": "left_shoulder", "x": 0.41, "y": 0.25, "z": 0.02, "visibility": 0.98},
            {"id": 12, "name": "right_shoulder", "x": 0.59, "y": 0.25, "z": 0.02, "visibility": 0.98},
            {"id": 13, "name": "left_elbow", "x": 0.36, "y": 0.39, "z": 0.04, "visibility": 0.97},
            {"id": 14, "name": "right_elbow", "x": 0.64, "y": 0.39, "z": 0.04, "visibility": 0.97},
            {"id": 15, "name": "left_wrist", "x": 0.34, "y": 0.53, "z": 0.03, "visibility": 0.95},
            {"id": 16, "name": "right_wrist", "x": 0.66, "y": 0.53, "z": 0.03, "visibility": 0.95},
            {"id": 23, "name": "left_hip", "x": 0.44, "y": 0.51, "z": 0.01, "visibility": 0.98},
            {"id": 24, "name": "right_hip", "x": 0.56, "y": 0.51, "z": 0.01, "visibility": 0.98},
            {"id": 25, "name": "left_knee", "x": 0.43, "y": 0.71, "z": 0.02, "visibility": 0.97},
            {"id": 26, "name": "right_knee", "x": 0.57, "y": 0.71, "z": 0.02, "visibility": 0.97},
            {"id": 27, "name": "left_ankle", "x": 0.42, "y": 0.89, "z": 0.01, "visibility": 0.96},
            {"id": 28, "name": "right_ankle", "x": 0.58, "y": 0.89, "z": 0.01, "visibility": 0.96},
        ]
        landmarks_lateral = [
            {"id": 0, "name": "nose", "x": 0.43, "y": 0.12, "z": 0.05, "visibility": 0.98},
            {"id": 7, "name": "ear_tragus", "x": 0.49, "y": 0.13, "z": 0.00, "visibility": 0.99},
            {"id": 11, "name": "shoulder_acromion", "x": 0.50, "y": 0.26, "z": 0.00, "visibility": 0.98},
            {"id": 13, "name": "elbow", "x": 0.48, "y": 0.40, "z": 0.02, "visibility": 0.96},
            {"id": 15, "name": "wrist", "x": 0.46, "y": 0.53, "z": 0.03, "visibility": 0.95},
            {"id": 23, "name": "greater_trochanter", "x": 0.51, "y": 0.52, "z": 0.00, "visibility": 0.98},
            {"id": 25, "name": "knee_lateral_condyle", "x": 0.50, "y": 0.71, "z": 0.01, "visibility": 0.97},
            {"id": 27, "name": "lateral_malleolus", "x": 0.52, "y": 0.89, "z": 0.00, "visibility": 0.96},
        ]
        landmarks_posterior = [
            {"id": 0, "name": "inion_occiput", "x": 0.50, "y": 0.12, "z": 0.00, "visibility": 0.99},
            {"id": 11, "name": "left_scapula_spine", "x": 0.42, "y": 0.26, "z": 0.01, "visibility": 0.98},
            {"id": 12, "name": "right_scapula_spine", "x": 0.58, "y": 0.26, "z": 0.01, "visibility": 0.98},
            {"id": 23, "name": "left_psis", "x": 0.46, "y": 0.51, "z": 0.00, "visibility": 0.97},
            {"id": 24, "name": "right_psis", "x": 0.54, "y": 0.51, "z": 0.00, "visibility": 0.97},
            {"id": 25, "name": "left_popliteal", "x": 0.44, "y": 0.71, "z": 0.00, "visibility": 0.96},
            {"id": 26, "name": "right_popliteal", "x": 0.56, "y": 0.71, "z": 0.00, "visibility": 0.96},
            {"id": 27, "name": "left_calcaneus", "x": 0.43, "y": 0.90, "z": 0.00, "visibility": 0.95},
            {"id": 28, "name": "right_calcaneus", "x": 0.57, "y": 0.90, "z": 0.00, "visibility": 0.95},
        ]

        pa_frontal = PoseAnalysis(
            media_id=media_frontal.id,
            model_version="MediaPipe Pose Landmarker v0.10.14",
            status="approved",
            confidence_score=0.986,
            landmarks_json=json.dumps(landmarks_frontal),
            quality_flags=json.dumps({
                "view": "frontal",
                "full_body_visible": True,
                "symmetry_score": 0.968,
                "shoulder_tilt_deg": 1.1,
                "pelvis_tilt_deg": -0.6,
                "camera_distance_adequate": True,
            }),
            review_notes="Alineación coronal óptima. Leve descenso escapular derecho compensado en controles posteriores.",
            reviewed_at=datetime(2026, 6, 15, 11, 15, tzinfo=timezone.utc),
            processed_at=datetime(2026, 6, 15, 10, 32, tzinfo=timezone.utc),
        )
        pa_lateral = PoseAnalysis(
            media_id=media_lateral.id,
            model_version="MediaPipe Pose Landmarker v0.10.14",
            status="approved",
            confidence_score=0.979,
            landmarks_json=json.dumps(landmarks_lateral),
            quality_flags=json.dumps({
                "view": "lateral",
                "full_body_visible": True,
                "craniovertebral_angle_deg": 49.4,
                "forward_head_posture_cm": 1.6,
                "lumbar_lordosis_deg": 33.2,
                "plumb_line_deviation_cm": 1.5,
                "symmetry_score": 0.954,
            }),
            review_notes="Mejoría en ángulo craneovertebral (+2.1°) respecto a línea base de junio.",
            reviewed_at=datetime(2026, 8, 15, 11, 20, tzinfo=timezone.utc),
            processed_at=datetime(2026, 8, 15, 10, 38, tzinfo=timezone.utc),
        )
        pa_posterior = PoseAnalysis(
            media_id=media_posterior.id,
            model_version="MediaPipe Pose Landmarker v0.10.14",
            status="completed",
            confidence_score=0.991,
            landmarks_json=json.dumps(landmarks_posterior),
            quality_flags=json.dumps({
                "view": "posterior",
                "full_body_visible": True,
                "scapular_height_diff_cm": 0.5,
                "spine_axial_deviation_mm": 1.8,
                "calcaneal_valgus_deg": 2.4,
                "symmetry_score": 0.982,
            }),
            processed_at=datetime(2026, 11, 15, 10, 48, tzinfo=timezone.utc),
        )
        db.add_all([pa_frontal, pa_lateral, pa_posterior])

        # Simulaciones guardadas
        sim1 = Simulation(
            profile_id=demo_patient.id,
            title="Plan Metabólico Jun–Oct (-6 kg grasa visceral)",
            engine_version="bodyvision-morph 1.0.0",
            status="completed",
            params_json=json.dumps({
                "base_weight": 86.4,
                "target_weight": 80.0,
                "fat_delta_pct": -5.5,
                "muscle_delta_pct": 4,
                "base_bmi": 27.9,
                "sim_bmi": 25.8,
                "waist_delta_cm": -9.1,
                "engine": "bodyvision-morph 1.0.0",
            }),
            created_at=datetime(2026, 7, 2, 16, 0, tzinfo=timezone.utc),
        )
        sim2 = Simulation(
            profile_id=demo_patient.id,
            title="Meta Q1 2027 · 75 kg con +6% músculo",
            engine_version="bodyvision-morph 1.0.0",
            status="completed",
            params_json=json.dumps({
                "base_weight": 78.4,
                "target_weight": 75.0,
                "fat_delta_pct": -3.5,
                "muscle_delta_pct": 6,
                "base_bmi": 25.3,
                "sim_bmi": 24.2,
                "waist_delta_cm": -5.2,
                "engine": "bodyvision-morph 1.0.0",
            }),
            created_at=datetime(2026, 10, 20, 14, 15, tzinfo=timezone.utc),
        )
        db.add_all([sim1, sim2])

        # Informes clínicos guardados
        rep1 = Report(
            profile_id=demo_patient.id,
            title="Evaluación Basal Antropométrica y Postural — Junio 2026",
            period="Junio 2026",
            generated_at=datetime(2026, 6, 15, 12, 0, tzinfo=timezone.utc),
            source_refs=f"Profile:{demo_patient.id};Measurements:9;Consent:{demo_consent.id}",
            summary_json=json.dumps({
                "measurements_count": 9,
                "has_active_consent": True,
                "consent_version": "v1.0",
                "latest_symmetry": "96.8%",
                "operator": "Dra. Valeria Morales",
            }),
        )
        rep2 = Report(
            profile_id=demo_patient.id,
            title="Informe Evolutivo Semestral Jun–Nov 2026",
            period="Junio - Noviembre 2026",
            generated_at=datetime(2026, 11, 16, 9, 45, tzinfo=timezone.utc),
            source_refs=f"Profile:{demo_patient.id};Measurements:50;Consent:{demo_consent.id}",
            summary_json=json.dumps({
                "measurements_count": 50,
                "has_active_consent": True,
                "consent_version": "v1.0",
                "latest_symmetry": "98.2%",
                "operator": "Dra. Valeria Morales",
            }),
        )
        db.add_all([rep1, rep2])

        # Trazabilidad de auditoría Jun–Nov 2026
        audit_events = [
            AuditEvent(actor_id="Dra. Valeria Morales", action="CREATE_PROFILE", resource=f"Profile:{demo_patient.id}", details="Alta de expediente demo BV-2026-DEMO (Junio 2026)", outcome="SUCCESS", timestamp=june_dt),
            AuditEvent(actor_id="Dra. Valeria Morales", action="SIGN_CONSENT", resource=f"Profile:{demo_patient.id}:Consent", details="Consentimiento Ley 29733 v1.0 aceptado", outcome="SUCCESS", timestamp=datetime(2026, 6, 15, 9, 35, tzinfo=timezone.utc)),
            AuditEvent(actor_id="Dra. Valeria Morales", action="RECORD_MEASUREMENT", resource=f"Profile:{demo_patient.id}:Measurement", details="Serie basal Jun 2026: 86.4 kg · 26.2% grasa", outcome="SUCCESS", timestamp=datetime(2026, 6, 15, 10, 5, tzinfo=timezone.utc)),
            AuditEvent(actor_id="MediaPipe Daemon Service", action="RUN_ANALYSIS", resource=f"Media:{media_frontal.id}:Pose", details="Análisis coronal aprobado (98.6% confianza)", outcome="SUCCESS", timestamp=datetime(2026, 6, 15, 10, 32, tzinfo=timezone.utc)),
            AuditEvent(actor_id="Dra. Valeria Morales", action="CREATE_SIMULATION", resource=f"Profile:{demo_patient.id}:Simulation", details="Escenario: Meta Q1 2027 · 75 kg con +6% músculo", outcome="SUCCESS", timestamp=datetime(2026, 10, 20, 14, 15, tzinfo=timezone.utc)),
            AuditEvent(actor_id="Dra. Valeria Morales", action="RECORD_MEASUREMENT", resource=f"Profile:{demo_patient.id}:Measurement", details="Control Nov 2026: 78.4 kg · 19.4% grasa (-8.0 kg total)", outcome="SUCCESS", timestamp=datetime(2026, 11, 15, 10, 30, tzinfo=timezone.utc)),
            AuditEvent(actor_id="Dra. Valeria Morales", action="EXPORT_REPORT", resource=f"Profile:{demo_patient.id}:Report", details="Informe Evolutivo Semestral Jun–Nov 2026", outcome="SUCCESS", timestamp=datetime(2026, 11, 16, 9, 45, tzinfo=timezone.utc)),
        ]
        db.add_all(audit_events)
        db.commit()
        print("Seed completado exitosamente (incluye paciente demo BV-2026-DEMO desde Junio 2026).")

    db.close()

if __name__ == "__main__":
    seed()
