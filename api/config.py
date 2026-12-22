"""Configuración centralizada (Local-First con compatibilidad directa a Supabase Free)."""

from __future__ import annotations

import os
import secrets
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
LOCAL_STORAGE_DIR = Path(os.environ.get("LOCAL_STORAGE_DIR", str(ROOT_DIR / "_local_storage")))
LOCAL_STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# Conexiones BD:
# - DATABASE_APP_URL usa erp_app_user (NOBYPASSRLS) para que PostgreSQL haga cumplir RLS siempre.
# - DATABASE_URL (admin/bootstrap) solo se usa en seed/migraciones o autenticación inicial controlada.
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://postgres:erp_to_local_dev@localhost:54322/erp_to",
)
DATABASE_APP_URL = os.environ.get(
    "DATABASE_APP_URL",
    "postgresql://erp_app_user:erp_app_local_dev@localhost:54322/erp_to",
)

# Seguridad JWT: si no viene JWT_SECRET en env, genera uno efímero en memoria para local (nunca quemado).
JWT_SECRET = os.environ.get("JWT_SECRET") or secrets.token_urlsafe(48)
JWT_ALGORITHM = "HS256"
JWT_ISSUER = os.environ.get("JWT_ISSUER", "erp-tecnologica-del-oriente")
JWT_AUDIENCE = os.environ.get("JWT_AUDIENCE", "erp-to-clients")
JWT_EXPIRE_MINUTES = int(os.environ.get("JWT_EXPIRE_MINUTES", "30"))
REFRESH_EXPIRE_DAYS = int(os.environ.get("REFRESH_EXPIRE_DAYS", "7"))

CORS_ORIGINS = [
    o.strip()
    for o in os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB (límite plan Supabase Free)
