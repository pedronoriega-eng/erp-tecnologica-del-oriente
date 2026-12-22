# Arquitectura del ERP — Corporación Escuela Tecnológica del Oriente

Versión: 1.0 (Fase 2 · Act 2.2) · Fecha: 2026-12-21  
Institución: **Corporación Escuela Tecnológica del Oriente** (NIT `890.206.758-5`, código ICFES `5801`, Personería Jurídica Res. 2680 del 5 ago 1998).

## 1. Vista general por capas (100% gratuita y Zero-Trust para arranque/piloto)

```mermaid
flowchart TD
  U["Responsables de Proceso y Coordinaciones (9 roles + 16 programas)"] --> FE["Capa Frontend: React 19 + TypeScript + Vite + Tailwind (Vercel/Cloudflare Pages Free)"]
  FE -->|"JWT / TLS 1.3"| API["Capa Backend: FastAPI + Pydantic v2 + Argon2id (Render/Koyeb Free o Docker)"]
  FE -->|"RLS + WebSocket WSS"| SUPA_RT["Supabase Realtime (postgres_changes en kpi_snapshots)"]
  FE -->|"URL firmada <= 10 min"| SUPA_ST["Supabase Storage privado (evidences-private)"]
  API -->|"Pooler SSL"| DB["Supabase PostgreSQL 15+ (RLS forzado + Triggers + Audit SHA-256)"]
  API --> SOLVER["Motor Académico: Google OR-Tools CP-SAT (Clean-Room UniTime/cpsolver)"]
  AGENT["Agentes IA / Clientes MCP"] -->|"Bearer scope + TLS/stdio"| MCP["Capa MCP: FastMCP Python (solo lectura y simulación, sin PII)"]
  MCP -->|"Consultas agregadas"| DB
  DB -->|"AFTER INSERT/UPDATE"| TRIG["Trigger PL/pgSQL recalcula kpi_snapshots"]
  TRIG --> SUPA_RT
  API --> AUD["audit_logs (append-only, cadena SHA-256)"]
```

## 2. Flujo de actualización inmediata del Dashboard

```mermaid
sequenceDiagram
  actor R as Responsable de Proceso
  participant UI as Portal de Carga (React/TS)
  participant ST as Storage Privado
  participant API as FastAPI + RBAC
  participant DB as PostgreSQL (RLS)
  participant RT as Supabase Realtime
  participant D as Dashboard Ejecutivo

  R->>UI: Ingresa con credenciales únicas (JWT + cambio clave primer ingreso)
  UI->>API: POST /api/v1/evidences/upload-url (programa, KPI, MIME, SHA-256)
  API->>DB: Verifica rol + user_program_scopes
  API-->>UI: URL firmada temporal (<=10 min)
  UI->>ST: Sube evidencia PDF/XLSX/DOCX
  UI->>API: POST /api/v1/measurements (valor, periodo, evidencia_id)
  API->>DB: INSERT metric_measurements + audit_logs (hash encadenado)
  DB->>DB: Trigger PL/pgSQL recalcula kpi_snapshots y semáforo
  DB-->>RT: Emite evento postgres_changes (solo tabla agregada sin PII)
  RT-->>D: Actualiza tarjeta KPI, gráficos y marca de tiempo al instante
```

## 3. Justificación técnica por capa

