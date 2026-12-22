"""Acceso a PostgreSQL con contexto transaccional RLS obligatorio."""

from __future__ import annotations

from contextlib import contextmanager
from typing import Iterator

import psycopg
from psycopg.rows import dict_row

from api.config import DATABASE_APP_URL, DATABASE_URL


@contextmanager
def get_admin_conn() -> Iterator[psycopg.Connection]:
    """Conexión privilegiada usada únicamente para login inicial y chequeo de salud."""
    with psycopg.connect(DATABASE_URL, row_factory=dict_row) as conn:
        yield conn


@contextmanager
def get_rls_conn(user_id: str) -> Iterator[psycopg.Connection]:
    """Conexión como rol no-superusuario `erp_app_user` con `app.current_user_id` fijado en la transacción."""
    with psycopg.connect(DATABASE_APP_URL, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(user_id),))
        yield conn
