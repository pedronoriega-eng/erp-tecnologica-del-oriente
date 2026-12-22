# Memory Handoff #4.2 — ERP Tecnológica del Oriente

## Estado actual
- **Fase en curso:** `FASE_4_EXECUTE` — **Act 4.2 completada y validada en CI local (`15/15 pytest` en 10.71s, `LOCAL_CI_EXIT=0`)**.
- **Siguiente actividad exacta:** `4.3` — Frontend **`web/`** (React 19 + TypeScript estricto + Vite + Tailwind CSS v4 + Recharts) fiel a las 5 pantallas de Google Stitch (`.stitch/DESIGN.md`, `.stitch/SITE.md`, `.stitch/designs/*.html`), conectado en local a `http://localhost:8000` con actualización instantánea vía SSE (`GET /api/v1/dashboard/stream`).
- **Avance estimado:** 85 %.

## Reglas operativas obligatorias
1. **Revisar primero al reanudar:** `.project_memory/STATE_CHECKPOINT.json`, `.project_memory/MEMORY_HANDOFF.md` y `.project_memory/EPISODIC_MEMORY.json`.
2. **IDIOMA:** hablarle **SIEMPRE** al usuario en **español de Colombia natural**, aplicando la skill `humanizer`.
3. **CONFIRMACIÓN DE MODELO:** antes de arrancar Act 4.3 o Fase 5, indicar el **modelo Gemini recomendado** y esperar confirmación explícita.
4. **LOCAL-FIRST:** todas las pruebas, builds y arranques corren en local con `scripts/start_local.ps1` y `scripts/run_local_ci.ps1` (cero dependencia de GitHub Actions).

## Entregables verificados en Act 4.2
- **Motor OR-Tools CP-SAT (`scheduler/ortools_solver.py`):**
  - `simulate_faculty_load`: valida límites institucionales `TC` (40h/sem, 30 directas / 22 con función sustantiva, 480h/semestre, 400 est./bloque, 800/semestre, 10 grupos, 6 asignaturas, máx. 70/grupo) y `MT` (20h/sem, 14/12 directas, 250h/semestre, 225/bloque, 450/semestre, 5 grupos, 4 asignaturas, máx. 70/grupo), más cumplimiento Decreto 1330 / Acuerdo 01 de 2025.
  - `solve_timetable`: optimización sin choques de docente/aula/cohorte y rechazo duro de grupos `> 70` estudiantes.
- **Backend FastAPI (`api/`):**
  - `api/config.py`, `api/db.py` (sesiones con rol `erp_app_user` `NOBYPASSRLS` + `SET LOCAL app.current_user_id`), `api/security.py` (Argon2id, JWT HS256, rotación de refresh tokens, bloqueo de rutas hasta cambio de contraseña temporal), `api/realtime.py` (bus SSE en vivo + polling de `kpi_snapshots`), `api/schemas.py` y `api/main.py` (**29 rutas OpenAPI 1.1.0** + `GET /api/v1/dashboard/stream` SSE + `PUT /api/v1/evidences/local-upload/{token}` con validación SHA-256 en `_local_storage/`).
- **Servidor FastMCP (`mcp_server/erp_to_mcp/server.py`):**
  - Las **6 herramientas** del contrato `contracts/mcp.json` v1.1.0 sin exponer PII (`to_get_kpi_dashboard_summary`, `to_list_acuerdo01_gaps`, `to_list_decreto1330_evidences`, `to_simulate_faculty_load`, `to_get_satv_risk_summary`, `to_get_pdi_cascade_progress`).
  - *Nota técnica (EP-006):* el directorio se llama `mcp_server/` (no `mcp/`) para evitar shadowing del SDK oficial `mcp`.
- **Scripts locales (`scripts/`):**
  - `scripts/validate_contracts.py`: valida integridad de `contracts/openapi.yaml` (29 rutas) y `contracts/mcp.json` (6 herramientas).
  - `scripts/run_local_ci.ps1`: verifica higiene de Git (sin secretos), valida contratos, corre `pytest` completo (15/15) y compilará `web/` en Act 4.3.
  - `scripts/start_local.ps1`: levanta Postgres Docker + FastAPI (`http://localhost:8000`) + Frontend (`http://localhost:5173` en Act 4.3).
- **Suite de pruebas (`tests/`):**
  - `tests/test_db_rls_triggers.py` (6/6), `tests/test_solver_ortools.py` (4/4), `tests/test_mcp_server.py` (1/1), `tests/test_api_integration.py` (4/4) -> **15 passed in 10.71s**.
  - *Nota técnica (EP-007):* en pruebas no se borran filas de `public.users` con eventos en `audit_logs` porque el trigger inmutable bloquea `ON DELETE SET NULL`; se desactivan cuentas fijas `test.e2e.<rol>@erp.tecnologicadeloriente.edu.co`.

## Alcance exacto para la siguiente actividad (Act 4.3 — Frontend `web/`)
- Construir `web/` (React 19 + TypeScript estricto + Vite + Tailwind CSS v4 + Recharts) respetando `.stitch/DESIGN.md` (`#f39200` / `#0f172a` / `#f8fafc` / `#047857`, Hanken Grotesk + Inter, modo claro ejecutivo, contraste WCAG AA):
  1. `/login` + flujo obligatorio `/cambiar-clave` (`must_change_password`) + consentimiento Habeas Data Ley 1581.
  2. `/dashboard`: **Dashboard en Tiempo Real** conectado a `GET /api/v1/dashboard/summary` + SSE `GET /api/v1/dashboard/stream` (actualización instantánea sin recargar), mostrando los 9 procesos, los 16 programas activos + 3 en trámite + Maestría, 48 KPIs reales de BD, proyección 5.000 (2027) → 300.000 (2030) y alertas transparentes `DISC-01`..`DISC-04`. **Prohibido hardcodear créditos o datos ilustrativos del mockup Stitch.**
  3. `/carga`: Portal de Carga de Cumplimiento por Responsable (evidencias con hash SHA-256 + medición cuantitativa con semáforo en vivo + historial de auditoría).
  4. `/oferta`: Motor de Oferta Académica y Horarios OR-Tools CP-SAT + simulador de carga docente TC/MT.
  5. `/siac-sgi`: Matriz normativa (Acuerdo 01/2025 12 factores, Decreto 1330/2019, ISO 9001/14001:2026 + 45001:2018, SG-SST Res. 0312, acciones F-SIAC-03) + pestañas para **Cascada PDI 2025–2030** y **Carga Masiva de Matrículas (Presencial/Virtual)**.

## Prohibiciones activas
- **NO abrir, leer ni copiar** ningún archivo `.env`.
- **NO subir a Git** `credentials_initial_local.md`, `_local_storage/`, `.env`, `.venv/`, `_research/` ni `Acreditación_Alta Calidad/`.
- **NO mostrar datos inventados** en el Dashboard; usar `"Sin dato cargado"` si falta línea base y mantener visibles `DISC-01`..`DISC-04`.
