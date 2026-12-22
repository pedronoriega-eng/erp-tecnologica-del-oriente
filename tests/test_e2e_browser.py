"""Prueba E2E real en navegador Chromium (Playwright) contra el ERP en local.

Valida el flujo completo:
1. Login con credencial temporal -> redirección obligatoria a /cambiar-clave.
2. Cambio de clave + aceptación de Habeas Data (Ley 1581/2012) -> acceso a /dashboard.
3. Dashboard conectado en vivo vía SSE (/api/v1/dashboard/stream).
4. En una segunda pestaña (/carga), subida de evidencia PDF (SHA-256) y medición cuantitativa.
5. Verificación en la primera pestaña (/dashboard) de la actualización inmediata sin recargar.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import httpx
import psycopg
import pytest
from playwright.sync_api import sync_playwright

from api.config import DATABASE_URL
from api.security import hash_password

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT_DIR / "web"


def _ensure_e2e_user(email: str, role_code: str, password: str) -> str:
    pwd_hash = hash_password(password)
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.users (email, full_name, role_code, process_code, password_hash, must_change_password, is_active)
                VALUES (%s, %s, %s, %s, %s, true, true)
                ON CONFLICT (email) DO UPDATE SET
                    password_hash = EXCLUDED.password_hash,
                    must_change_password = true,
                    is_active = true,
                    failed_login_attempts = 0,
                    locked_until = NULL
                RETURNING id::text
                """,
                (email, "Usuario E2E Navegador", role_code, "PA05", pwd_hash),
            )
            uid = cur.fetchone()[0]
        conn.commit()
    return uid


def _deactivate_e2e_user(uid: str) -> None:
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("UPDATE public.users SET is_active = false WHERE id = %s", (uid,))
        conn.commit()


def _wait_http_ok(url: str, timeout_s: float = 25.0) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            r = httpx.get(url, timeout=2.0)
            if r.status_code < 500:
                return
        except Exception:
            pass
        time.sleep(0.5)
    raise RuntimeError(f"El servicio local no respondió a tiempo en {url}")


def test_e2e_login_change_password_upload_and_realtime_dashboard():
    email = "test.e2e.browser@erp.tecnologicadeloriente.edu.co"
    pwd_temp = "TempE2E#2026!Aa"
    pwd_new = "NuevaE2E#2026!Bb"
    uid = _ensure_e2e_user(email, "planeacion_pdi", pwd_temp)

    api_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "api.main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=str(ROOT_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    vite_proc = subprocess.Popen(
        ["cmd.exe", "/c", "npm run dev -- --port 5173 --host 127.0.0.1"],
        cwd=str(WEB_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    tmp_pdf = Path(tempfile.gettempdir()) / "e2e_soporte_to.pdf"
    tmp_pdf.write_bytes(b"%PDF-1.4\n% Evidencia sintetica E2E Tecnologica del Oriente\n")

    try:
        _wait_http_ok("http://127.0.0.1:8000/api/v1/health")
        _wait_http_ok("http://127.0.0.1:5173/login")

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context()
            page_dash = context.new_page()

            # 1. Login con clave temporal
            page_dash.goto("http://127.0.0.1:5173/login", wait_until="networkidle")
            page_dash.fill("#email", email)
            page_dash.fill("#password", pwd_temp)
            page_dash.click('button[type="submit"]')

            # 2. Redirección obligatoria a /cambiar-clave
            page_dash.wait_for_url("**/cambiar-clave", timeout=10000)
            page_dash.fill("#cur-pwd", pwd_temp)
            page_dash.fill("#new-pwd", pwd_new)
            page_dash.fill("#conf-pwd", pwd_new)
            page_dash.click('button[type="submit"]')

            # 3. Llega a /dashboard con SSE conectado
            page_dash.wait_for_url("**/dashboard", timeout=10000)
            badge = page_dash.get_by_test_id("realtime-badge")
            badge.wait_for(state="visible", timeout=10000)
            page_dash.wait_for_function(
                """() => {
                    const el = document.querySelector('[data-testid="realtime-badge"]');
                    return el && el.textContent && el.textContent.includes('SSE conectado');
                }""",
                timeout=10000,
            )

            # 4. Abrir segunda pestaña, iniciar sesión con la nueva clave y navegar a /carga
            page_upload = context.new_page()
            page_upload.goto("http://127.0.0.1:5173/login", wait_until="networkidle")
            page_upload.fill("#email", email)
            page_upload.fill("#password", pwd_new)
            page_upload.click('button[type="submit"]')
            page_upload.wait_for_url("**/dashboard", timeout=10000)

            page_upload.goto("http://127.0.0.1:5173/carga", wait_until="networkidle")
            page_upload.wait_for_selector("#kpi-select", timeout=10000)
            # Seleccionar un KPI del proceso PA05 (Planeación) o PDI- para que RLS permita escritura
            pa05_value = page_upload.eval_on_selector(
                "#kpi-select",
                """(sel) => {
                    const opt = Array.from(sel.options).find(o => o.text.includes('(PA05)') || o.text.includes('PDI-'));
                    return opt ? opt.value : sel.options[0]?.value;
                }""",
            )
            page_upload.select_option("#kpi-select", pa05_value)
            page_upload.fill("#ev-title", "Soporte E2E Plan Desarrollo 2026")
            page_upload.set_input_files("#ev-file", str(tmp_pdf))
            page_upload.wait_for_timeout(400)
            page_upload.fill("#kpi-val", "96")
            page_upload.click('button[type="submit"]')

            feedback = page_upload.get_by_test_id("upload-feedback")
            feedback.wait_for(state="visible", timeout=10000)
            assert "con éxito" in (feedback.text_content() or "")

            # 5. Verificar que /dashboard recibió el evento SSE sin recargar la página
            banner = page_dash.get_by_test_id("live-event-banner")
            banner.wait_for(state="visible", timeout=10000)
            assert "Actualización en vivo" in (banner.text_content() or "")

            browser.close()
    finally:
        api_proc.terminate()
        vite_proc.terminate()
        try:
            api_proc.wait(timeout=5)
        except Exception:
            api_proc.kill()
        try:
            vite_proc.wait(timeout=5)
        except Exception:
            vite_proc.kill()
        if tmp_pdf.exists():
            tmp_pdf.unlink()
        _deactivate_e2e_user(uid)
