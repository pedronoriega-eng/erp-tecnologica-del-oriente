"""Backend FastAPI v1.1.0 — ERP Integral Corporación Escuela Tecnológica del Oriente.

Implementa las 29 rutas de `contracts/openapi.yaml` v1.1.0 + canal SSE en tiempo real
`/api/v1/dashboard/stream` + carga local verificada por SHA-256 en `_local_storage/`.
Todas las operaciones de negocio corren sobre PostgreSQL con RLS forzado (`erp_app_user`).
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import psycopg
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from api.config import (
    ALLOWED_MIME_TYPES,
    CORS_ORIGINS,
    LOCAL_STORAGE_DIR,
    MAX_UPLOAD_BYTES,
    REFRESH_EXPIRE_DAYS,
)
from api.db import get_admin_conn, get_rls_conn
from api.realtime import format_sse, realtime_bus
from api.schemas import (
    ArcoCreate,
    BulkEnrollmentImportRequest,
    ChangePasswordRequest,
    ConsentCreate,
    EvidenceCreate,
    EvidenceReviewRequest,
    ImprovementPlanCreate,
    LoginRequest,
    MeasurementCreate,
    OfferProjectionRequest,
    PdiActivityCreate,
    PdiActivityPatch,
    PdiPillarCreate,
    RefreshRequest,
    TimetableSolveRequest,
    UploadUrlRequest,
)
from api.security import (
    check_login_rate_limit,
    create_access_token,
    generate_refresh_token,
    get_current_user,
    get_current_user_allow_pwd_change,
    hash_password,
    log_audit_event,
    require_roles,
    sha256_text,
    verify_password,
)
from scheduler.ortools_solver import (
    project_academic_offer,
    project_consolidated_offer_2027,
    solve_timetable,
)

logger = logging.getLogger("erp_to.api")
logging.basicConfig(level=logging.INFO, format="%(message)s")

app = FastAPI(
    title="API ERP Integral — Corporación Escuela Tecnológica del Oriente",
    version="1.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# Tokens temporales firmados para subida local en _local_storage/ (expiran en 10 min)
_PENDING_LOCAL_UPLOADS: dict[str, dict[str, Any]] = {}


@app.middleware("http")
async def security_and_logging_middleware(request: Request, call_next):
    req_id = str(uuid.uuid4())[:12]
    t0 = time.perf_counter()
    response: Response = await call_next(request)
    dur_ms = round((time.perf_counter() - t0) * 1000, 2)
    response.headers["X-Request-Id"] = req_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    logger.info(
        json.dumps(
            {
                "event": "http_request",
                "req_id": req_id,
                "method": request.method,
                "path": request.url.path,
                "status": response.status_code,
                "duration_ms": dur_ms,
            },
            ensure_ascii=False,
        )
    )
    return response


def _handle_rls_error(exc: Exception) -> None:
    if isinstance(exc, psycopg.errors.InsufficientPrivilege):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acceso denegado por política de aislamiento RLS (rol o programa fuera de alcance).",
        )
    if isinstance(exc, psycopg.errors.UniqueViolation):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registro duplicado para la clave única especificada.",
        )
    if isinstance(exc, psycopg.errors.ForeignKeyViolation):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Referencia inválida a entidad relacionada.",
        )
    raise exc


# -----------------------------------------------------------------------------
# 1. SALUD
# -----------------------------------------------------------------------------

@app.get("/api/v1/health")
def health_check():
    db_ok = False
    try:
        with get_admin_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
                db_ok = cur.fetchone() is not None
    except Exception:
        db_ok = False
    return {"status": "ok" if db_ok else "degraded", "version": "1.1.0", "db_connected": db_ok}


# -----------------------------------------------------------------------------
# 2. AUTENTICACIÓN ZERO-TRUST (ARGON2ID + JWT + REFRESH ROTATIVO)
# -----------------------------------------------------------------------------

@app.post("/api/v1/auth/login")
def login(payload: LoginRequest, request: Request):
    ip = request.client.host if request.client else "local"
    check_login_rate_limit(f"{ip}:{payload.email.lower()}")

    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, email, full_name, role_code, process_code,
                       password_hash, must_change_password, is_active, locked_until
                  FROM public.users
                 WHERE lower(email) = lower(%s)
                """,
                (payload.email,),
            )
            user = cur.fetchone()
            if not user or not user["is_active"]:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales inválidas.")
            if user["locked_until"] and user["locked_until"] > datetime.now(timezone.utc):
                raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Cuenta bloqueada temporalmente.")
            if not verify_password(user["password_hash"], payload.password):
                cur.execute(
                    "UPDATE public.users SET failed_login_attempts = failed_login_attempts + 1 WHERE id = %s",
                    (user["id"],),
                )
                conn.commit()
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales inválidas.")

            access_token, expires_in = create_access_token(user)
            refresh_raw, refresh_hash = generate_refresh_token()
            family_id = str(uuid.uuid4())
            expires_at = datetime.now(timezone.utc) + timedelta(days=REFRESH_EXPIRE_DAYS)

            cur.execute(
                "UPDATE public.users SET failed_login_attempts = 0, last_login_at = now() WHERE id = %s",
                (user["id"],),
            )
            cur.execute(
                """
                INSERT INTO public.refresh_sessions (user_id, token_sha256, family_id, expires_at)
                VALUES (%s, %s, %s, %s)
                """,
                (user["id"], refresh_hash, family_id, expires_at),
            )
            log_audit_event(
                cur, str(user["id"]), user["role_code"], "AUTH_LOGIN", "users", str(user["id"]), {"email": user["email"]}
            )
        conn.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_raw,
        "token_type": "bearer",
        "expires_in": expires_in,
        "must_change_password": bool(user["must_change_password"]),
    }