### 3.1 Capa Frontend (`web/`)
- **Tecnologías:** React 19, TypeScript (`strict`), Vite, Tailwind CSS v4, Recharts, `@supabase/supabase-js`.
- **Diseño:** tokens importados desde **Google Stitch** (`https://stitch.google.com/u/1/`, Fase 3) respetando paleta institucional verificada (`#f39200` / `#0f172a`, Hanken Grotesk/Outfit + Inter) y contraste WCAG AA.
- **Hosting gratuito:** Cloudflare Pages Free o Vercel Free (TLS 1.3 automático, encabezados `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).
- **Por qué no usar `LocalStorage` como base de datos:** en `portal-autoevaluacion` existente se detectó que `LocalStorage` impide consolidar datos entre dispositivos. En este ERP el navegador nunca actúa como fuente de verdad.

### 3.2 Capa Backend / API y Motor de Horarios (`api/`, `scheduler/`)
- **Tecnologías:** FastAPI, Pydantic v2 (`extra="forbid"`), `argon2-cffi` (Argon2id), PyJWT, `asyncpg`/SQLAlchemy 2.0, **Google OR-Tools CP-SAT (Apache-2.0)**.
- **Clean-room frente a `openeducat_erp` y `UniTime`:**
  - De `openeducat_erp` (14 módulos, 70 entidades, LGPL-3) se toma únicamente la separación conceptual de dominio (admisión, programas, estudiantes, profesores, horarios, evaluación, biblioteca/medios).
  - De `UniTime` (221 entidades base) y `UniTime/cpsolver` (24 restricciones, 46 criterios) se replica el **modelo matemático** en Python sin desplegar Java/Tomcat ni copiar código fuente.
- **Reglas académicas reales incorporadas en el solver:**
  - Semestres de **16 semanas** en **2 momentos de 8 semanas** y **3 ingresos por semestre (6 al año: N1–N6)**.
  - Relación de créditos: 1 crédito = 48 h totales (Presencial `1:2`, Virtual `1:3`, 1 h sincrónica semanal en virtual).
  - Topes docentes verificados (`prsentacion modelo.pdf`):
    - **Tiempo Completo (TC):** 40 h/sem (30 directas; **22 h** con función sustantiva), 480 h/semestre, tope 400 est/bloque y 800/semestre, 8–10 grupos, máx. 6 asignaturas, tamaño máx. grupo 70.
    - **Medio Tiempo (MT):** 20 h/sem (14 directas; **12 h** con función sustantiva), 250 h/semestre, tope 225 est/bloque y 450/semestre, 3–5 grupos, máx. 4 asignaturas, tamaño máx. grupo 70.
  - Distribución horaria Decreto 1330 / Acuerdo 01 2025: 16 h docencia (40%), 8 h preparación (20%), 10 h investigación (25%), 4 h extensión (10%), 2 h gestión (5%) — parametrizable hacia esquema alternativo 28/10/2.
  - Restricciones duras: `RoomConstraint`, `InstructorConstraint`, `ClassLimitConstraint`, `NoStudentOnlineConflicts`, disponibilidad docente y límites TC/MT.
  - Restricciones blandas (función objetivo): `SpreadConstraint`, `InstructorFairness`, `RoomPreferences`, `BackToBackInstructorPreferences` y `DepartmentBalancingPenalty`.
- **Hosting gratuito:** Render Free / Koyeb Free (servicio stateless) o contenedor Docker en infraestructura institucional.

### 3.3 Capa Servidores MCP (`mcp/erp_to_mcp/`)
- **Tecnología:** Python `FastMCP` (stdio local o HTTP Streamable sobre TLS 1.3).
- **Herramientas expuestas (solo lectura y simulación por defecto):**
  - `to_get_kpis_summary(process_code, program_id, period_code)`
  - `to_get_program_gaps_acuerdo01(program_id)`
  - `to_get_decree1330_status(program_id)`
  - `to_simulate_faculty_load(dedicacion, num_grupos, modalidad, num_estudiantes)`
  - `to_get_satv_aggregates(program_id, period_code)`
- **Seguridad MCP:** Bearer token con scope de proceso, validación estricta Pydantic, respuestas sin PII (solo agregados y códigos), protección contra inyección de prompts en textos de evidencias, log estructurado por llamada.

### 3.4 Capa Base de Datos, Realtime y Storage (Supabase Free — PostgreSQL 15+)
- **Bloques de tablas principales** (el DDL exacto y hash se formalizan en Fase 3 `db/schema.sql`):
  - Identidad y acceso: `roles`, `users`, `user_program_scopes`, `refresh_sessions`, `consent_records` (Ley 1581).
  - Estructura institucional: `schools`, `programs` (16 vigentes + soporte a 3 en trámite y futuras Maestrías), `academic_periods` (16 sem / 2 momentos / N1–N6), `cost_centers` (14 centros).
  - Académico y horarios: `courses`, `curriculum_versions`, `class_sections`, `rooms`, `instructors`, `instructor_workload_profiles`, `timetable_runs`, `timetable_assignments`.
  - Cumplimiento normativo: `kpi_definitions`, `kpi_targets`, `metric_measurements`, `evidence_files`, `evidence_submissions`, `improvement_plans` (F-SIAC-03), `audit_findings`, `sgi_risks_iperc`.
  - Bienestar e Investigación: `satv_alert_aggregates` (reglas SAT-V 2026 sin PII sensible en Realtime), `research_groups` (`COLLEGIUM`), `research_seedbeds` (`IDEPI`, `SAIF`, `GESTONOVA`), `research_products`, `external_agreements`.
  - Tiempo real y auditoría: `kpi_snapshots` (única tabla agregada publicada en Realtime), `audit_logs` (append-only con `prev_hash` + `entry_hash` SHA-256).
- **RLS obligatorio:** `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` en todas las tablas operativas. Ninguna clave `service_role` se expone en el cliente.
- **Storage:** bucket privado `evidences-private`, límite de tamaño por archivo (p. ej. 10 MB), validación de MIME (`pdf`, `xlsx`, `docx`, `png`, `jpg`), hash SHA-256 calculado en cliente y verificado en servidor.

## 4. Seguridad Zero-Trust y Habeas Data (Ley 1581 de 2012)
| Control | Implementación |
|---|---|
| Hashing de contraseñas | Argon2id (`memory_cost=65536`, `time_cost=3`, `parallelism=1`). Cero contraseñas en texto plano en BD o Git. |
| Primer ingreso | `must_change_password = true` obligatorio antes de acceder a endpoints operativos. |
| Sesiones | JWT de corta vida (<= 30 min) con algoritmo fijo + `iss`/`aud`, refresh opaco rotativo con revocación en servidor. |
| Autorización | Doble barrera: FastAPI (`role_code` + `program_id` scope) y PostgreSQL RLS. |
| Trazabilidad | `audit_logs` append-only con cadena SHA-256 (sin `UPDATE`/`DELETE` para rol app). |
| Habeas Data (Ley 1581 / Dec. 1377) | Registro de autorización previa (`consent_records`), principio de minimización, política de retención, flujo **ARCO** (consulta <= 10 días hábiles; reclamo/supresión <= 15 días hábiles) y anonimización real en vistas analíticas/MCP. |
| CI/CD y secretos | `gitleaks`, `pip-audit`, `npm audit --audit-level=high` en GitHub Actions gratuito. Archivos `.env`, `_research/` y `Acreditación_Alta Calidad/` excluidos de Git. |

## 5. Límites reales del Free Tier y ruta de escalamiento (2026 -> 2030)

El plan gratuito alcanza **únicamente** para piloto, gestión interna de responsables y operación inicial. **No** alcanza para 300.000 estudiantes matriculados.

| Escenario | Estudiantes | Infraestructura recomendada | Motivo técnico / umbral de migración |
|---|---|---|---|
| **Piloto / Arranque (2026)** | 664 – 1.500 (solo responsables y directivos en ERP) | **Supabase Free** (500 MB BD, 1 GB Storage, 50k MAU, 200 conexiones Realtime, pausa tras 7 días inactivo) + Vercel/Cloudflare Pages Free + Render/Koyeb Free | Costo $0. Ideal para carga de cumplimiento por ~25 cuentas institucionales. Programar ping de salud semanal en GitHub Actions para evitar pausa (respetando términos del proveedor). |
| **Crecimiento (2027)** | ~5.000 | **Supabase Pro** (8 GB BD, 100 GB Storage, backups diarios, sin pausa) + VPS pequeño para API/OR-Tools + Cloudflare R2/S3 para PDFs históricos | El volumen de evidencias (PDF/XLSX) supera rápido 1 GB y el solver requiere CPU constante sin cold starts. |
| **Masificación (2028–2029)** | 50.000 – 150.000 | **PostgreSQL dedicado** (primario + réplica lectura) + Redis + worker Celery para OR-Tools/SAT-V + Object Storage S3/R2 + CDN | Concurrencia alta de matrículas y alertas SAT-V requiere colas asíncronas y separación OLTP/analítica. |
| **Escala objetivo (2030)** | **300.000** | Clúster HA PostgreSQL (particionamiento por periodo/programa, PgBouncer) + réplica OLAP (ClickHouse o DuckDB/Parquet) + múltiples réplicas FastAPI + SSO institucional (OIDC/SAML) + SIEM | 300.000 estudiantes superan órdenes de magnitud cualquier capa gratuita. Esta arquitectura desacoplada permite migrar sin reescribir reglas de negocio ni UI. |

## 6. Riesgos técnicos mitigados
1. **Reutilización insegura de `portal-autoevaluacion`:** se descarta su `LocalStorage` y su contraseña fija (`ETO206`/`ETO2026`); solo se migra su banco de 148 preguntas Likert una vez saneado de referencias a "química".
2. **Higiene documental:** el contenido personal ajeno al SGI encontrado en `SIG-PE-MA-01` queda vetado; nunca entra a BD, RAG ni MCP.
3. **Actualización normativa ISO:** el ERP modela **ISO 9001:2026**, **ISO 14001:2026** e **ISO 45001:2018** (con nota de transición ISO 45001:2027 en DIS).

## 7. Ajustes v1.1.0: Arnés Multiagente, Matrícula Masiva, Cascada PDI 2025–2030 y Observabilidad
- **Arnés Multiagente y Memoria Episódica (`.project_memory/EPISODIC_MEMORY.json`):** enrutamiento en cascada (`LOW`: `Gemini 4 Hydrogen` → `MID`: `Gemini 4 Neon Medium` → `HIGH`: `Gemini 4 Neon High` / `Carbon`), circuito Evaluador-Optimizador con umbral mínimo **`0.90`** y máximo `3` reintentos, panel `MoA` para decisiones críticas y 4 operaciones lógicas MCP (`delegate_subtask`, `run_moa_panel`, `evaluate_candidate_output`, `log_episodic_reflection`).
- **Carga masiva de matrículas (`student_enrollment_batches` / `student_enrollments`):** soporta importación por lote separando modalidad **Presencial** y **Virtual**, usando `student_ref_hash` (SHA-256) para cumplir Ley 1581/2012 y RLS por `program_id`.
- **Cascada PDI 2025–2030 (`pdi_pillars` → `pdi_objectives` → `pdi_cascade_goals` → `pdi_activities`):** alinea los 5 pilares estratégicos hacia las 3 Escuelas (`EDU`, `ADM`, `ING`), programas, metas 5.000 (2027) → 300.000 (2030), transición a **Corporación Universitaria Tecnológica del Oriente** y oferta de **Maestrías**, con actividades y responsables medibles.
- **Capa vectorial (`normative_embeddings`):** usa extensión gratuita **`pgvector`** (`vector(768)`) en Supabase Free y fallback `jsonb` automático en Docker `postgres:15-alpine`.
- **OIDC y Observabilidad open-source:** preparada integración futura con SSO OIDC institucional (Keycloak o proveedor corporativo), más logs JSON estructurados, `request_id` por petición y endpoint `/api/v1/health` (listo para métricas Prometheus/Grafana OSS en fase de escalamiento).

