"""Pruebas de integración FastAPI + PostgreSQL RLS + Storage local + SSE + OR-Tools + PDI."""

import hashlib
import uuid

import psycopg
import pytest
from fastapi.testclient import TestClient

from api.config import DATABASE_URL
from api.main import app
from api.realtime import realtime_bus
from api.security import hash_password

client = TestClient(app)


def _create_temp_user(email: str, role_code: str, pwd: str, must_change: bool, program_codes: list[str] | None = None) -> str:
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.users (email, full_name, role_code, process_code, password_hash, must_change_password, is_active)
                VALUES (%s, %s, %s, 'PM01', %s, %s, true)
                ON CONFLICT (email) DO UPDATE SET
                    role_code = EXCLUDED.role_code,
                    password_hash = EXCLUDED.password_hash,
                    must_change_password = EXCLUDED.must_change_password,
                    is_active = true,
                    failed_login_attempts = 0
                RETURNING id::text
                """,
                (email, f"Test {role_code}", role_code, hash_password(pwd), must_change),
            )
            uid = cur.fetchone()[0]
            cur.execute("DELETE FROM public.user_program_scopes WHERE user_id = %s", (uid,))
            for pc in program_codes or []:
                cur.execute("SELECT id FROM public.programs WHERE code = %s", (pc,))
                pid = cur.fetchone()[0]
                cur.execute(
                    "INSERT INTO public.user_program_scopes (user_id, program_id, can_write) VALUES (%s,%s,true)",
                    (uid, pid),
                )
        conn.commit()
    return uid


def _delete_temp_user(uid: str):
    """Limpia datos sintéticos y desactiva el usuario (respeta inmutabilidad real de audit_logs)."""
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM public.metric_measurements WHERE recorded_by = %s", (uid,))
            cur.execute("DELETE FROM public.evidence_submissions WHERE submitted_by = %s", (uid,))
            cur.execute("DELETE FROM public.evidence_files WHERE uploaded_by = %s", (uid,))
            cur.execute("DELETE FROM public.student_enrollments WHERE batch_id IN (SELECT id FROM public.student_enrollment_batches WHERE uploaded_by = %s)", (uid,))
            cur.execute("DELETE FROM public.student_enrollment_batches WHERE uploaded_by = %s", (uid,))
            cur.execute("DELETE FROM public.pdi_activities WHERE responsible_user_id = %s", (uid,))
            cur.execute("DELETE FROM public.timetable_runs WHERE requested_by = %s", (uid,))
            cur.execute("DELETE FROM public.arco_requests WHERE user_id = %s", (uid,))
            cur.execute("DELETE FROM public.consent_records WHERE user_id = %s", (uid,))
            cur.execute("UPDATE public.users SET is_active = false WHERE id = %s", (uid,))
        conn.commit()


def _login(email: str, password: str) -> dict:
    r = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return r.json()


def test_health_endpoint():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["db_connected"] is True


def test_must_change_password_and_refresh_rotation():
    email = "test.e2e.pwd@erp.tecnologicadeloriente.edu.co"
    pwd1 = "TempClave#2026!Aa"
    pwd2 = "NuevaClave#2026!Bb"
    uid = _create_temp_user(email, "planeacion_pdi", pwd1, must_change=True)
    try:
        tok = _login(email, pwd1)
        assert tok["must_change_password"] is True
        hdr = {"Authorization": f"Bearer {tok['access_token']}"}

        # Bloqueado antes de cambiar clave
        r_blocked = client.get("/api/v1/dashboard/summary", headers=hdr)
        assert r_blocked.status_code == 403
        assert "must_change_password_required" in r_blocked.text

        # Cambio obligatorio de contraseña
        r_chg = client.post(
            "/api/v1/auth/change-password",
            headers=hdr,
            json={"current_password": pwd1, "new_password": pwd2},
        )
        assert r_chg.status_code == 200

        # Refresh token rotativo (y bloqueo por reúso del viejo)
        r_ref = client.post("/api/v1/auth/refresh", json={"refresh_token": tok["refresh_token"]})
        assert r_ref.status_code == 200
        new_hdr = {"Authorization": f"Bearer {r_ref.json()['access_token']}"}
        assert client.get("/api/v1/dashboard/summary", headers=new_hdr).status_code == 200

        r_reuse = client.post("/api/v1/auth/refresh", json={"refresh_token": tok["refresh_token"]})
        assert r_reuse.status_code == 401
    finally:
        _delete_temp_user(uid)


def test_full_compliance_upload_realtime_and_rls_isolation():
    tag = uuid.uuid4().hex[:8]
    email = "test.e2e.coord@erp.tecnologicadeloriente.edu.co"
    pwd = "CoordClave#2026!Cc"
    uid = _create_temp_user(email, "coordinacion_programa", pwd, must_change=False, program_codes=["ING-SOFT-VIRT"])

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id::text FROM public.programs WHERE code = 'ING-SOFT-VIRT'")
            ing_prog = cur.fetchone()[0]
            cur.execute("SELECT id::text FROM public.programs WHERE code = 'DERECHO-VIRT'")
            der_prog = cur.fetchone()[0]
            cur.execute("SELECT id::text FROM public.academic_periods WHERE is_active = true LIMIT 1")
            period_id = cur.fetchone()[0]
            cur.execute("SELECT id::text FROM public.kpi_definitions WHERE code = 'SGI-CUR-01'")
            kpi_id = cur.fetchone()[0]

    try:
        tok = _login(email, pwd)
        hdr = {"Authorization": f"Bearer {tok['access_token']}"}

        # 1) Subir evidencia PDF sintética con URL firmada local y SHA-256
        pdf_bytes = b"%PDF-1.4\n%Evidencia sintetica syllabus Ing Software\n"
        pdf_sha = hashlib.sha256(pdf_bytes).hexdigest()
        r_url = client.post(
            "/api/v1/evidences/upload-url",
            headers=hdr,
            json={
                "filename": "syllabus_ing_soft_2026.pdf",
                "mime_type": "application/pdf",
                "size_bytes": len(pdf_bytes),
                "sha256_hex": pdf_sha,
            },
        )
        assert r_url.status_code == 200, r_url.text
        upload_path = r_url.json()["upload_url"].replace("http://testserver", "")
        r_put = client.put(upload_path, headers=hdr, content=pdf_bytes)
        assert r_put.status_code == 200, r_put.text
        ev_file_id = r_put.json()["id"]

        # 2) Registrar envío de evidencia en su programa autorizado
        r_ev = client.post(
            "/api/v1/evidences",
            headers=hdr,
            json={
                "kpi_id": kpi_id,
                "program_id": ing_prog,
                "period_id": period_id,
                "process_code": "PM01",
                "evidence_file_id": ev_file_id,
                "title": "Cargue Syllabus 2026-2",
                "normative_ref": "Decreto 1330/2019 · ISO 9001:2026",
            },
        )
        assert r_ev.status_code == 201, r_ev.text
        ev_sub_id = r_ev.json()["id"]

        # 3) Registrar medición cuantitativa -> dispara trigger KPI + evento SSE
        events_before = len(realtime_bus.recent_events)
        r_meas = client.post(
            "/api/v1/measurements",
            headers=hdr,
            json={
                "kpi_id": kpi_id,
                "program_id": ing_prog,
                "period_id": period_id,
                "process_code": "PM01",
                "numerator": 47,
                "denominator": 48,
                "measured_value": 97.92,
                "evidence_submission_id": ev_sub_id,
                "notes": "Verificación automática syllabus",
            },
        )
        assert r_meas.status_code == 201, r_meas.text
        snap = r_meas.json()
        assert snap["semaphore"] == "verde"
        assert float(snap["progress_pct"]) == pytest.approx(97.92, rel=1e-2)
        assert len(realtime_bus.recent_events) > events_before

        # 4) Prueba negativa API + RLS: intento de escribir en Derecho Virtual -> 403
        r_forb = client.post(
            "/api/v1/measurements",
            headers=hdr,
            json={
                "kpi_id": kpi_id,
                "program_id": der_prog,
                "period_id": period_id,
                "process_code": "PM01",
                "measured_value": 50.0,
            },
        )
        assert r_forb.status_code == 403

        # 5) Matrícula masiva en su programa (OK) y en otro programa (403)
        r_enr = client.post(
            "/api/v1/enrollments/bulk-import",
            headers=hdr,
            json={
                "program_id": ing_prog,
                "period_id": period_id,
                "modality": "virtual",
                "file_name": "matriculas_soft.csv",
                "sha256_hex": hashlib.sha256(b"csv-soft").hexdigest(),
                "rows": [
                    {"student_code": f"SW-{tag}-1", "student_ref_hash": hashlib.sha256(f"S1-{tag}".encode()).hexdigest(), "semester_level": 1, "enrollment_status": "nuevo"},
                    {"student_code": f"SW-{tag}-2", "student_ref_hash": hashlib.sha256(f"S2-{tag}".encode()).hexdigest(), "semester_level": 2, "enrollment_status": "rematriculado"},
                ],
            },
        )
        assert r_enr.status_code == 201, r_enr.text
        assert r_enr.json()["rows_loaded"] == 2

        r_enr_bad = client.post(
            "/api/v1/enrollments/bulk-import",
            headers=hdr,
            json={
                "program_id": der_prog,
                "period_id": period_id,
                "modality": "virtual",
                "file_name": "indebido.csv",
                "sha256_hex": hashlib.sha256(b"bad").hexdigest(),
                "rows": [{"student_code": "X1", "student_ref_hash": hashlib.sha256(b"X1").hexdigest()}],
            },
        )
        assert r_enr_bad.status_code == 403

        # 6) Habeas Data Ley 1581
        r_cons = client.post(
            "/api/v1/habeas-data/consent",
            headers=hdr,
            json={"subject_ref_hash": hashlib.sha256(email.encode()).hexdigest(), "policy_version": "2026-v1", "purpose": "Gestión académica ERP", "accepted": True},
        )
        assert r_cons.status_code == 201
        r_arco = client.post(
            "/api/v1/habeas-data/arco",
            headers=hdr,
            json={"request_type": "consulta", "description": "Solicitud de consulta de datos personales de prueba"},
        )
        assert r_arco.status_code == 201
    finally:
        with psycopg.connect(DATABASE_URL) as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM public.kpi_snapshots WHERE scope_key = %s", (ing_prog,))
            conn.commit()
        _delete_temp_user(uid)


def test_pdi_cascade_and_ortools_rbac():
    vice_email = "test.e2e.vice@erp.tecnologicadeloriente.edu.co"
    bien_email = "test.e2e.bien@erp.tecnologicadeloriente.edu.co"
    pwd = "RoleClave#2026!Dd"
    vice_id = _create_temp_user(vice_email, "vicerrectoria_academica", pwd, must_change=False)
    bien_id = _create_temp_user(bien_email, "bienestar", pwd, must_change=False)

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id::text FROM public.academic_periods WHERE is_active = true LIMIT 1")
            period_id = cur.fetchone()[0]

    try:
        vice_hdr = {"Authorization": f"Bearer {_login(vice_email, pwd)['access_token']}"}
        bien_hdr = {"Authorization": f"Bearer {_login(bien_email, pwd)['access_token']}"}

        # Cascada PDI 2025-2030 accesible
        r_pdi = client.get("/api/v1/pdi/cascade", headers=vice_hdr)
        assert r_pdi.status_code == 200
        assert len(r_pdi.json()["pillars"]) == 5

        # OR-Tools autorizado para vicerrectoria_academica
        solve_body = {
            "period_id": period_id,
            "max_seconds": 5,
            "sections": [{"section_id": "G1", "course_code": "ADM1", "modality": "presencial", "expected_enrollment": 30, "weekly_blocks": 1}],
            "rooms": [{"room_id": "A1", "code": "SEDE-A-101", "room_type": "aula", "capacity": 40}],
            "instructors": [{"instructor_id": "D1", "name": "Prof 1", "dedication": "TC"}],
        }
        r_ok = client.post("/api/v1/timetable/solve", headers=vice_hdr, json=solve_body)
        assert r_ok.status_code == 200, r_ok.text
        assert r_ok.json()["status"] in ("optimo", "factible")
        assert r_ok.json()["hard_conflicts"] == 0

        # Bienestar NO puede ejecutar OR-Tools -> 403
        r_deny = client.post("/api/v1/timetable/solve", headers=bien_hdr, json=solve_body)
        assert r_deny.status_code == 403
    finally:
        _delete_temp_user(vice_id)
        _delete_temp_user(bien_id)