@app.post("/api/v1/auth/refresh")
def refresh_session(payload: RefreshRequest):
    token_hash = sha256_text(payload.refresh_token)
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT rs.id, rs.user_id, rs.family_id, rs.expires_at, rs.revoked_at,
                       u.email, u.role_code, u.process_code, u.must_change_password, u.is_active
                  FROM public.refresh_sessions rs
                  JOIN public.users u ON u.id = rs.user_id
                 WHERE rs.token_sha256 = %s
                """,
                (token_hash,),
            )
            sess = cur.fetchone()
            if not sess or not sess["is_active"]:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token inválido.")
            if sess["revoked_at"] is not None:
                # Reúso detectado -> revocar toda la familia de sesiones
                cur.execute("UPDATE public.refresh_sessions SET revoked_at = now() WHERE family_id = %s", (sess["family_id"],))
                conn.commit()
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión revocada por reúso de token.")
            if sess["expires_at"] <= datetime.now(timezone.utc):
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token expirado.")

            # Rotación atómica
            cur.execute("UPDATE public.refresh_sessions SET revoked_at = now() WHERE id = %s", (sess["id"],))
            new_raw, new_hash = generate_refresh_token()
            cur.execute(
                """
                INSERT INTO public.refresh_sessions (user_id, token_sha256, family_id, expires_at)
                VALUES (%s, %s, %s, %s)
                """,
                (sess["user_id"], new_hash, sess["family_id"], datetime.now(timezone.utc) + timedelta(days=REFRESH_EXPIRE_DAYS)),
            )
            user_ctx = {
                "id": sess["user_id"],
                "email": sess["email"],
                "role_code": sess["role_code"],
                "process_code": sess["process_code"],
                "must_change_password": sess["must_change_password"],
            }
            access_token, expires_in = create_access_token(user_ctx)
        conn.commit()

    return {
        "access_token": access_token,
        "refresh_token": new_raw,
        "token_type": "bearer",
        "expires_in": expires_in,
        "must_change_password": bool(sess["must_change_password"]),
    }


@app.post("/api/v1/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(user: dict[str, Any] = Depends(get_current_user_allow_pwd_change)):
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE public.refresh_sessions SET revoked_at = now() WHERE user_id = %s AND revoked_at IS NULL",
                (user["id"],),
            )
            log_audit_event(cur, user["id"], user["role_code"], "AUTH_LOGOUT", "users", user["id"], {})
        conn.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post("/api/v1/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    user: dict[str, Any] = Depends(get_current_user_allow_pwd_change),
):
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=422, detail="La nueva contraseña debe ser diferente a la actual.")
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT password_hash FROM public.users WHERE id = %s", (user["id"],))
            row = cur.fetchone()
            if not row or not verify_password(row["password_hash"], payload.current_password):
                raise HTTPException(status_code=401, detail="Contraseña actual incorrecta.")
            new_hash = hash_password(payload.new_password)
            cur.execute(
                """
                UPDATE public.users
                   SET password_hash = %s, must_change_password = false, updated_at = now()
                 WHERE id = %s
                """,
                (new_hash, user["id"]),
            )
            log_audit_event(cur, user["id"], user["role_code"], "AUTH_PASSWORD_CHANGED", "users", user["id"], {})
        conn.commit()
    return {"status": "password_updated", "must_change_password": False}


@app.get("/api/v1/auth/me")
def get_me(user: dict[str, Any] = Depends(get_current_user_allow_pwd_change)):
    return {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "role_code": user["role_code"],
        "process_code": user["process_code"],
        "program_scopes": user["program_scopes"],
        "must_change_password": user["must_change_password"],
    }


# -----------------------------------------------------------------------------
# 3. DASHBOARD EN TIEMPO REAL + STREAM SSE
# -----------------------------------------------------------------------------

@app.get("/api/v1/dashboard/summary")
def dashboard_summary(
    period_id: str | None = None,
    program_id: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            if not period_id:
                cur.execute("SELECT id::text AS id, code FROM public.academic_periods WHERE is_active = true LIMIT 1")
                p = cur.fetchone()
                period_id = p["id"] if p else None

            conds = []
            params: list[Any] = []
            if period_id:
                conds.append("ks.period_id = %s")
                params.append(period_id)
            if program_id:
                conds.append("ks.program_id = %s")
                params.append(program_id)
            where_sql = ("WHERE " + " AND ".join(conds)) if conds else ""

            cur.execute(
                f"""
                SELECT ks.semaphore, COUNT(*)::int AS cnt
                  FROM public.kpi_snapshots ks
                  {where_sql}
                 GROUP BY ks.semaphore
                """,
                params,
            )
            totals = {"verde": 0, "amarillo": 0, "rojo": 0, "sin_dato": 0}
            for r in cur.fetchall():
                totals[r["semaphore"]] = r["cnt"]

            cur.execute(
                f"""
                SELECT ks.process_code,
                       COUNT(*)::int AS total_kpis,
                       COUNT(*) FILTER (WHERE ks.semaphore = 'verde')::int AS verde,
                       COUNT(*) FILTER (WHERE ks.semaphore = 'amarillo')::int AS amarillo,
                       COUNT(*) FILTER (WHERE ks.semaphore = 'rojo')::int AS rojo,
                       COUNT(*) FILTER (WHERE ks.semaphore = 'sin_dato')::int AS sin_dato,
                       ROUND(AVG(ks.progress_pct), 2) AS avg_progress_pct,
                       COALESCE(SUM(ks.evidences_count), 0)::int AS evidences_count
                  FROM public.kpi_snapshots ks
                  {where_sql}
                 GROUP BY ks.process_code
                 ORDER BY ks.process_code
                """,
                params,
            )
            processes = [dict(r) for r in cur.fetchall()]

            cur.execute(
                """
                SELECT p.id::text AS id, p.code, p.name, p.level, p.modality, p.snies_code,
                       p.credits, p.duration_label, p.status, p.accreditation_state,
                       s.code AS school_code, s.name AS school_name,
                       COUNT(ks.id)::int AS kpi_snapshots_count,
                       COALESCE(SUM(ks.evidences_count), 0)::int AS evidences_count
                  FROM public.programs p
                  JOIN public.schools s ON s.id = p.school_id
                  LEFT JOIN public.kpi_snapshots ks ON ks.program_id = p.id
                 GROUP BY p.id, s.code, s.name
                 ORDER BY p.status, p.name
                """
            )
            programs = [dict(r) for r in cur.fetchall()]

    return {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "period_id": period_id,
        "totals_by_semaphore": totals,
        "processes": processes,
        "programs": programs,
        "target_2027": 5000,
        "target_2030": 300000,
    }


@app.get("/api/v1/dashboard/snapshots")
def dashboard_snapshots(
    process_code: str | None = None,
    program_id: str | None = None,
    semaphore: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
):
    conds = []
    params: list[Any] = []
    if process_code:
        conds.append("ks.process_code = %s")
        params.append(process_code)
    if program_id:
        conds.append("ks.program_id = %s")
        params.append(program_id)
    if semaphore:
        conds.append("ks.semaphore = %s")
        params.append(semaphore)
    where_sql = ("WHERE " + " AND ".join(conds)) if conds else ""
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT ks.id::text AS id, ks.kpi_id::text AS kpi_id, kd.code AS kpi_code,
                       kd.name AS kpi_name, kd.unit, ks.program_id::text AS program_id,
                       ks.scope_key, ks.period_id::text AS period_id, ks.process_code,
                       ks.current_value, ks.target_value, ks.progress_pct,
                       ks.semaphore, ks.evidences_count, ks.last_measurement_at, ks.updated_at
                  FROM public.kpi_snapshots ks
                  JOIN public.kpi_definitions kd ON kd.id = ks.kpi_id
                  {where_sql}
                 ORDER BY ks.updated_at DESC, kd.code
                """,
                params,
            )
            return [dict(r) for r in cur.fetchall()]


@app.get("/api/v1/dashboard/stream")
async def dashboard_stream(
    request: Request,
    token: str | None = Query(default=None),
):
    """Stream SSE en tiempo real para actualización instantánea del Dashboard local."""
    # EventSource nativo pasa el token por query o header Authorization
    raw_token = token
    if not raw_token:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            raw_token = auth.split(" ", 1)[1].strip()
    if not raw_token:
        raise HTTPException(status_code=401, detail="Token requerido para suscripción en vivo.")
    from api.security import decode_access_token
    decode_access_token(raw_token)

    entry = realtime_bus.subscribe()
    _loop, queue = entry

    async def event_gen():
        try:
            yield format_sse({"type": "connected", "timestamp": datetime.now(timezone.utc).isoformat(), "data": {"channel": "kpi_snapshots"}})
            while True:
                if await request.is_disconnected():
                    break
                try:
                    evt = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield format_sse(evt)
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            realtime_bus.unsubscribe(entry)

    return StreamingResponse(event_gen(), media_type="text/event-stream")


# -----------------------------------------------------------------------------
# 4. CATÁLOGO KPIs Y MEDICIONES CUANTITATIVAS (DISPARA REALTIME)
# -----------------------------------------------------------------------------

