# Memory Handoff #4.1 (Ajustado v1.1.0) — ERP Tecnológica del Oriente

## Estado actual (listo para cerrar y apagar equipo)
- **Fase en curso:** `FASE_4_EXECUTE` — **Act 4.1 ajustada a v1.1.0 y probada en PostgreSQL 15 real (6/6 `pytest` en verde)**.
- **Commits previos:** `f7ecdcf` (Fase 1), `cd8b29b` (Fase 2), `9b49a21` (Fase 3), `6e96e6a` (Act 4.1 base).
- **Siguiente actividad exacta:** `4.2` — Backend **FastAPI** (29 rutas de `contracts/openapi.yaml` v1.1.0), motor **OR-Tools CP-SAT** (`scheduler/`) y servidor **FastMCP** (`mcp/erp_to_mcp/`, 6 herramientas sin PII) + `pytest`.
- **Avance estimado:** 72 %.

## Reglas operativas obligatorias al reabrir el proyecto
1. **Revisar primero:** `.project_memory/STATE_CHECKPOINT.json`, `.project_memory/MEMORY_HANDOFF.md` y `.project_memory/EPISODIC_MEMORY.json`.
2. **IDIOMA:** hablarle **SIEMPRE** al usuario en **español de Colombia natural**.
3. **CONFIRMACIÓN DE MODELO:** antes de arrancar cualquier fase o sub-actividad, indicar el **modelo Gemini recomendado** y preguntar antes de ejecutar.
4. **Protocolo Multiagente (`.project_memory/EPISODIC_MEMORY.json`):** enrutamiento en cascada (`LOW`: `Gemini 4 Hydrogen` → `MID`: `Gemini 4 Neon Medium` → `HIGH`: `Gemini 4 Neon High` / `Carbon`), Evaluador-Optimizador con umbral **`>= 0.90`**, máx. **`3` reintentos**, panel `MoA` en decisiones críticas y memoria episódica activa.

## Ajustes v1.1.0 verificados hoy
- **Migración aplicada (`db/migrations/002_enrollments_pdi_cascade_pgvector.sql`) y reflejada en `db/schema.sql` (`SHA-256: e19e258bb52182d4ad803922120337c6dfdeeff0dbfa351e0e2c0f412c933a7d`):**
  - `student_enrollment_batches` y `student_enrollments` (carga masiva Presencial/Virtual con `student_ref_hash` SHA-256, Ley 1581 y RLS por programa).
  - `pdi_pillars`, `pdi_objectives`, `pdi_cascade_goals`, `pdi_activities` (cascada PDI 2025–2030 sembrada: **5 pilares, 5 objetivos, 9 metas** hacia Escuelas `EDU`/`ADM`/`ING`, 5.000 [2027] → 300.000 [2030] y Maestrías).
  - `normative_embeddings` (usa extensión gratuita `pgvector` en Supabase Free; fallback `jsonb` automático en Docker `postgres:15-alpine`).
- **Contratos actualizados a v1.1.0:** `contracts/openapi.yaml` (**29 rutas**) y `contracts/mcp.json` (**6 herramientas**, nueva `to_get_pdi_cascade_progress`).
- **Arquitectura actualizada:** `docs/ARCHITECTURE.md` incluye sección 7 (Arnés Multiagente, matrículas masivas, cascada PDI 2025–2030, `pgvector`, OIDC y observabilidad gratuita).
- **Pruebas reales (`pytest -v tests/test_db_rls_triggers.py`):** **6 passed in 0.86s** (usando rol `erp_app_user` `NOBYPASSRLS`).
- **Credenciales iniciales:** conservadas en `credentials_initial_local.md` (ignorado por Git).
- **Docker:** volumen persistente `erp_to_pgdata`. En Windows+Antigravity abrir Docker Desktop al reanudar si se quiere consultar la BD de inmediato.

## Prohibiciones activas
- **NO abrir, leer ni copiar** ningún archivo `.env`.
- **NO subir a Git** `credentials_initial_local.md`, `.env`, `.venv/`, `_research/` ni `Acreditación_Alta Calidad/`.
- **NO reutilizar** `LocalStorage` ni `ETO206`/`ETO2026` de `portal-autoevaluacion`.
- **NO ingestar** el texto personal ajeno al SGI de `SIG-PE-MA-01`.
- **NO copiar código** de `openeducat_erp` (LGPL-3) ni `UniTime` (clean-room).
- **Nota normativa ISO:** los documentos locales y la nueva orden citan `ISO 9001:2025` / `ISO 14001:2025`; mantener referencia técnica a las ediciones efectivamente publicadas a dic-2026 (`ISO 9001:2026` e `ISO 14001:2026`, más `ISO 45001:2018` vigente / `2027` en DIS).
