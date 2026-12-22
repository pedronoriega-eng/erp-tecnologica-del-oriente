---
name: to-supabase-rls
description: "Reglas de diseño PostgreSQL y Row-Level Security (RLS) en Supabase Free para el ERP de la Corporación Escuela Tecnológica del Oriente: aislamiento por rol y programa, triggers de KPIs en tiempo real, audit trail inmutable y límites del plan gratuito."
license: MIT
adapted_from:
  - supabase-postgres-best-practices (_research/skills/sickn33/skills/supabase-postgres-best-practices/SKILL.md)
  - database-security (_research/skills/sickn33/skills/database-security/SKILL.md)
upstream_license: MIT
---

# TO — Supabase PostgreSQL, RLS y Tiempo Real

Skill adaptada para la **Corporación Escuela Tecnológica del Oriente** (NIT `890.206.758-5`, código ICFES `5801`).

## Reglas obligatorias

1. **RLS estricto en todas las tablas de negocio:**
   - Activar `ALTER TABLE <tabla> ENABLE ROW LEVEL SECURITY;` y `ALTER TABLE <tabla> FORCE ROW LEVEL SECURITY;` en cada tabla expuesta.
   - Nunca confiar en filtros del frontend. El aislamiento de datos por proceso (`role_code`) y programa (`user_program_scopes.program_id`) se exige en el motor PostgreSQL.
   - Indexar siempre las columnas usadas en políticas RLS (`user_id`, `program_id`, `process_code`, `period_id`).
2. **Actualización inmediata del Dashboard (`kpi_snapshots` + Realtime):**
   - Toda inserción o actualización en `metric_measurements` o `evidence_submissions` dispara un trigger `AFTER INSERT OR UPDATE` en PL/pgSQL que recalcula el registro afectado en `kpi_snapshots` (estado semáforo `verde` / `amarillo` / `rojo`, porcentaje de avance y `updated_at`).
   - Publicar **únicamente** `kpi_snapshots` (y vistas agregadas sin PII) en `supabase_realtime`.
3. **Audit trail append-only con hash encadenado:**
   - Tabla `audit_logs` sin permisos de `UPDATE` ni `DELETE` para roles de aplicación.
   - Cada fila calcula `entry_hash = sha256(prev_hash || actor_id || action || entity || entity_id || payload_hash || created_at)`.
4. **Hardening de BD y Storage:**
   - Cero funciones peligrosas expuestas a `anon` o `authenticated` (`SECURITY DEFINER` con `SET search_path = public, pg_temp;` explícito).
   - Bucket de evidencias `evidences-private` siempre privado, acceso mediante URLs firmadas temporales (<= 10 min) y verificación de `sha256` + MIME permitido (PDF, XLSX, DOCX, PNG, JPG).
5. **Conciencia del plan Supabase Free:**
   - Límites reales: **500 MB de base de datos**, **1 GB de Storage**, **50.000 MAU**, **200 conexiones Realtime concurrentes**, pausa por inactividad de 7 días.
   - Prohibido guardar binarios en columnas `bytea`; todo archivo va a Storage.
   - Planificar purga/archivo de logs viejos y documentar el umbral de migración a Pro/dedicado antes de superar 5.000 estudiantes.

## Verificación antes de cerrar cambios SQL
- Ejecutar pruebas negativas por rol (un coordinador de un programa no puede leer ni escribir datos de otro `program_id`).
- Comprobar que `EXPLAIN` use índices en las consultas de `kpi_snapshots`.
- Confirmar ausencia de `service_role_key` en frontend, repositorios o logs.