@app.get("/api/v1/kpis")
def list_kpis(
    dimension: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            if dimension:
                cur.execute(
                    """
                    SELECT id::text AS id, code, name, dimension, process_code, owner_role_code,
                           normative_framework, cesu_or_1330_ref, formula_desc, unit, direction,
                           target_value, target_label, frequency, baseline_note, reconciliation_status
                      FROM public.kpi_definitions
                     WHERE dimension = %s
                     ORDER BY code
                    """,
                    (dimension,),
                )
            else:
                cur.execute(
                    """
                    SELECT id::text AS id, code, name, dimension, process_code, owner_role_code,
                           normative_framework, cesu_or_1330_ref, formula_desc, unit, direction,
                           target_value, target_label, frequency, baseline_note, reconciliation_status
                      FROM public.kpi_definitions
                     ORDER BY code
                    """
                )
            return [dict(r) for r in cur.fetchall()]


@app.post("/api/v1/measurements", status_code=status.HTTP_201_CREATED)
def create_measurement(
    payload: MeasurementCreate,
    user: dict[str, Any] = Depends(get_current_user),
):
    if payload.denominator is not None and payload.denominator == 0:
        raise HTTPException(status_code=422, detail="El denominador no puede ser 0.")
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.metric_measurements
                        (kpi_id, program_id, period_id, process_code, numerator, denominator,
                         measured_value, evidence_submission_id, notes, recorded_by)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    RETURNING id::text AS id
                    """,
                    (
                        payload.kpi_id, payload.program_id, payload.period_id, payload.process_code,
                        payload.numerator, payload.denominator, payload.measured_value,
                        payload.evidence_submission_id, payload.notes, user["id"],
                    ),
                )
                mid = cur.fetchone()["id"]
                log_audit_event(
                    cur, user["id"], user["role_code"], "MEASUREMENT_CREATE", "metric_measurements", mid, payload.model_dump()
                )
                scope_key = payload.program_id or "INST"
                cur.execute(
                    """
                    SELECT id::text AS id, kpi_id::text AS kpi_id, program_id::text AS program_id,
                           scope_key, period_id::text AS period_id, process_code, current_value,
                           target_value, progress_pct, semaphore, evidences_count, updated_at
                      FROM public.kpi_snapshots
                     WHERE kpi_id = %s AND scope_key = %s AND period_id = %s
                    """,
                    (payload.kpi_id, scope_key, payload.period_id),
                )
                snap = dict(cur.fetchone())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)

    realtime_bus.publish("kpi_snapshot_updated", snap)
    return snap


# -----------------------------------------------------------------------------
# 5. EVIDENCIAS DOCUMENTALES (STORAGE LOCAL + SHA-256 + REVISIÓN)
# -----------------------------------------------------------------------------

@app.post("/api/v1/evidences/upload-url")
def request_upload_url(
    payload: UploadUrlRequest,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
):
    if payload.mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=422, detail="Tipo MIME no permitido. Use PDF, XLSX, DOCX, PNG o JPG.")
    safe_name = Path(payload.filename).name.replace(" ", "_")
    token = secrets.token_urlsafe(24)
    storage_path = f"{user['role_code']}/{datetime.now(timezone.utc).strftime('%Y%m')}/{token[:10]}_{safe_name}"
    _PENDING_LOCAL_UPLOADS[token] = {
        "user_id": user["id"],
        "storage_path": storage_path,
        "original_name": safe_name,
        "mime_type": payload.mime_type,
        "size_bytes": payload.size_bytes,
        "sha256_hex": payload.sha256_hex.lower(),
        "expires_at": time.time() + 600,
    }
    base = str(request.base_url).rstrip("/")
    return {
        "upload_url": f"{base}/api/v1/evidences/local-upload/{token}",
        "storage_path": storage_path,
        "expires_in_seconds": 600,
    }


@app.put("/api/v1/evidences/local-upload/{token}")
async def local_upload_file(
    token: str,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
):
    meta = _PENDING_LOCAL_UPLOADS.get(token)
    if not meta or meta["expires_at"] < time.time():
        raise HTTPException(status_code=410, detail="URL firmada expirada o inexistente.")
    if meta["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="URL firmada pertenece a otro usuario.")
    raw = await request.body()
    if len(raw) == 0 or len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=422, detail="Archivo vacío o supera el límite de 10 MB.")
    digest = hashlib.sha256(raw).hexdigest().lower()
    if digest != meta["sha256_hex"]:
        raise HTTPException(status_code=422, detail="El hash SHA-256 del archivo no coincide con el declarado.")

    dest = LOCAL_STORAGE_DIR / meta["storage_path"]
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(raw)
    _PENDING_LOCAL_UPLOADS.pop(token, None)

    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.evidence_files
                        (bucket_name, storage_path, original_name, mime_type, size_bytes, sha256_hex, uploaded_by)
                    VALUES ('evidences-private', %s, %s, %s, %s, %s, %s)
                    RETURNING id::text AS id, storage_path, sha256_hex, size_bytes
                    """,
                    (meta["storage_path"], meta["original_name"], meta["mime_type"], len(raw), digest, user["id"]),
                )
                row = dict(cur.fetchone())
                log_audit_event(cur, user["id"], user["role_code"], "EVIDENCE_FILE_UPLOAD", "evidence_files", row["id"], row)
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)
    return row


@app.get("/api/v1/evidences")
def list_evidences(
    program_id: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    user: dict[str, Any] = Depends(get_current_user),
):
    conds = []
    params: list[Any] = []
    if program_id:
        conds.append("es.program_id = %s")
        params.append(program_id)
    if status_filter:
        conds.append("es.status = %s")
        params.append(status_filter)
    where_sql = ("WHERE " + " AND ".join(conds)) if conds else ""
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT es.id::text AS id, es.kpi_id::text AS kpi_id, kd.code AS kpi_code,
                       es.program_id::text AS program_id, p.name AS program_name,
                       es.period_id::text AS period_id, es.process_code,
                       es.title, es.description, es.normative_ref, es.status,
                       ef.original_name, ef.sha256_hex, es.submitted_at, es.reviewed_at
                  FROM public.evidence_submissions es
                  JOIN public.kpi_definitions kd ON kd.id = es.kpi_id
                  LEFT JOIN public.programs p ON p.id = es.program_id
                  LEFT JOIN public.evidence_files ef ON ef.id = es.evidence_file_id
                  {where_sql}
                 ORDER BY es.submitted_at DESC
                 LIMIT 100
                """,
                params,
            )
            return [dict(r) for r in cur.fetchall()]


@app.post("/api/v1/evidences", status_code=status.HTTP_201_CREATED)
def create_evidence(
    payload: EvidenceCreate,
    user: dict[str, Any] = Depends(get_current_user),
):
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.evidence_submissions
                        (kpi_id, program_id, period_id, process_code, evidence_file_id,
                         title, description, normative_ref, status, submitted_by)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'enviado',%s)
                    RETURNING id::text AS id, status, submitted_at
                    """,
                    (
                        payload.kpi_id, payload.program_id, payload.period_id, payload.process_code,
                        payload.evidence_file_id, payload.title, payload.description, payload.normative_ref,
                        user["id"],
                    ),
                )
                row = dict(cur.fetchone())
                log_audit_event(cur, user["id"], user["role_code"], "EVIDENCE_SUBMIT", "evidence_submissions", row["id"], payload.model_dump())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)

    realtime_bus.publish(
        "evidence_submitted",
        {"id": row["id"], "kpi_id": payload.kpi_id, "program_id": payload.program_id, "process_code": payload.process_code},
    )
    return row


@app.post("/api/v1/evidences/{evidence_id}/review")
def review_evidence(
    evidence_id: str,
    payload: EvidenceReviewRequest,
    user: dict[str, Any] = Depends(require_roles("admin", "calidad_siac_sgi", "vicerrectoria_academica")),
):
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE public.evidence_submissions
                       SET status = %s, review_notes = %s, reviewed_by = %s, reviewed_at = now()
                     WHERE id = %s
                    RETURNING id::text AS id, status, reviewed_at
                    """,
                    (payload.status, payload.review_notes, user["id"], evidence_id),
                )
                row = cur.fetchone()
                if not row:
                    raise HTTPException(status_code=404, detail="Evidencia no encontrada.")
                log_audit_event(cur, user["id"], user["role_code"], "EVIDENCE_REVIEW", "evidence_submissions", evidence_id, payload.model_dump())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)
    return dict(row)


# -----------------------------------------------------------------------------
# 6. PROGRAMAS ACADÉMICOS Y PERIODOS
# -----------------------------------------------------------------------------

@app.get("/api/v1/programs")
def list_programs(user: dict[str, Any] = Depends(get_current_user)):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT p.id::text AS id, p.code, p.name, p.level, p.modality, p.snies_code,
                       p.resolution_rc, p.credits, p.duration_label, p.campus, p.status,
                       p.accreditation_state, s.code AS school_code, s.name AS school_name
                  FROM public.programs p
                  JOIN public.schools s ON s.id = p.school_id
                 ORDER BY p.status, p.name
                """
            )
            return [dict(r) for r in cur.fetchall()]


