# Auditoría Final de Calidad, Seguridad y Cumplimiento — ERP Tecnológica del Oriente

- **Fecha de cierre:** 2026-12-22
- **Versión del sistema:** `1.1.0`
- **Estado:** `COMPLETED` (100 %)

## 1. Higiene de Repositorio y Seguridad Zero-Trust
- **Secretos y archivos sensibles en Git (`scripts/run_local_ci.ps1`):** `0` archivos `.env`, `credentials_*.md`, `_local_storage/`, `_research/` o `Acreditación_Alta Calidad/` rastreados por Git; `0` coincidencias de claves quemadas en `api/`, `db/`, `scheduler/`, `mcp_server/` y `web/src/`.
- **Autenticación y contraseñas:** hashes **Argon2id** en PostgreSQL (`public.users`), JWT HS256 con rotación atómica de `refresh_sessions` y revocación por reúso, `must_change_password = true` obligatorio en primer ingreso para las **25 cuentas iniciales** (9 procesos/dirección + 16 coordinaciones por programa).
- **Aislamiento RLS en PostgreSQL:** todas las operaciones de aplicación ejecutan bajo el rol `erp_app_user` (`NOSUPERUSER`, `NOBYPASSRLS`) con `SET LOCAL app.current_user_id`. Validado con pruebas negativas de cruce entre programas y roles.
- **Trazabilidad inmutable y Habeas Data (Ley 1581/2012):** bitácora `audit_logs` append-only encadenada con SHA-256 (`UPDATE`/`DELETE` bloqueados por trigger), consentimientos registrados en `consent_records`, canal de derechos ARCO en `arco_requests` y seudonimización `student_ref_hash` en matrículas masivas.

## 2. Validación de Contratos y Pruebas Locales (`LOCAL_CI_EXIT=0`)
- **Contratos (`scripts/validate_contracts.py`):** OpenAPI `1.1.0` (`29` rutas) y MCP `1.1.0` (`6` herramientas sin PII) validados.
- **Suite `pytest` completa (`16/16 PASSED` en 19,34 s):**
  - `tests/test_db_rls_triggers.py` (`6/6`): conteos reales (`9` roles, `20` programas, `48` KPIs, `14` centros, `25` usuarios oficiales, `148` preguntas saneadas con `0` residuos de "química"), triggers hacia `kpi_snapshots`, RLS negativo, `audit_logs` inmutable, matrículas masivas RLS y cascada PDI 2025–2030.
  - `tests/test_solver_ortools.py` (`4/4`): límites TC/MT, solución óptima OR-Tools CP-SAT sin choques y rechazo duro de grupos `> 70` estudiantes.
  - `tests/test_mcp_server.py` (`1/1`): las 6 herramientas FastMCP verificadas con `0` PII.
  - `tests/test_api_integration.py` (`4/4`): salud, rotación Argon2id/JWT, flujo de carga + SSE + RLS negativo, y cascada PDI + RBAC OR-Tools.
  - `tests/test_e2e_browser.py` (`1/1`): prueba real en navegador Chromium (Playwright) contra Vite (`127.0.0.1:5173`) + FastAPI (`127.0.0.1:8000`) + Docker PostgreSQL (`127.0.0.1:54322`) verificando login → cambio de clave + Habeas Data → carga de PDF SHA-256 y medición → actualización inmediata del Dashboard vía SSE sin recargar.
- **Compilación Frontend (`web/`):** `tsc --noEmit && vite build` exitoso (`0` errores en 6,96 s).

## 3. Cuadratura Normativa y Anti-Alucinación
- **Programas académicos:** `16` vigentes extraídos de `tecnologicadeloriente.edu.co` + `3` en trámite + `1` Maestría proyectada (`20` en BD).
- **Catálogo de KPIs:** `48` KPIs (`26` SGI, `16` SIAC, `6` PDI 2027–2030) con marcación explícita de las `4` discrepancias documentales (`DISC-01` a `DISC-04`) sin inventar líneas base.
- **Ediciones normativas:** ISO 9001:2026, ISO 14001:2026, ISO 45001:2018, Decreto 1072/2015, Res. 0312/2019, Decreto 1330/2019, Acuerdo 01/2025 CESU y Ley 1581/2012.
- **Clean-room:** cero código copiado de `openeducat_erp` (LGPL-3) o `UniTime`.
