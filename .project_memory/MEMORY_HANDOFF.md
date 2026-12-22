# Memory Handoff #4.1 — ERP Tecnológica del Oriente

## Estado actual
- **Fase en curso:** `FASE_4_EXECUTE` — **Act 4.1 completada y verificada en PostgreSQL 15 real**.
- **Commits previos:** `f7ecdcf` (Fase 1), `cd8b29b` (Fase 2), `9b49a21` (Fase 3).
- **Siguiente actividad exacta:** `4.2` — Backend FastAPI (23 rutas de `contracts/openapi.yaml`), motor **OR-Tools CP-SAT** (`scheduler/`) y servidor **FastMCP** (`mcp/erp_to_mcp/`) + suite `pytest`.
- **Avance estimado:** 70 %.

## Reglas operativas del usuario (obligatorias)
1. **IDIOMA:** hablarle **SIEMPRE** al usuario en **español de Colombia natural**.
2. **MODELOS ANTES DE CADA FASE:** antes de arrancar cualquier fase o sub-actividad, indicar explícitamente el **modelo Gemini recomendado** y preguntar antes de ejecutar.
3. **Plan 100 % Gemini (sin cuota de Claude):**
   - Act 4.1 → `Gemini 4 Neon (Medium)` (hecho)
   - Act 4.2 → **`Gemini 4 Neon (High)`**
   - Act 4.3 → **`Gemini 4 Hydrogen`** (componentes UI) + **`Gemini 4 Neon (Medium)`** (auth y tiempo real)
   - Fase 5 → **`Gemini 4 Neon (High)`** (o `Gemini 4 Carbon` para revisión masiva de logs)

## Verificado en Act 4.1
- **Docker PostgreSQL 15:** `docker-compose.yml` (`postgres:15-alpine`, puerto `54322:5432`, volumen `erp_to_pgdata`).
  - *Nota del entorno Windows:* al finalizar un comando de PowerShell, Antigravity cierra procesos hijos iniciados en esa sesión; cuando se necesite correr pruebas contra `erp_to_postgres`, abrir Docker Desktop o iniciarlo dentro de la misma ejecución.
- **Esquema aplicado sin cambios:** `db/schema.sql` v1.0.0 (`SHA-256: 4c9136d57bb4864647b264bfb95f75fef4897fc7bbc42e75a04850f77f2f5414`), 34 tablas, 38 políticas RLS forzadas, 4 triggers.
- **Rol de aplicación sin privilegios:** `db/init_app_role.sql` (`erp_app_user`, `NOSUPERUSER`, `NOBYPASSRLS`, sin `UPDATE`/`DELETE` en `audit_logs`).
- **Sembrado idempotente (`db/seed.py`):** 9 roles, 3 escuelas, 20 programas (16 vigentes web + 3 en trámite + 1 proyección Maestría), 14 centros de costos, 4 periodos (`2026-2-M1-N1` activo), 3 perfiles docentes (`TC`, `MT`, `catedra`), grupo `COLLEGIUM` + 3 semilleros (`IDEPI`, `SAIF`, `GESTONOVA`), **48 KPIs** + snapshots, **148 preguntas saneadas (0 residuos de química)**, **25 cuentas Argon2id** (`must_change_password = true`).
- **Credenciales iniciales:** guardadas **únicamente** en `credentials_initial_local.md` (ignorado por Git).
- **Pruebas reales (`pytest -v tests/test_db_rls_triggers.py`):** **4 passed in 0.45s** (conteos y saneamiento, trigger en vivo a `kpi_snapshots`, bloqueo RLS cruzado entre programas, e inmutabilidad + cadena SHA-256 en `audit_logs`).

## Prohibiciones activas
- **NO abrir, leer ni copiar** ningún archivo `.env`.
- **NO subir a Git** `credentials_initial_local.md`, `.env`, `.venv/`, `_research/` ni `Acreditación_Alta Calidad/`.
- **NO reutilizar** `LocalStorage` ni `ETO206`/`ETO2026` de `portal-autoevaluacion`.
- **NO ingestar** el texto personal ajeno al SGI de `SIG-PE-MA-01`.
- **NO copiar código** de `openeducat_erp` (LGPL-3) ni `UniTime` (clean-room).