@app.get("/api/v1/programs/{program_id}")
def get_program(program_id: str, user: dict[str, Any] = Depends(get_current_user)):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT p.id::text AS id, p.code, p.name, p.level, p.modality, p.snies_code,
                       p.resolution_rc, p.credits, p.duration_label, p.campus, p.status,
                       p.accreditation_state, p.source_url, s.code AS school_code, s.name AS school_name
                  FROM public.programs p
                  JOIN public.schools s ON s.id = p.school_id
                 WHERE p.id = %s
                """,
                (program_id,),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Programa académico no encontrado.")
            return dict(row)


# -----------------------------------------------------------------------------
# 7. MOTOR DE PROGRAMACIÓN ACADÉMICA OR-TOOLS CP-SAT
# -----------------------------------------------------------------------------

@app.post("/api/v1/timetable/solve")
def run_timetable_solver(
    payload: TimetableSolveRequest,
    user: dict[str, Any] = Depends(require_roles("admin", "vicerrectoria_academica")),
):
    result = solve_timetable(
        sections=payload.sections,
        rooms=payload.rooms,
        instructors=payload.instructors,
        max_seconds=payload.max_seconds,
        max_group_size=payload.max_group_size,
    )
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.timetable_runs
                        (period_id, requested_by, solver_engine, status, objective_value,
                         hard_conflicts, solve_duration_ms, parameters_json)
                    VALUES (%s,%s,'ortools-cp-sat',%s,%s,%s,%s,%s::jsonb)
                    RETURNING id::text AS id
                    """,
                    (
                        payload.period_id, user["id"], result["status"], result["objective_value"],
                        result["hard_conflicts"], result["solve_duration_ms"],
                        json.dumps({"max_group_size": payload.max_group_size, "sections_count": len(payload.sections)}),
                    ),
                )
                run_id = cur.fetchone()["id"]
                log_audit_event(
                    cur, user["id"], user["role_code"], "TIMETABLE_SOLVE", "timetable_runs", run_id,
                    {"status": result["status"], "hard_conflicts": result["hard_conflicts"], "assignments": len(result["assignments"])},
                )
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)

    return {"run_id": run_id, **result}


def _review_dedication_overrides() -> dict[str, str]:
    p = Path(".local_review_constraints.json")
    if not p.exists():
        return {}
    try:
        return dict(json.loads(p.read_text(encoding="utf-8")).get("dedication_override") or {})
    except Exception:
        return {}


