"""Seguridad Zero-Trust: Argon2id, JWT HS256, refresh rotativo, rate limiting y auditoría SHA-256."""

from __future__ import annotations

import hashlib
import json
import secrets
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from api.config import (
    JWT_ALGORITHM,
    JWT_AUDIENCE,
    JWT_EXPIRE_MINUTES,
    JWT_ISSUER,
    JWT_SECRET,
)
from api.db import get_admin_conn

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=1)
bearer_scheme = HTTPBearer(auto_error=False)

# Rate limiter en memoria para /auth/login (10 intentos por 5 min por IP+email)
_LOGIN_BUCKETS: dict[str, list[float]] = defaultdict(list)


def check_login_rate_limit(key: str, limit: int = 10, window_seconds: int = 300) -> None:
    now = time.time()
    recent = [t for t in _LOGIN_BUCKETS[key] if now - t < window_seconds]
    if len(recent) >= limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiados intentos de inicio de sesión. Intente nuevamente en unos minutos.",
        )
    recent.append(now)
    _LOGIN_BUCKETS[key] = recent


def hash_password(raw: str) -> str:
    return ph.hash(raw)


def verify_password(pwd_hash: str, raw: str) -> bool:
    try:
        return ph.verify(pwd_hash, raw)
    except VerifyMismatchError:
        return False
    except Exception:
        return False


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def sha256_json(payload: Any) -> str:
    serialized = json.dumps(payload, sort_keys=True, default=str, ensure_ascii=False)
    return sha256_text(serialized)


def create_access_token(user: dict[str, Any]) -> tuple[str, int]:
    now = datetime.now(timezone.utc)
    exp = now + timedelta(minutes=JWT_EXPIRE_MINUTES)
    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "role": user["role_code"],
        "process": user.get("process_code"),
        "mcp": bool(user.get("must_change_password", False)),
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token, JWT_EXPIRE_MINUTES * 60


def generate_refresh_token() -> tuple[str, str]:
    raw = secrets.token_urlsafe(48)
    return raw, sha256_text(raw)


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM],
            issuer=JWT_ISSUER,
            audience=JWT_AUDIENCE,
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado.",
        )


def _fetch_principal(user_id: str) -> dict[str, Any]:
    with get_admin_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, email, full_name, role_code, process_code,
                       must_change_password, is_active
                  FROM public.users
                 WHERE id = %s
                """,
                (user_id,),
            )
            user = cur.fetchone()
            if not user or not user["is_active"]:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no activo o inexistente.")
            cur.execute(
                "SELECT program_id::text AS pid FROM public.user_program_scopes WHERE user_id = %s",
                (user_id,),
            )
            scopes = [r["pid"] for r in cur.fetchall()]
    user["id"] = str(user["id"])
    user["program_scopes"] = scopes
    return user


def get_current_user_allow_pwd_change(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any]:
    if not creds or not creds.credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Autenticación requerida.")
    claims = decode_access_token(creds.credentials)
    return _fetch_principal(str(claims["sub"]))


def get_current_user(
    user: dict[str, Any] = Depends(get_current_user_allow_pwd_change),
) -> dict[str, Any]:
    if user["must_change_password"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="must_change_password_required: debe cambiar su contraseña temporal antes de operar.",
        )
    return user


def require_roles(*allowed_roles: str):
    def _dep(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
        if user["role_code"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tiene permisos de rol para ejecutar esta operación.",
            )
        return user
    return _dep


def log_audit_event(
    cur,
    actor_user_id: str | None,
    actor_role: str | None,
    action: str,
    entity_table: str,
    entity_id: str | None,
    payload: Any,
) -> None:
    cur.execute(
        """
        INSERT INTO public.audit_logs
            (actor_user_id, actor_role, action, entity_table, entity_id, payload_sha256)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (actor_user_id, actor_role, action, entity_table, entity_id, sha256_json(payload)),
    )