def _load_local_faculty_with_names() -> list[dict[str, Any]]:
    """Lee la planta docente real 2027-1 desde el archivo local (nunca versionado en Git) mostrando nombres reales en entorno local cerrado."""
    import re
    xlsx_path = Path("Relacion docentes 2027-1.xlsx")
    if not xlsx_path.exists():
        return []
    try:
        import openpyxl
    except ImportError:
        return []
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    ws = wb[wb.sheetnames[0]]
    # Cargar perfiles enriquecidos de las 40 hojas de vida reales (archivo local protegido en .gitignore)
    cv_profiles: dict[str, dict[str, Any]] = {}
    cv_prof_path = Path(".local_faculty_profiles.json")
    if cv_prof_path.exists():
        try:
            cv_profiles = json.loads(cv_prof_path.read_text(encoding="utf-8"))
        except Exception:
            cv_profiles = {}
    result: list[dict[str, Any]] = []
    seq = 0
    for r in ws.iter_rows(values_only=True):
        if not r or not isinstance(r[0], (int, float)):
            continue
        seq += 1
        raw_name = str(r[1] or "").strip()
        clean_name = re.sub(r"\(?\s*C\.?\s*C\.?.*$", "", raw_name, flags=re.IGNORECASE | re.DOTALL)
        clean_name = re.sub(r"\s+", " ", clean_name).strip().title()
        nivel_raw = str(r[2] or "").strip()
        titulo_raw = re.sub(r"\s+", " ", str(r[3] or "")).strip()
        vinc_raw = str(r[5] or "").strip()
        prog_raw = re.sub(r"\s+", " ", str(r[6] or "")).strip()
        exp_raw = str(r[7] or "").strip()
        sal_raw = r[8] if len(r) > 8 else None
        mod_raw = re.sub(r"\s+", " ", str(r[9] or "Virtual/Presencial")).strip() if len(r) > 9 else "Virtual/Presencial"

        ded = "TC" if "completo" in vinc_raw.lower() or "40" in vinc_raw else (
            "MT" if "medio" in vinc_raw.lower() or "20" in vinc_raw or "22" in vinc_raw else "catedra"
        )
        _name_n = re.sub(r"[^a-z0-9]+", " ", clean_name.lower().replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n")).strip()
        for _k, _v in _review_dedication_overrides().items():
            if _k in _name_n:
                ded = _v  # Cambio de forma de contratación solicitado por Vicerrectoría (p. ej. TC -> MT)
        lvl = "Doctor" if "doctor" in nivel_raw.lower() and "doctorante" not in titulo_raw.lower() else (
            "Especialista" if "especiali" in nivel_raw.lower() else "Magister"
        )
        m_yr = re.search(r"(\d+(?:\.\d+)?)\s*año", exp_raw.lower())
        acad_years = max(1, int(round(float(m_yr.group(1))))) if m_yr else 2

        p_low = prog_raw.lower()
        if "derecho" in p_low:
            area = "Derecho"
        elif "software" in p_low or "sistema" in p_low:
            area = "Ingeniería de Software"
        elif "industrial" in p_low:
            area = "Ingeniería Industrial"
        elif "infantil" in p_low or "educaci" in p_low or "pedagog" in p_low:
            area = "Educación y Pedagogía"
        elif "seguridad" in p_low or "sst" in p_low or "higiene" in p_low or "riesgo" in p_low:
            area = "SST"
        elif "admin" in p_low or "proyecto" in p_low or "negocio" in p_low:
            area = "Administración"
        else:
            area = "General"

        weekly_h = 40 if ded == "TC" else (20 if ded == "MT" else 10)
        try:
            hourly_cop = int(round((float(sal_raw) / (weekly_h * 4.33)) / 1000.0) * 1000)
            hourly_cop = max(20000, min(120000, hourly_cop))
        except (ValueError, TypeError):
            hourly_cop = 68000 if ded == "TC" else 62000

        iid = f"DOC-2027-{seq:02d}"
        cv_meta = cv_profiles.get(iid, {})
        # Regla institucional estricta: proyectar ÚNICAMENTE con los 40 docentes que tienen hoja de vida en HOJAS DE VIDA DOCENTE _ 2027/
        if cv_profiles and not cv_meta.get("cv_matched"):
            continue
        result.append({
            "instructor_id": iid,
            "name": clean_name or f"Docente {seq:02d}",
            "academic_title": str(cv_meta.get("enriched_title") or titulo_raw or area),
            "pregrado": str(cv_meta.get("pregrado") or ""),
            "posgrado": str(cv_meta.get("posgrado") or ""),
            "experiencia": str(cv_meta.get("experiencia") or ""),
            "primary_domains": cv_meta.get("primary_domains") or None,
            "secondary_domains": cv_meta.get("secondary_domains") or None,
            "allowed_domains": cv_meta.get("allowed_domains") or None,
            "dedication": ded,
            "academic_level": lvl,
            "specialty_area": area,
            "assigned_program": prog_raw,
            "modality_scope": str(cv_meta.get("authorized_modality") or mod_raw or "Virtual/ Presencial"),
            "real_sector_years": max(3, acad_years + 2),
            "academic_years": acad_years,
            "with_substantive_function": ded in ("TC", "MT"),
            "hourly_cost_cop": hourly_cop,
        })
    return result


@app.get("/api/v1/rooms")
def list_institutional_rooms(user: dict[str, Any] = Depends(get_current_user)):
    """Devuelve el inventario oficial de salones y salas virtuales vigente en PostgreSQL (administrado por Planeación)."""
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, code, campus, room_type, capacity, is_active
                  FROM public.rooms
                 WHERE is_active = true
                 ORDER BY campus ASC, code ASC
                """
            )
            return {"items": [dict(r) for r in cur.fetchall()]}


@app.post("/api/v1/rooms/bulk-import")
def bulk_import_rooms(
    payload: dict[str, Any],
    user: dict[str, Any] = Depends(require_roles("admin", "planeacion_pdi")),
):
    """Permite exclusivamente a Planeación / Admin actualizar en bloque el inventario oficial de salones y aforos."""
    items = payload.get("rooms", [])
    if not items:
        raise HTTPException(status_code=422, detail="El archivo de Planeación no contiene salones válidos.")
    updated = 0
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            for r in items:
                code = str(r.get("code") or r.get("room_id") or "").strip()
                if not code:
                    continue
                campus = str(r.get("campus") or "Sede A").strip()
                rtype = str(r.get("room_type") or "aula").strip().lower()
                if rtype not in ("aula", "laboratorio", "auditorio", "sala_virtual"):
                    rtype = "aula"
                cap = max(5, min(500, int(r.get("capacity") or 30)))
                is_active = bool(r.get("is_active", True))
                cur.execute(
                    """
                    INSERT INTO public.rooms (code, campus, room_type, capacity, is_active)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (code) DO UPDATE
                       SET campus = EXCLUDED.campus,
                           room_type = EXCLUDED.room_type,
                           capacity = EXCLUDED.capacity,
                           is_active = EXCLUDED.is_active
                    """,
                    (code, campus, rtype, cap, is_active),
                )
                updated += 1
            log_audit_event(
                cur, user["id"], user["role_code"], "ROOMS_BULK_UPDATE", "rooms", None,
                {"rooms_updated": updated},
            )
        conn.commit()
    return {"updated": updated, "message": f"Planeación actualizó {updated} salones institucionales en PostgreSQL."}


@app.get("/api/v1/timetable/local-faculty")
def get_local_faculty(
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Entrega la planta docente real 2027-1 con nombres completos únicamente a usuarios autenticados en el entorno local cerrado."""
    return {"items": _load_local_faculty_with_names()}


@app.post("/api/v1/timetable/project-all")
def project_all_programs_2027(
    payload: dict[str, Any],
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Proyecta de forma consolidada TODOS los programas activos 2027-1 garantizando cero cruces globales de salón, docente y cohorte."""
    local_fac = _load_local_faculty_with_names()
    instructors = local_fac if local_fac else payload.get("instructors", [])
    rooms = payload.get("rooms", [])
    programs_spec = payload.get("programs_spec", [])
    max_group_size = int(payload.get("max_group_size", 70))
    academic_only_mode = bool(payload.get("academic_only_mode", False))
    return project_consolidated_offer_2027(
        programs_spec=programs_spec,
        rooms=rooms,
        instructors=instructors,
        max_group_size=max_group_size,
        academic_only_mode=academic_only_mode,
    )


@app.post("/api/v1/timetable/reaccommodate")
def reaccommodate_offer_endpoint(
    payload: dict[str, Any],
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Reacomoda automáticamente en cascada las asignaturas afectadas tras un cambio manual de docente."""
    from scheduler.ortools_solver import reaccommodate_manual_overrides

    local_fac = _load_local_faculty_with_names()
    instructors = local_fac if local_fac else payload.get("instructors", [])
    return reaccommodate_manual_overrides(
        assignments=payload.get("assignments", []),
        instructors=instructors,
        overrides=payload.get("overrides", []),
        academic_only_mode=bool(payload.get("academic_only_mode", False)),
    )


@app.post("/api/v1/timetable/project")
def project_offer_endpoint(
    payload: OfferProjectionRequest,
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Proyecta automáticamente grupos, salones presenciales/virtuales, docentes por perfil y balance financiero."""
    result = project_academic_offer(
        program_code=payload.program_code,
        modality=payload.modality,
        courses=payload.courses,
        rooms=payload.rooms,
        instructors=payload.instructors,
        tuition_per_student_cop=payload.tuition_per_student_cop,
        max_faculty_cost_ratio_pct=payload.max_faculty_cost_ratio_pct,
        max_group_size=payload.max_group_size,
        max_seconds=payload.max_seconds,
    )
    run_id = None
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                if user["role_code"] in ("admin", "vicerrectoria_academica"):
                    cur.execute(
                        """
                        INSERT INTO public.timetable_runs
                            (period_id, requested_by, solver_engine, status, objective_value,
                             hard_conflicts, solve_duration_ms, parameters_json)
                        VALUES (%s,%s,'ortools-cp-sat',%s,%s,%s,%s,%s::jsonb)
                        RETURNING id::text AS id
                        """,
                        (
                            payload.period_id, user["id"], result["status"], result.get("objective_value"),
                            result["hard_conflicts"], result["solve_duration_ms"],
                            json.dumps({
                                "program_code": payload.program_code,
                                "modality": payload.modality,
                                "financial_summary": result.get("financial_summary", {}),
                            }),
                        ),
                    )
                    run_id = cur.fetchone()["id"]
                log_audit_event(
                    cur, user["id"], user["role_code"], "OFFER_PROJECTION", "timetable_runs", run_id,
                    {
                        "program_code": payload.program_code,
                        "modality": payload.modality,
                        "status": result["status"],
                        "projected_groups": len(result.get("projected_sections", [])),
                        "cost_ratio_pct": result.get("financial_summary", {}).get("faculty_cost_ratio_pct"),
                    },
                )
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)

    return {"run_id": run_id, **result}


def _review_dedication_overrides() -> dict[str, str]:
    p = Path(".local_review_constraints.json")
    if not p.exists():
        return {}
    try:
        return dict(json.loads(p.read_text(encoding="utf-8")).get("dedication_override") or {})
    except Exception:
        return {}


def _load_local_faculty_with_names() -> list[dict[str, Any]]:
    """Lee la planta docente real 2027-1 desde el archivo local (nunca versionado en Git) mostrando nombres reales en entorno local cerrado."""
    import re
    xlsx_path = Path("Relacion docentes 2027-1.xlsx")
    if not xlsx_path.exists():
        return []
    try:
        import openpyxl
    except ImportError:
        return []
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    ws = wb[wb.sheetnames[0]]
    # Cargar perfiles enriquecidos de las 40 hojas de vida reales (archivo local protegido en .gitignore)
    cv_profiles: dict[str, dict[str, Any]] = {}
    cv_prof_path = Path(".local_faculty_profiles.json")
    if cv_prof_path.exists():
        try:
            cv_profiles = json.loads(cv_prof_path.read_text(encoding="utf-8"))
        except Exception:
            cv_profiles = {}
    result: list[dict[str, Any]] = []
    seq = 0
    for r in ws.iter_rows(values_only=True):
        if not r or not isinstance(r[0], (int, float)):
            continue
        seq += 1
        raw_name = str(r[1] or "").strip()
        clean_name = re.sub(r"\(?\s*C\.?\s*C\.?.*$", "", raw_name, flags=re.IGNORECASE | re.DOTALL)
        clean_name = re.sub(r"\s+", " ", clean_name).strip().title()
        nivel_raw = str(r[2] or "").strip()
        titulo_raw = re.sub(r"\s+", " ", str(r[3] or "")).strip()
        vinc_raw = str(r[5] or "").strip()
        prog_raw = re.sub(r"\s+", " ", str(r[6] or "")).strip()
        exp_raw = str(r[7] or "").strip()
        sal_raw = r[8] if len(r) > 8 else None
        mod_raw = re.sub(r"\s+", " ", str(r[9] or "Virtual/Presencial")).strip() if len(r) > 9 else "Virtual/Presencial"

        ded = "TC" if "completo" in vinc_raw.lower() or "40" in vinc_raw else (
            "MT" if "medio" in vinc_raw.lower() or "20" in vinc_raw or "22" in vinc_raw else "catedra"
        )
        _name_n = re.sub(r"[^a-z0-9]+", " ", clean_name.lower().replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n")).strip()
        for _k, _v in _review_dedication_overrides().items():
            if _k in _name_n:
                ded = _v  # Cambio de forma de contratación solicitado por Vicerrectoría (p. ej. TC -> MT)
        lvl = "Doctor" if "doctor" in nivel_raw.lower() and "doctorante" not in titulo_raw.lower() else (
            "Especialista" if "especiali" in nivel_raw.lower() else "Magister"
        )
        m_yr = re.search(r"(\d+(?:\.\d+)?)\s*año", exp_raw.lower())
        acad_years = max(1, int(round(float(m_yr.group(1))))) if m_yr else 2

        p_low = prog_raw.lower()
        if "derecho" in p_low:
            area = "Derecho"
        elif "software" in p_low or "sistema" in p_low:
            area = "Ingeniería de Software"
        elif "industrial" in p_low:
            area = "Ingeniería Industrial"
        elif "infantil" in p_low or "educaci" in p_low or "pedagog" in p_low:
            area = "Educación y Pedagogía"
        elif "seguridad" in p_low or "sst" in p_low or "higiene" in p_low or "riesgo" in p_low:
            area = "SST"
        elif "admin" in p_low or "proyecto" in p_low or "negocio" in p_low:
            area = "Administración"
        else:
            area = "General"

        weekly_h = 40 if ded == "TC" else (20 if ded == "MT" else 10)
        try:
            hourly_cop = int(round((float(sal_raw) / (weekly_h * 4.33)) / 1000.0) * 1000)
            hourly_cop = max(20000, min(120000, hourly_cop))
        except (ValueError, TypeError):
            hourly_cop = 68000 if ded == "TC" else 62000

        iid = f"DOC-2027-{seq:02d}"
        cv_meta = cv_profiles.get(iid, {})
        # Regla institucional estricta: proyectar ÚNICAMENTE con los 40 docentes que tienen hoja de vida en HOJAS DE VIDA DOCENTE _ 2027/
        if cv_profiles and not cv_meta.get("cv_matched"):
            continue
        result.append({
            "instructor_id": iid,
            "name": clean_name or f"Docente {seq:02d}",
            "academic_title": str(cv_meta.get("enriched_title") or titulo_raw or area),
            "pregrado": str(cv_meta.get("pregrado") or ""),
            "posgrado": str(cv_meta.get("posgrado") or ""),
            "experiencia": str(cv_meta.get("experiencia") or ""),
            "primary_domains": cv_meta.get("primary_domains") or None,
            "secondary_domains": cv_meta.get("secondary_domains") or None,
            "allowed_domains": cv_meta.get("allowed_domains") or None,
            "dedication": ded,
            "academic_level": lvl,
            "specialty_area": area,
            "assigned_program": prog_raw,
            "modality_scope": str(cv_meta.get("authorized_modality") or mod_raw or "Virtual/ Presencial"),
            "real_sector_years": max(3, acad_years + 2),
            "academic_years": acad_years,
            "with_substantive_function": ded in ("TC", "MT"),
            "hourly_cost_cop": hourly_cop,
        })
    return result


@app.get("/api/v1/rooms")
def list_institutional_rooms(user: dict[str, Any] = Depends(get_current_user)):
    """Devuelve el inventario oficial de salones y salas virtuales vigente en PostgreSQL (administrado por Planeación)."""
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, code, campus, room_type, capacity, is_active
                  FROM public.rooms
                 WHERE is_active = true
                 ORDER BY campus ASC, code ASC
                """
            )
            return {"items": [dict(r) for r in cur.fetchall()]}


@app.post("/api/v1/rooms/bulk-import")
def bulk_import_rooms(
    payload: dict[str, Any],
    user: dict[str, Any] = Depends(require_roles("admin", "planeacion_pdi")),
):
    """Permite exclusivamente a Planeación / Admin actualizar en bloque el inventario oficial de salones y aforos."""
    items = payload.get("rooms", [])
    if not items:
        raise HTTPException(status_code=422, detail="El archivo de Planeación no contiene salones válidos.")
    updated = 0
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            for r in items:
                code = str(r.get("code") or r.get("room_id") or "").strip()
                if not code:
                    continue
                campus = str(r.get("campus") or "Sede A").strip()
                rtype = str(r.get("room_type") or "aula").strip().lower()
                if rtype not in ("aula", "laboratorio", "auditorio", "sala_virtual"):
                    rtype = "aula"
                cap = max(5, min(500, int(r.get("capacity") or 30)))
                is_active = bool(r.get("is_active", True))
                cur.execute(
                    """
                    INSERT INTO public.rooms (code, campus, room_type, capacity, is_active)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (code) DO UPDATE
                       SET campus = EXCLUDED.campus,
                           room_type = EXCLUDED.room_type,
                           capacity = EXCLUDED.capacity,
                           is_active = EXCLUDED.is_active
                    """,
                    (code, campus, rtype, cap, is_active),
                )
                updated += 1
            log_audit_event(
                cur, user["id"], user["role_code"], "ROOMS_BULK_UPDATE", "rooms", None,
                {"rooms_updated": updated},
            )
        conn.commit()
    return {"updated": updated, "message": f"Planeación actualizó {updated} salones institucionales en PostgreSQL."}


@app.get("/api/v1/timetable/local-faculty")
def get_local_faculty(
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Entrega la planta docente real 2027-1 con nombres completos únicamente a usuarios autenticados en el entorno local cerrado."""
    return {"items": _load_local_faculty_with_names()}


@app.post("/api/v1/timetable/project-all")
def project_all_programs_2027(
    payload: dict[str, Any],
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Proyecta de forma consolidada TODOS los programas activos 2027-1 garantizando cero cruces globales de salón, docente y cohorte."""
    local_fac = _load_local_faculty_with_names()
    instructors = local_fac if local_fac else payload.get("instructors", [])
    rooms = payload.get("rooms", [])
    programs_spec = payload.get("programs_spec", [])
    max_group_size = int(payload.get("max_group_size", 70))
    academic_only_mode = bool(payload.get("academic_only_mode", False))
    return project_consolidated_offer_2027(
        programs_spec=programs_spec,
        rooms=rooms,
        instructors=instructors,
        max_group_size=max_group_size,
        academic_only_mode=academic_only_mode,
    )


@app.post("/api/v1/timetable/reaccommodate")
def reaccommodate_offer_endpoint(
    payload: dict[str, Any],
    user: dict[str, Any] = Depends(
        require_roles("admin", "vicerrectoria_academica", "coordinacion_programa", "planeacion_pdi")
    ),
):
    """Reacomoda automáticamente en cascada las asignaturas afectadas tras un cambio manual de docente."""
    from scheduler.ortools_solver import reaccommodate_manual_overrides

    local_fac = _load_local_faculty_with_names()
    instructors = local_fac if local_fac else payload.get("instructors", [])
    return reaccommodate_manual_overrides(
        assignments=payload.get("assignments", []),
        instructors=instructors,
        overrides=payload.get("overrides", []),
        academic_only_mode=bool(payload.get("academic_only_mode", False)),
    )


@app.get("/api/v1/timetable/runs/{run_id}")
def get_timetable_run(run_id: str, user: dict[str, Any] = Depends(get_current_user)):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, period_id::text AS period_id, solver_engine, status,
                       objective_value, hard_conflicts, solve_duration_ms, parameters_json, created_at
                  FROM public.timetable_runs
                 WHERE id = %s
                """,
                (run_id,),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Corrida OR-Tools no encontrada.")
            return dict(row)


# -----------------------------------------------------------------------------
# 8. SIAC, PLANES DE MEJORAMIENTO F-SIAC-03 Y SG-SST RES. 0312
# -----------------------------------------------------------------------------

@app.get("/api/v1/siac/gaps")
def get_siac_gaps(
    program_id: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cond = "WHERE (kd.normative_framework ILIKE %s OR kd.normative_framework ILIKE %s)"
            params: list[Any] = ["%Acuerdo 01%", "%1330%"]
            if program_id:
                cond += " AND (ks.program_id = %s OR ks.program_id IS NULL)"
                params.append(program_id)
            cur.execute(
                f"""
                SELECT kd.code, kd.name, kd.cesu_or_1330_ref, kd.normative_framework,
                       kd.target_label, kd.baseline_note,
                       ks.current_value, ks.progress_pct, ks.semaphore, ks.evidences_count
                  FROM public.kpi_definitions kd
                  LEFT JOIN public.kpi_snapshots ks ON ks.kpi_id = kd.id
                  {cond}
                 ORDER BY kd.code
                """,
                params,
            )
            items = [dict(r) for r in cur.fetchall()]
    return {
        "program_id": program_id,
        "acuerdo_01_2025_reference": {
            "sst_presencial_weighted_pct": 10.20,
            "sst_presencial_strict_pct": 2.04,
            "lei_presencial_weighted_pct": 9.18,
            "lei_presencial_strict_pct": 0.00,
            "source": "Acreditación_Alta Calidad/INFORME_AUDITORIA_ACREDITACION_01_2025.md",
        },
        "items": items,
    }


@app.get("/api/v1/improvement-plans")
def list_improvement_plans(user: dict[str, Any] = Depends(get_current_user)):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT ip.id::text AS id, ip.code, ip.program_id::text AS program_id, p.name AS program_name,
                       ip.process_code, ip.factor_or_condicion, ip.opportunity_desc, ip.action_goal,
                       ip.budget_cop, ip.budget_source, ip.due_date, ip.progress_pct, ip.status, ip.updated_at
                  FROM public.improvement_plans ip
                  LEFT JOIN public.programs p ON p.id = ip.program_id
                 ORDER BY ip.due_date ASC
                """
            )
            return [dict(r) for r in cur.fetchall()]


@app.post("/api/v1/improvement-plans", status_code=status.HTTP_201_CREATED)
def create_improvement_plan(
    payload: ImprovementPlanCreate,
    user: dict[str, Any] = Depends(get_current_user),
):
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.improvement_plans
                        (code, program_id, process_code, factor_or_condicion, opportunity_desc,
                         action_goal, responsible_user_id, budget_cop, budget_source, due_date)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    RETURNING id::text AS id, code, status
                    """,
                    (
                        payload.code, payload.program_id, payload.process_code, payload.factor_or_condicion,
                        payload.opportunity_desc, payload.action_goal, payload.responsible_user_id,
                        payload.budget_cop, payload.budget_source, payload.due_date,
                    ),
                )
                row = dict(cur.fetchone())
                log_audit_event(cur, user["id"], user["role_code"], "IMPROVEMENT_PLAN_CREATE", "improvement_plans", row["id"], payload.model_dump())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)
    return row


@app.get("/api/v1/sgi/sst-standards")
def list_sst_standards(
    regime: int = Query(default=60, description="21 o 60 estándares mínimos Res. 0312/2019"),
    user: dict[str, Any] = Depends(get_current_user),
):
    if regime not in (21, 60):
        raise HTTPException(status_code=422, detail="El régimen Res. 0312 debe ser 21 o 60.")
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, regime, phva_cycle, item_code, description, weight_pct, status, updated_at
                  FROM public.sgi_sst_standards
                 WHERE regime = %s
                 ORDER BY item_code
                """,
                (regime,),
            )
            items = [dict(r) for r in cur.fetchall()]
    return {
        "regime": regime,
        "normative_ref": "Decreto 1072/2015 · Resolución 0312/2019 · ISO 45001:2018",
        "total_items": len(items),
        "items": items,
    }


# -----------------------------------------------------------------------------
# 9. MATRÍCULAS MASIVAS (PRESENCIAL / VIRTUAL) — v1.1.0
# -----------------------------------------------------------------------------

@app.post("/api/v1/enrollments/bulk-import", status_code=status.HTTP_201_CREATED)
def bulk_import_enrollments(
    payload: BulkEnrollmentImportRequest,
    user: dict[str, Any] = Depends(get_current_user),
):
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.student_enrollment_batches
                        (program_id, period_id, modality, file_name, sha256_hex, rows_total, rows_loaded, uploaded_by)
                    VALUES (%s,%s,%s,%s,%s,%s,0,%s)
                    RETURNING id::text AS id
                    """,
                    (
                        payload.program_id, payload.period_id, payload.modality,
                        payload.file_name, payload.sha256_hex.lower(), len(payload.rows), user["id"],
                    ),
                )
                batch_id = cur.fetchone()["id"]
                loaded = 0
                for r in payload.rows:
                    cur.execute(
                        """
                        INSERT INTO public.student_enrollments
                            (batch_id, student_code, student_ref_hash, program_id, period_id,
                             modality, semester_level, enrollment_status)
                        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
                        ON CONFLICT (student_ref_hash, program_id, period_id) DO UPDATE SET
                            modality = EXCLUDED.modality,
                            semester_level = EXCLUDED.semester_level,
                            enrollment_status = EXCLUDED.enrollment_status
                        """,
                        (
                            batch_id, r.student_code, r.student_ref_hash, payload.program_id,
                            payload.period_id, payload.modality, r.semester_level, r.enrollment_status,
                        ),
                    )
                    loaded += 1
                cur.execute(
                    "UPDATE public.student_enrollment_batches SET rows_loaded = %s WHERE id = %s",
                    (loaded, batch_id),
                )
                log_audit_event(
                    cur, user["id"], user["role_code"], "ENROLLMENTS_BULK_IMPORT", "student_enrollment_batches", batch_id,
                    {"program_id": payload.program_id, "modality": payload.modality, "rows_loaded": loaded},
                )
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)

    realtime_bus.publish(
        "enrollments_updated",
        {"batch_id": batch_id, "program_id": payload.program_id, "modality": payload.modality, "rows_loaded": loaded},
    )
    return {"batch_id": batch_id, "rows_total": len(payload.rows), "rows_loaded": loaded, "modality": payload.modality}


@app.get("/api/v1/enrollments/summary")
def enrollments_summary(
    period_id: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cond = "WHERE se.period_id = %s" if period_id else ""
            params = [period_id] if period_id else []
            cur.execute(
                f"""
                SELECT p.code AS program_code, p.name AS program_name, se.modality,
                       COUNT(*)::int AS total_students,
                       COUNT(*) FILTER (WHERE se.enrollment_status = 'nuevo')::int AS nuevos,
                       COUNT(*) FILTER (WHERE se.enrollment_status = 'rematriculado')::int AS rematriculados,
                       COUNT(*) FILTER (WHERE se.enrollment_status = 'desertor')::int AS desertores
                  FROM public.student_enrollments se
                  JOIN public.programs p ON p.id = se.program_id
                  {cond}
                 GROUP BY p.code, p.name, se.modality
                 ORDER BY p.name, se.modality
                """,
                params,
            )
            items = [dict(r) for r in cur.fetchall()]
    return {"period_id": period_id, "total_students": sum(i["total_students"] for i in items), "items": items}


# -----------------------------------------------------------------------------
# 10. DESPLIEGUE EN CASCADA PDI 2025-2030 — v1.1.0
# -----------------------------------------------------------------------------

@app.get("/api/v1/pdi/cascade")
def get_pdi_cascade(
    school_id: str | None = None,
    program_id: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id::text AS id, code, name, horizon, description FROM public.pdi_pillars ORDER BY code")
            pillars = [dict(r) for r in cur.fetchall()]
            cur.execute("SELECT id::text AS id, pillar_id::text AS pillar_id, code, name, substantive_function FROM public.pdi_objectives ORDER BY code")
            objectives = [dict(r) for r in cur.fetchall()]

            g_conds = []
            g_params: list[Any] = []
            if school_id:
                g_conds.append("g.school_id = %s")
                g_params.append(school_id)
            if program_id:
                g_conds.append("g.program_id = %s")
                g_params.append(program_id)
            g_where = ("WHERE " + " AND ".join(g_conds)) if g_conds else ""
            cur.execute(
                f"""
                SELECT g.id::text AS id, g.objective_id::text AS objective_id,
                       g.school_id::text AS school_id, s.code AS school_code,
                       g.program_id::text AS program_id, p.code AS program_code,
                       g.code, g.goal_description, g.target_numeric, g.unit, g.target_year
                  FROM public.pdi_cascade_goals g
                  LEFT JOIN public.schools s ON s.id = g.school_id
                  LEFT JOIN public.programs p ON p.id = g.program_id
                  {g_where}
                 ORDER BY g.target_year, g.code
                """,
                g_params,
            )
            goals = [dict(r) for r in cur.fetchall()]

            cur.execute(
                """
                SELECT id::text AS id, goal_id::text AS goal_id, code, title,
                       responsible_user_id::text AS responsible_user_id,
                       start_date, due_date, progress_pct, status, updated_at
                  FROM public.pdi_activities
                 ORDER BY code
                """
            )
            activities = [dict(r) for r in cur.fetchall()]

    acts_by_goal: dict[str, list[dict[str, Any]]] = {}
    for a in activities:
        acts_by_goal.setdefault(a["goal_id"], []).append(a)
    for g in goals:
        g["activities"] = acts_by_goal.get(g["id"], [])

    goals_by_obj: dict[str, list[dict[str, Any]]] = {}
    for g in goals:
        goals_by_obj.setdefault(g["objective_id"], []).append(g)
    for o in objectives:
        o["goals"] = goals_by_obj.get(o["id"], [])

    objs_by_pil: dict[str, list[dict[str, Any]]] = {}
    for o in objectives:
        objs_by_pil.setdefault(o["pillar_id"], []).append(o)
    for p in pillars:
        p["objectives"] = objs_by_pil.get(p["id"], [])

    return {"horizon": "2025-2030", "pillars": pillars}


@app.post("/api/v1/pdi/pillars", status_code=status.HTTP_201_CREATED)
def create_pdi_pillar(
    payload: PdiPillarCreate,
    user: dict[str, Any] = Depends(get_current_user),
):
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.pdi_pillars (code, name, horizon, description)
                    VALUES (%s,%s,%s,%s)
                    RETURNING id::text AS id, code, name, horizon
                    """,
                    (payload.code, payload.name, payload.horizon, payload.description),
                )
                row = dict(cur.fetchone())
                log_audit_event(cur, user["id"], user["role_code"], "PDI_PILLAR_CREATE", "pdi_pillars", row["id"], payload.model_dump())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)
    return row


@app.post("/api/v1/pdi/activities", status_code=status.HTTP_201_CREATED)
def create_pdi_activity(
    payload: PdiActivityCreate,
    user: dict[str, Any] = Depends(get_current_user),
):
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.pdi_activities
                        (goal_id, code, title, responsible_user_id, start_date, due_date, progress_pct, status)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
                    RETURNING id::text AS id, code, title, progress_pct, status
                    """,
                    (
                        payload.goal_id, payload.code, payload.title,
                        payload.responsible_user_id or user["id"],
                        payload.start_date, payload.due_date, payload.progress_pct, payload.status,
                    ),
                )
                row = dict(cur.fetchone())
                log_audit_event(cur, user["id"], user["role_code"], "PDI_ACTIVITY_CREATE", "pdi_activities", row["id"], payload.model_dump())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)
    return row


@app.patch("/api/v1/pdi/activities/{activity_id}")
def patch_pdi_activity(
    activity_id: str,
    payload: PdiActivityPatch,
    user: dict[str, Any] = Depends(get_current_user),
):
    sets = []
    params: list[Any] = []
    if payload.progress_pct is not None:
        sets.append("progress_pct = %s")
        params.append(payload.progress_pct)
    if payload.status is not None:
        sets.append("status = %s")
        params.append(payload.status)
    if payload.evidence_submission_id is not None:
        sets.append("evidence_submission_id = %s")
        params.append(payload.evidence_submission_id)
    if not sets:
        raise HTTPException(status_code=422, detail="Debe enviar al menos un campo para actualizar.")
    sets.append("updated_at = now()")
    params.append(activity_id)
    try:
        with get_rls_conn(user["id"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    UPDATE public.pdi_activities
                       SET {", ".join(sets)}
                     WHERE id = %s
                    RETURNING id::text AS id, code, progress_pct, status, updated_at
                    """,
                    params,
                )
                row = cur.fetchone()
                if not row:
                    raise HTTPException(status_code=404, detail="Actividad no encontrada o sin permiso.")
                log_audit_event(cur, user["id"], user["role_code"], "PDI_ACTIVITY_UPDATE", "pdi_activities", activity_id, payload.model_dump())
            conn.commit()
    except Exception as exc:
        _handle_rls_error(exc)
    return dict(row)


# -----------------------------------------------------------------------------
# 11. AUDITORÍA INMUTABLE SHA-256 Y HABEAS DATA (LEY 1581/2012)
# -----------------------------------------------------------------------------

@app.get("/api/v1/audit")
def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    user: dict[str, Any] = Depends(require_roles("admin", "rectoria", "calidad_siac_sgi")),
):
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, actor_user_id::text AS actor_user_id, actor_role, action,
                       entity_table, entity_id, payload_sha256, prev_hash, entry_hash, created_at
                  FROM public.audit_logs
                 ORDER BY id DESC
                 LIMIT %s
                """,
                (limit,),
            )
            return [dict(r) for r in cur.fetchall()]


@app.post("/api/v1/habeas-data/consent", status_code=status.HTTP_201_CREATED)
def record_consent(
    payload: ConsentCreate,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user_allow_pwd_change),
):
    ip_hash = sha256_text(request.client.host if request.client else "local")
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.consent_records
                    (user_id, subject_ref_hash, policy_version, purpose, accepted, ip_hash)
                VALUES (%s,%s,%s,%s,%s,%s)
                RETURNING id::text AS id, accepted, accepted_at
                """,
                (user["id"], payload.subject_ref_hash, payload.policy_version, payload.purpose, payload.accepted, ip_hash),
            )
            row = dict(cur.fetchone())
            log_audit_event(cur, user["id"], user["role_code"], "HABEAS_DATA_CONSENT", "consent_records", row["id"], {"policy_version": payload.policy_version, "accepted": payload.accepted})
        conn.commit()
    return row


@app.post("/api/v1/habeas-data/arco", status_code=status.HTTP_201_CREATED)
def create_arco_request(
    payload: ArcoCreate,
    user: dict[str, Any] = Depends(get_current_user),
):
    # Ley 1581/2012: 10 días hábiles consulta (~14 días calendario), 15 días hábiles reclamo (~21 días calendario)
    days = 14 if payload.request_type == "consulta" else 21
    due_at = datetime.now(timezone.utc) + timedelta(days=days)
    with get_rls_conn(user["id"]) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.arco_requests (user_id, request_type, description, status, due_at)
                VALUES (%s,%s,%s,'radicada',%s)
                RETURNING id::text AS id, request_type, status, due_at
                """,
                (user["id"], payload.request_type, payload.description, due_at),
            )
            row = dict(cur.fetchone())
            log_audit_event(cur, user["id"], user["role_code"], "HABEAS_DATA_ARCO", "arco_requests", row["id"], {"type": payload.request_type})
        conn.commit()
    return row
