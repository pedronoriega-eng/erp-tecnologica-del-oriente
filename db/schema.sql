-- =============================================================================
-- ERP INTEGRAL — CORPORACIÓN ESCUELA TECNOLÓGICA DEL ORIENTE
-- NIT: 890.206.758-5 | Código ICFES: 5801 | Personería Jurídica Res. 2680/1998
-- Versión de esquema: 1.1.0 (Fase 3 + Ajuste Act 4.1: Matrículas, PDI 2025-2030, pgvector)
-- Compatible con: PostgreSQL 15+ / Supabase Free
-- Principios: Zero-Trust, RLS forzado, audit trail SHA-256 append-only,
--             triggers PL/pgSQL hacia kpi_snapshots -> Supabase Realtime,
--             Ley 1581/2012 (Habeas Data), clean-room openeducat + UniTime.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. IDENTIDAD, RBAC (9 ROLES) Y PROTECCIÓN DE DATOS (LEY 1581/2012)
-- -----------------------------------------------------------------------------

CREATE TABLE public.roles (
    code            text PRIMARY KEY,
    display_name    text NOT NULL,
    description     text NOT NULL,
    process_code    text,
    is_system_admin boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT roles_code_chk CHECK (code IN (
        'admin',
        'rectoria',
        'vicerrectoria_academica',
        'planeacion_pdi',
        'calidad_siac_sgi',
        'coordinacion_programa',
        'investigacion',
        'extension_proyeccion',
        'bienestar'
    ))
);

CREATE TABLE public.users (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email                   text NOT NULL UNIQUE,
    full_name               text NOT NULL,
    role_code               text NOT NULL REFERENCES public.roles(code) ON DELETE RESTRICT,
    process_code            text,
    password_hash           text NOT NULL, -- Exclusivamente Argon2id ($argon2id$...)
    must_change_password    boolean NOT NULL DEFAULT true,
    is_active               boolean NOT NULL DEFAULT true,
    failed_login_attempts   integer NOT NULL DEFAULT 0,
    locked_until            timestamptz,
    last_login_at           timestamptz,
    created_at              timestamptz NOT NULL DEFAULT now(),
    updated_at              timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_email_chk CHECK (position('@' in email) > 1),
    CONSTRAINT users_argon2_chk CHECK (password_hash LIKE '$argon2id$%')
);

CREATE INDEX idx_users_role_code ON public.users(role_code);
CREATE INDEX idx_users_process_code ON public.users(process_code);

CREATE TABLE public.refresh_sessions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    token_sha256    text NOT NULL UNIQUE,
    family_id       uuid NOT NULL,
    expires_at      timestamptz NOT NULL,
    revoked_at      timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_sessions_user ON public.refresh_sessions(user_id);
CREATE INDEX idx_refresh_sessions_family ON public.refresh_sessions(family_id);

-- Ley 1581/2012 y Decreto 1377/2013
CREATE TABLE public.consent_records (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             uuid REFERENCES public.users(id) ON DELETE SET NULL,
    subject_ref_hash    text NOT NULL, -- Hash seudónimo (no almacenar cédula cruda)
    policy_version      text NOT NULL,
    purpose             text NOT NULL,
    accepted            boolean NOT NULL,
    ip_hash             text,
    accepted_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_consent_records_user ON public.consent_records(user_id);

CREATE TABLE public.arco_requests (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid REFERENCES public.users(id) ON DELETE SET NULL,
    request_type    text NOT NULL CHECK (request_type IN ('consulta','actualizacion','rectificacion','supresion','revocatoria')),
    description     text NOT NULL,
    status          text NOT NULL DEFAULT 'radicada' CHECK (status IN ('radicada','en_tramite','respondida','cerrada','rechazada')),
    due_at          timestamptz NOT NULL, -- 10 días hábiles consulta / 15 días hábiles reclamo
    response_notes  text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_arco_requests_status ON public.arco_requests(status);

-- -----------------------------------------------------------------------------
-- 2. ESTRUCTURA INSTITUCIONAL (ESCUELAS, PROGRAMAS, PERIODOS, CENTROS COSTO)
-- -----------------------------------------------------------------------------

CREATE TABLE public.schools (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        text NOT NULL UNIQUE,
    name        text NOT NULL UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.programs (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id           uuid NOT NULL REFERENCES public.schools(id) ON DELETE RESTRICT,
    code                text NOT NULL UNIQUE,
    name                text NOT NULL,
    level               text NOT NULL CHECK (level IN (
        'tecnico_profesional','tecnologia','profesional','licenciatura','especializacion','maestria'
    )),
    modality            text NOT NULL CHECK (modality IN ('presencial','virtual','registro_unico','hibrida')),
    snies_code          text,
    resolution_rc       text,
    credits             integer CHECK (credits > 0),
    duration_label      text,
    campus              text DEFAULT 'Bucaramanga',
    status              text NOT NULL DEFAULT 'vigente' CHECK (status IN ('vigente','en_tramite','proyectado_maestria','inactivo')),
    accreditation_state text NOT NULL DEFAULT 'sin_iniciar' CHECK (accreditation_state IN ('sin_iniciar','diagnostico','autoevaluacion','radicado','acreditado')),
    source_url          text,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_programs_school ON public.programs(school_id);
CREATE INDEX idx_programs_modality ON public.programs(modality);
CREATE INDEX idx_programs_status ON public.programs(status);

CREATE TABLE public.user_program_scopes (
    user_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    program_id  uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
    can_write   boolean NOT NULL DEFAULT true,
    granted_by  uuid REFERENCES public.users(id) ON DELETE SET NULL,
    granted_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, program_id)
);

CREATE INDEX idx_user_program_scopes_program ON public.user_program_scopes(program_id);

-- Calendario académico TO: 16 semanas = 2 momentos de 8 semanas, 3 ingresos/semestre (N1-N6)
CREATE TABLE public.academic_periods (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code            text NOT NULL UNIQUE, -- Ej: 2026-2-M1-N1
    year            integer NOT NULL CHECK (year BETWEEN 2020 AND 2040),
    semester        smallint NOT NULL CHECK (semester IN (1, 2)),
    moment          smallint CHECK (moment IN (1, 2)),
    intake_code     text CHECK (intake_code IN ('N1','N2','N3','N4','N5','N6')),
    start_date      date NOT NULL,
    end_date        date NOT NULL,
    is_active       boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT academic_periods_dates_chk CHECK (end_date > start_date)
);

CREATE TABLE public.cost_centers (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        text NOT NULL UNIQUE,
    name        text NOT NULL UNIQUE,
    process_code text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. NÚCLEO ACADÉMICO Y MOTOR OR-TOOLS (CLEAN-ROOM OPENEDUCAT + UNITIME)
-- -----------------------------------------------------------------------------

CREATE TABLE public.courses (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id          uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    code                text NOT NULL,
    name                text NOT NULL,
    semester_number     smallint CHECK (semester_number BETWEEN 1 AND 12),
    credits             integer NOT NULL CHECK (credits BETWEEN 1 AND 12),
    total_hours         integer NOT NULL CHECK (total_hours = credits * 48),
    direct_hours        integer NOT NULL CHECK (direct_hours >= 0),
    independent_hours   integer NOT NULL CHECK (independent_hours >= 0),
    course_type         text NOT NULL DEFAULT 'teorica' CHECK (course_type IN ('teorica','teorico_practica','practica')),
    is_virtualized      boolean NOT NULL DEFAULT false,
    created_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (program_id, code)
);

CREATE INDEX idx_courses_program ON public.courses(program_id);

CREATE TABLE public.rooms (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        text NOT NULL UNIQUE,
    campus      text NOT NULL, -- Sede A, Sede C, Virtual LMS
    room_type   text NOT NULL CHECK (room_type IN ('aula','laboratorio','auditorio','sala_virtual')),
    capacity    integer NOT NULL CHECK (capacity > 0 AND capacity <= 500),
    is_active   boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.instructors (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             uuid UNIQUE REFERENCES public.users(id) ON DELETE SET NULL,
    institutional_code  text NOT NULL UNIQUE,
    display_name        text NOT NULL, -- No almacenar cédula ni celular en tablas académicas
    highest_degree      text NOT NULL CHECK (highest_degree IN ('profesional','especialista','magister','doctor_en_curso','doctor')),
    dedication          text NOT NULL CHECK (dedication IN ('TC','MT','catedra')),
    school_id           uuid REFERENCES public.schools(id) ON DELETE SET NULL,
    is_active           boolean NOT NULL DEFAULT true,
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_instructors_school ON public.instructors(school_id);

-- Parámetros verificados (prsentacion modelo.pdf + Nueva malla TS)
CREATE TABLE public.instructor_workload_profiles (
    id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dedication                  text NOT NULL UNIQUE CHECK (dedication IN ('TC','MT','catedra')),
    weekly_contract_hours       numeric(5,2) NOT NULL,
    max_direct_teaching_hours   numeric(5,2) NOT NULL,
    max_teaching_with_substantive numeric(5,2) NOT NULL,
    max_semester_hours          numeric(6,2) NOT NULL,
    max_students_per_block      integer NOT NULL,
    max_students_per_semester   integer NOT NULL,
    max_groups                  integer NOT NULL,
    max_courses                 integer NOT NULL,
    max_group_size              integer NOT NULL DEFAULT 70,
    pct_docencia                numeric(5,2) NOT NULL DEFAULT 40.00,
    pct_preparacion             numeric(5,2) NOT NULL DEFAULT 20.00,
    pct_investigacion           numeric(5,2) NOT NULL DEFAULT 25.00,
    pct_extension               numeric(5,2) NOT NULL DEFAULT 10.00,
    pct_gestion                 numeric(5,2) NOT NULL DEFAULT 5.00
);

CREATE TABLE public.class_sections (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id           uuid NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
    program_id          uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    period_id           uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    section_code        text NOT NULL,
    modality            text NOT NULL CHECK (modality IN ('presencial','virtual')),
    expected_enrollment integer NOT NULL CHECK (expected_enrollment > 0 AND expected_enrollment <= 70),
    weekly_blocks       smallint NOT NULL DEFAULT 1 CHECK (weekly_blocks BETWEEN 1 AND 8),
    assigned_instructor uuid REFERENCES public.instructors(id) ON DELETE SET NULL,
    created_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (course_id, period_id, section_code)
);

CREATE INDEX idx_class_sections_program_period ON public.class_sections(program_id, period_id);

CREATE TABLE public.timetable_runs (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    period_id           uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    requested_by        uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    solver_engine       text NOT NULL DEFAULT 'ortools-cp-sat',
    status              text NOT NULL DEFAULT 'en_ejecucion' CHECK (status IN ('en_ejecucion','optimo','factible','infactible','error')),
    objective_value     numeric(12,4),
    hard_conflicts      integer NOT NULL DEFAULT 0,
    solve_duration_ms   integer,
    parameters_json     jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.timetable_assignments (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id          uuid NOT NULL REFERENCES public.timetable_runs(id) ON DELETE CASCADE,
    section_id      uuid NOT NULL REFERENCES public.class_sections(id) ON DELETE CASCADE,
    room_id         uuid NOT NULL REFERENCES public.rooms(id) ON DELETE RESTRICT,
    instructor_id   uuid NOT NULL REFERENCES public.instructors(id) ON DELETE RESTRICT,
    day_of_week     smallint NOT NULL CHECK (day_of_week BETWEEN 1 AND 6),
    slot_start      time NOT NULL,
    slot_end        time NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT timetable_slot_chk CHECK (slot_end > slot_start)
);

CREATE INDEX idx_timetable_assignments_run ON public.timetable_assignments(run_id);
CREATE INDEX idx_timetable_assignments_room_day ON public.timetable_assignments(room_id, day_of_week);
CREATE INDEX idx_timetable_assignments_instr_day ON public.timetable_assignments(instructor_id, day_of_week);

-- -----------------------------------------------------------------------------
-- 4. CATÁLOGO KPIs, EVIDENCIAS, SIAC-SGI, RIESGOS Y ENCUESTAS
-- -----------------------------------------------------------------------------

CREATE TABLE public.kpi_definitions (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code                    text NOT NULL UNIQUE, -- Ej: SGI-AMB-01, SIAC-F06-02, PDI-2030-01
    name                    text NOT NULL,
    dimension               text NOT NULL,
    process_code            text NOT NULL,
    owner_role_code         text NOT NULL REFERENCES public.roles(code) ON DELETE RESTRICT,
    normative_framework     text NOT NULL,
    cesu_or_1330_ref        text,
    formula_desc            text NOT NULL,
    unit                    text NOT NULL,
    direction               text NOT NULL DEFAULT 'gte' CHECK (direction IN ('gte','lte','eq','range')),
    target_value            numeric(14,4),
    target_label            text NOT NULL,
    frequency               text NOT NULL CHECK (frequency IN ('mensual','trimestral','semestral','anual','bienal')),
    baseline_note           text,
    reconciliation_status   text NOT NULL DEFAULT 'sin_dato_cargado',
    source_doc              text,
    created_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_kpi_definitions_process ON public.kpi_definitions(process_code);
CREATE INDEX idx_kpi_definitions_owner_role ON public.kpi_definitions(owner_role_code);

CREATE TABLE public.kpi_targets (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kpi_id          uuid NOT NULL REFERENCES public.kpi_definitions(id) ON DELETE CASCADE,
    program_id      uuid REFERENCES public.programs(id) ON DELETE CASCADE, -- NULL = meta institucional
    period_id       uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE CASCADE,
    target_numeric  numeric(14,4) NOT NULL,
    warning_min     numeric(14,4),
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_kpi_targets_scope
    ON public.kpi_targets (kpi_id, COALESCE(program_id, '00000000-0000-0000-0000-000000000000'::uuid), period_id);

CREATE TABLE public.evidence_files (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    bucket_name     text NOT NULL DEFAULT 'evidences-private',
    storage_path    text NOT NULL UNIQUE,
    original_name   text NOT NULL,
    mime_type       text NOT NULL CHECK (mime_type IN (
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/png',
        'image/jpeg'
    )),
    size_bytes      bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760), -- Máx. 10 MB (Supabase Free)
    sha256_hex      text NOT NULL CHECK (length(sha256_hex) = 64),
    uploaded_by     uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    uploaded_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.evidence_submissions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kpi_id          uuid NOT NULL REFERENCES public.kpi_definitions(id) ON DELETE RESTRICT,
    program_id      uuid REFERENCES public.programs(id) ON DELETE RESTRICT,
    period_id       uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    process_code    text NOT NULL,
    evidence_file_id uuid REFERENCES public.evidence_files(id) ON DELETE RESTRICT,
    title           text NOT NULL,
    description     text,
    normative_ref   text NOT NULL, -- Decreto 1330 / Acuerdo 01/2025 / ISO 9001:2026 / etc.
    status          text NOT NULL DEFAULT 'enviado' CHECK (status IN ('borrador','enviado','en_revision','aprobado','devuelto')),
    version_no      integer NOT NULL DEFAULT 1,
    submitted_by    uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reviewed_by     uuid REFERENCES public.users(id) ON DELETE RESTRICT,
    review_notes    text,
    submitted_at    timestamptz NOT NULL DEFAULT now(),
    reviewed_at     timestamptz
);

CREATE INDEX idx_evidence_sub_kpi_period ON public.evidence_submissions(kpi_id, period_id);
CREATE INDEX idx_evidence_sub_program ON public.evidence_submissions(program_id);
CREATE INDEX idx_evidence_sub_process ON public.evidence_submissions(process_code);
CREATE INDEX idx_evidence_sub_status ON public.evidence_submissions(status);

CREATE TABLE public.metric_measurements (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kpi_id                  uuid NOT NULL REFERENCES public.kpi_definitions(id) ON DELETE RESTRICT,
    program_id              uuid REFERENCES public.programs(id) ON DELETE RESTRICT,
    period_id               uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    process_code            text NOT NULL,
    numerator               numeric(14,4),
    denominator             numeric(14,4) CHECK (denominator IS NULL OR denominator <> 0),
    measured_value          numeric(14,4) NOT NULL,
    evidence_submission_id  uuid REFERENCES public.evidence_submissions(id) ON DELETE SET NULL,
    notes                   text,
    recorded_by             uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    recorded_at             timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_measurements_kpi_period ON public.metric_measurements(kpi_id, period_id);
CREATE INDEX idx_measurements_program ON public.metric_measurements(program_id);
CREATE INDEX idx_measurements_process ON public.metric_measurements(process_code);

-- Planes de mejoramiento (F-SIAC-03)
CREATE TABLE public.improvement_plans (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code                text NOT NULL UNIQUE,
    program_id          uuid REFERENCES public.programs(id) ON DELETE RESTRICT,
    process_code        text NOT NULL,
    factor_or_condicion text NOT NULL,
    opportunity_desc    text NOT NULL,
    action_goal         text NOT NULL,
    responsible_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    budget_cop          numeric(14,2) DEFAULT 0 CHECK (budget_cop >= 0),
    budget_source       text,
    due_date            date NOT NULL,
    progress_pct        numeric(5,2) NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    status              text NOT NULL DEFAULT 'en_tiempo' CHECK (status IN ('en_tiempo','con_rezago','critico','cerrado_eficaz')),
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_improvement_plans_program ON public.improvement_plans(program_id);
CREATE INDEX idx_improvement_plans_status ON public.improvement_plans(status);

CREATE TABLE public.sgi_risks_iperc (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    process_code        text NOT NULL,
    standard_ref        text NOT NULL, -- ISO 9001:2026 / ISO 14001:2026 / ISO 45001:2018 / Dec. 1072/2015
    hazard_or_risk      text NOT NULL,
    impact_level        smallint NOT NULL CHECK (impact_level BETWEEN 1 AND 5),
    probability_level   smallint NOT NULL CHECK (probability_level BETWEEN 1 AND 5),
    control_action      text,
    status              text NOT NULL DEFAULT 'abierto' CHECK (status IN ('abierto','mitigado','aceptado','cerrado')),
    owner_user_id       uuid REFERENCES public.users(id) ON DELETE SET NULL,
    updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Estándares mínimos SG-SST (Res. 0312/2019: 60 o 21 según nómina confirmada)
CREATE TABLE public.sgi_sst_standards (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    regime          smallint NOT NULL CHECK (regime IN (21, 60)),
    phva_cycle      text NOT NULL CHECK (phva_cycle IN ('PLANEAR','HACER','VERIFICAR','ACTUAR')),
    item_code       text NOT NULL,
    description     text NOT NULL,
    weight_pct      numeric(5,2) NOT NULL CHECK (weight_pct > 0),
    status          text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('cumple','no_cumple','no_aplica','pendiente')),
    evidence_id     uuid REFERENCES public.evidence_submissions(id) ON DELETE SET NULL,
    updated_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (regime, item_code)
);

-- Encuestas de percepción (banco saneado de 148 preguntas Likert Acuerdo 01/2025)
CREATE TABLE public.survey_questions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    stakeholder     text NOT NULL CHECK (stakeholder IN ('estudiantes','docentes','egresados','administrativos','empleadores')),
    factor_number   smallint NOT NULL CHECK (factor_number BETWEEN 1 AND 12),
    characteristic  text,
    question_code   text NOT NULL UNIQUE,
    question_text   text NOT NULL,
    is_active       boolean NOT NULL DEFAULT true
);

CREATE TABLE public.survey_responses (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id     uuid NOT NULL REFERENCES public.survey_questions(id) ON DELETE RESTRICT,
    program_id      uuid REFERENCES public.programs(id) ON DELETE SET NULL,
    period_id       uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    score_likert    smallint NOT NULL CHECK (score_likert BETWEEN 1 AND 5),
    respondent_hash text NOT NULL, -- Anonimización/seudonimización Ley 1581
    consent_id      uuid REFERENCES public.consent_records(id) ON DELETE SET NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_survey_responses_program_period ON public.survey_responses(program_id, period_id);

-- -----------------------------------------------------------------------------
-- 5. INVESTIGACIÓN, EXTENSIÓN Y BIENESTAR (AGREGADOS SAT-V SIN PII)
-- -----------------------------------------------------------------------------

CREATE TABLE public.research_groups (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name                text NOT NULL UNIQUE, -- Ej: COLLEGIUM
    minciencias_status  text NOT NULL DEFAULT 'en_consolidacion',
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.research_seedbeds (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id        uuid NOT NULL REFERENCES public.research_groups(id) ON DELETE RESTRICT,
    name            text NOT NULL UNIQUE, -- IDEPI, SAIF, GESTONOVA
    active_students integer NOT NULL DEFAULT 0 CHECK (active_students >= 0),
    active_teachers integer NOT NULL DEFAULT 0 CHECK (active_teachers >= 0),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.research_products (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id        uuid NOT NULL REFERENCES public.research_groups(id) ON DELETE RESTRICT,
    program_id      uuid REFERENCES public.programs(id) ON DELETE SET NULL,
    product_type    text NOT NULL CHECK (product_type IN ('articulo','ponencia','dti','asc_experiencia','capitulo_libro','trabajo_grado')),
    title           text NOT NULL,
    year            integer NOT NULL,
    evidence_id     uuid REFERENCES public.evidence_submissions(id) ON DELETE SET NULL,
    recorded_by     uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.external_agreements (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_name     text NOT NULL,
    program_id      uuid REFERENCES public.programs(id) ON DELETE SET NULL,
    agreement_type  text NOT NULL,
    status          text NOT NULL CHECK (status IN ('propuesto','en_tramite','vigente','vencido')),
    beneficiaries   integer NOT NULL DEFAULT 0 CHECK (beneficiaries >= 0),
    valid_until     date,
    evidence_id     uuid REFERENCES public.evidence_submissions(id) ON DELETE SET NULL,
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Solo agregados SAT-V (sin datos personales sensibles de estudiantes)
CREATE TABLE public.satv_alert_aggregates (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id      uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    period_id       uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    green_count     integer NOT NULL DEFAULT 0 CHECK (green_count >= 0),
    yellow_count    integer NOT NULL DEFAULT 0 CHECK (yellow_count >= 0),
    red_count       integer NOT NULL DEFAULT 0 CHECK (red_count >= 0),
    updated_by      uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    updated_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (program_id, period_id)
);

-- -----------------------------------------------------------------------------
-- 6. REALTIME (KPI_SNAPSHOTS) Y AUDIT TRAIL INMUTABLE (HASH ENCADENADO SHA-256)
-- -----------------------------------------------------------------------------

CREATE TABLE public.kpi_snapshots (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kpi_id              uuid NOT NULL REFERENCES public.kpi_definitions(id) ON DELETE CASCADE,
    program_id          uuid REFERENCES public.programs(id) ON DELETE CASCADE,
    scope_key           text NOT NULL, -- 'INST' o program_id::text para clave única estable
    period_id           uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE CASCADE,
    process_code        text NOT NULL,
    current_value       numeric(14,4),
    target_value        numeric(14,4),
    progress_pct        numeric(6,2) CHECK (progress_pct IS NULL OR progress_pct >= 0),
    semaphore           text NOT NULL DEFAULT 'sin_dato' CHECK (semaphore IN ('verde','amarillo','rojo','sin_dato')),
    evidences_count     integer NOT NULL DEFAULT 0,
    last_measurement_at timestamptz,
    updated_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (kpi_id, scope_key, period_id)
);

CREATE INDEX idx_kpi_snapshots_process_period ON public.kpi_snapshots(process_code, period_id);
CREATE INDEX idx_kpi_snapshots_program ON public.kpi_snapshots(program_id);
CREATE INDEX idx_kpi_snapshots_semaphore ON public.kpi_snapshots(semaphore);

CREATE TABLE public.audit_logs (
    id              bigserial PRIMARY KEY,
    actor_user_id   uuid REFERENCES public.users(id) ON DELETE SET NULL,
    actor_role      text,
    action          text NOT NULL,
    entity_table    text NOT NULL,
    entity_id       text,
    payload_sha256  text NOT NULL,
    prev_hash       text NOT NULL,
    entry_hash      text NOT NULL UNIQUE,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_table, entity_id);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- -----------------------------------------------------------------------------
-- 7. FUNCIONES HELPER DE SESIÓN RLS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_setting text;
BEGIN
    v_setting := NULLIF(current_setting('app.current_user_id', true), '');
    IF v_setting IS NOT NULL THEN
        RETURN v_setting::uuid;
    END IF;
    -- Fallback compatible con Supabase Auth si existe
    BEGIN
        RETURN auth.uid();
    EXCEPTION WHEN OTHERS THEN
        RETURN NULL;
    END;
END;
$$;

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT u.role_code
    FROM public.users u
    WHERE u.id = public.current_app_user_id()
      AND u.is_active = true
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.user_has_program_scope(p_program_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_program_scopes ups
        WHERE ups.user_id = public.current_app_user_id()
          AND ups.program_id = p_program_id
    );
$$;

-- -----------------------------------------------------------------------------
-- 8. TRIGGERS: INMUTABILIDAD Y CADENA SHA-256 EN AUDIT_LOGS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.fn_audit_logs_immutable()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs es inmutable: no se permiten operaciones %', TG_OP;
END;
$$;

CREATE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON public.audit_logs
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_logs_immutable();

CREATE OR REPLACE FUNCTION public.fn_audit_logs_hash_chain()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_prev text;
BEGIN
    SELECT al.entry_hash INTO v_prev
    FROM public.audit_logs al
    ORDER BY al.id DESC
    LIMIT 1;

    IF v_prev IS NULL THEN
        v_prev := repeat('0', 64);
    END IF;

    NEW.prev_hash := v_prev;
    NEW.entry_hash := encode(
        digest(
            v_prev || '|' ||
            COALESCE(NEW.actor_user_id::text, 'system') || '|' ||
            NEW.action || '|' ||
            NEW.entity_table || '|' ||
            COALESCE(NEW.entity_id, '') || '|' ||
            NEW.payload_sha256 || '|' ||
            NEW.created_at::text,
            'sha256'
        ),
        'hex'
    );
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_logs_hash_chain
BEFORE INSERT ON public.audit_logs
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_logs_hash_chain();

-- -----------------------------------------------------------------------------
-- 9. TRIGGER PL/pgSQL: RECÁLCULO INSTANTÁNEO DE KPI_SNAPSHOTS -> REALTIME
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.fn_recalculate_kpi_snapshot(
    p_kpi_id uuid,
    p_program_id uuid,
    p_period_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_scope_key     text := COALESCE(p_program_id::text, 'INST');
    v_def           RECORD;
    v_target        numeric(14,4);
    v_latest_val    numeric(14,4);
    v_latest_at     timestamptz;
    v_ev_count      integer;
    v_progress      numeric(6,2);
    v_semaphore     text := 'sin_dato';
BEGIN
    SELECT id, process_code, direction, target_value
      INTO v_def
      FROM public.kpi_definitions
     WHERE id = p_kpi_id;

    IF NOT FOUND THEN
        RETURN;
    END IF;

    -- Meta específica del programa/periodo o meta global de la definición
    SELECT kt.target_numeric INTO v_target
      FROM public.kpi_targets kt
     WHERE kt.kpi_id = p_kpi_id
       AND kt.period_id = p_period_id
       AND kt.program_id IS NOT DISTINCT FROM p_program_id
     LIMIT 1;

    IF v_target IS NULL THEN
        v_target := v_def.target_value;
    END IF;

    SELECT mm.measured_value, mm.recorded_at
      INTO v_latest_val, v_latest_at
      FROM public.metric_measurements mm
     WHERE mm.kpi_id = p_kpi_id
       AND mm.period_id = p_period_id
       AND mm.program_id IS NOT DISTINCT FROM p_program_id
     ORDER BY mm.recorded_at DESC
     LIMIT 1;

    SELECT COUNT(*)::integer INTO v_ev_count
      FROM public.evidence_submissions es
     WHERE es.kpi_id = p_kpi_id
       AND es.period_id = p_period_id
       AND es.program_id IS NOT DISTINCT FROM p_program_id
       AND es.status IN ('enviado','en_revision','aprobado');

    IF v_latest_val IS NOT NULL AND v_target IS NOT NULL AND v_target <> 0 THEN
        IF v_def.direction = 'lte' THEN
            IF v_latest_val <= v_target THEN
                v_progress := 100.00;
                v_semaphore := 'verde';
            ELSIF v_latest_val <= v_target * 1.20 THEN
                v_progress := ROUND((v_target / v_latest_val) * 100.0, 2);
                v_semaphore := 'amarillo';
            ELSE
                v_progress := ROUND(GREATEST(0, (v_target / v_latest_val) * 100.0), 2);
                v_semaphore := 'rojo';
            END IF;
        ELSE
            v_progress := ROUND(GREATEST(0, (v_latest_val / v_target) * 100.0), 2);
            IF v_progress >= 90 THEN
                v_semaphore := 'verde';
            ELSIF v_progress >= 70 THEN
                v_semaphore := 'amarillo';
            ELSE
                v_semaphore := 'rojo';
            END IF;
        END IF;
    ELSIF v_latest_val IS NOT NULL THEN
        v_progress := NULL;
        v_semaphore := 'amarillo';
    END IF;

    INSERT INTO public.kpi_snapshots (
        kpi_id, program_id, scope_key, period_id, process_code,
        current_value, target_value, progress_pct, semaphore,
        evidences_count, last_measurement_at, updated_at
    ) VALUES (
        p_kpi_id, p_program_id, v_scope_key, p_period_id, v_def.process_code,
        v_latest_val, v_target, v_progress, v_semaphore,
        v_ev_count, v_latest_at, now()
    )
    ON CONFLICT (kpi_id, scope_key, period_id) DO UPDATE SET
        current_value       = EXCLUDED.current_value,
        target_value        = EXCLUDED.target_value,
        progress_pct        = EXCLUDED.progress_pct,
        semaphore           = EXCLUDED.semaphore,
        evidences_count     = EXCLUDED.evidences_count,
        last_measurement_at = EXCLUDED.last_measurement_at,
        updated_at          = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_sync_kpi_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.fn_recalculate_kpi_snapshot(NEW.kpi_id, NEW.program_id, NEW.period_id);
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_measurements_sync_snapshot
AFTER INSERT OR UPDATE ON public.metric_measurements
FOR EACH ROW EXECUTE FUNCTION public.trg_fn_sync_kpi_snapshot();

CREATE TRIGGER trg_evidences_sync_snapshot
AFTER INSERT OR UPDATE ON public.evidence_submissions
FOR EACH ROW EXECUTE FUNCTION public.trg_fn_sync_kpi_snapshot();

-- -----------------------------------------------------------------------------
-- 10. PUBLICACIÓN SEGURA EN SUPABASE REALTIME (SOLO KPI_SNAPSHOTS SIN PII)
-- -----------------------------------------------------------------------------

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'kpi_snapshots'
        ) THEN
            EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.kpi_snapshots';
        END IF;
    END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 11. ROW-LEVEL SECURITY (RLS FORZADO EN TODAS LAS TABLAS OPERATIVAS)
-- -----------------------------------------------------------------------------

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_program_scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_program_scopes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.refresh_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refresh_sessions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.arco_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arco_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_files FORCE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_submissions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.metric_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_measurements FORCE ROW LEVEL SECURITY;
ALTER TABLE public.improvement_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.improvement_plans FORCE ROW LEVEL SECURITY;
ALTER TABLE public.sgi_risks_iperc ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sgi_risks_iperc FORCE ROW LEVEL SECURITY;
ALTER TABLE public.sgi_sst_standards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sgi_sst_standards FORCE ROW LEVEL SECURITY;
ALTER TABLE public.research_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_products FORCE ROW LEVEL SECURITY;
ALTER TABLE public.external_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_agreements FORCE ROW LEVEL SECURITY;
ALTER TABLE public.satv_alert_aggregates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.satv_alert_aggregates FORCE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_snapshots FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_runs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_assignments FORCE ROW LEVEL SECURITY;

-- Políticas users: propio perfil o admin
CREATE POLICY p_users_select ON public.users FOR SELECT
    USING (id = public.current_app_user_id() OR public.current_app_role() IN ('admin','rectoria'));
CREATE POLICY p_users_admin_write ON public.users FOR ALL
    USING (public.current_app_role() = 'admin')
    WITH CHECK (public.current_app_role() = 'admin');

CREATE POLICY p_scopes_select ON public.user_program_scopes FOR SELECT
    USING (user_id = public.current_app_user_id() OR public.current_app_role() IN ('admin','vicerrectoria_academica','calidad_siac_sgi'));
CREATE POLICY p_scopes_admin_write ON public.user_program_scopes FOR ALL
    USING (public.current_app_role() = 'admin')
    WITH CHECK (public.current_app_role() = 'admin');

CREATE POLICY p_refresh_own ON public.refresh_sessions FOR ALL
    USING (user_id = public.current_app_user_id() OR public.current_app_role() = 'admin')
    WITH CHECK (user_id = public.current_app_user_id() OR public.current_app_role() = 'admin');

CREATE POLICY p_programs_read_all ON public.programs FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_programs_write_admin ON public.programs FOR ALL
    USING (public.current_app_role() IN ('admin','vicerrectoria_academica'))
    WITH CHECK (public.current_app_role() IN ('admin','vicerrectoria_academica'));

-- KPI Snapshots: lectura total para usuarios autenticados (sin PII, impulsa el Dashboard)
CREATE POLICY p_snapshots_read_all ON public.kpi_snapshots FOR SELECT
    USING (public.current_app_role() IS NOT NULL);

-- Evidencias: lectura para roles directivos/calidad o dueño/scope de programa
CREATE POLICY p_evidences_select ON public.evidence_submissions FOR SELECT
    USING (
        public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi')
        OR submitted_by = public.current_app_user_id()
        OR (program_id IS NOT NULL AND public.user_has_program_scope(program_id))
    );

CREATE POLICY p_evidences_insert ON public.evidence_submissions FOR INSERT
    WITH CHECK (
        submitted_by = public.current_app_user_id()
        AND (
            public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi','investigacion','extension_proyeccion','bienestar')
            OR (public.current_app_role() = 'coordinacion_programa' AND program_id IS NOT NULL AND public.user_has_program_scope(program_id))
        )
    );

CREATE POLICY p_evidences_update ON public.evidence_submissions FOR UPDATE
    USING (
        public.current_app_role() IN ('admin','calidad_siac_sgi','vicerrectoria_academica')
        OR (submitted_by = public.current_app_user_id() AND status IN ('borrador','devuelto'))
    )
    WITH CHECK (
        public.current_app_role() IN ('admin','calidad_siac_sgi','vicerrectoria_academica')
        OR (submitted_by = public.current_app_user_id() AND status IN ('borrador','enviado'))
    );

CREATE POLICY p_evidence_files_select ON public.evidence_files FOR SELECT
    USING (
        uploaded_by = public.current_app_user_id()
        OR public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi')
    );

CREATE POLICY p_evidence_files_insert ON public.evidence_files FOR INSERT
    WITH CHECK (uploaded_by = public.current_app_user_id() AND public.current_app_role() IS NOT NULL);

-- Mediciones cuantitativas
CREATE POLICY p_measurements_select ON public.metric_measurements FOR SELECT
    USING (
        public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi')
        OR recorded_by = public.current_app_user_id()
        OR (program_id IS NOT NULL AND public.user_has_program_scope(program_id))
    );

CREATE POLICY p_measurements_insert ON public.metric_measurements FOR INSERT
    WITH CHECK (
        recorded_by = public.current_app_user_id()
        AND (
            public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi','investigacion','extension_proyeccion','bienestar')
            OR (public.current_app_role() = 'coordinacion_programa' AND program_id IS NOT NULL AND public.user_has_program_scope(program_id))
        )
    );

-- Planes de mejoramiento (F-SIAC-03)
CREATE POLICY p_improvement_select ON public.improvement_plans FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_improvement_write ON public.improvement_plans FOR ALL
    USING (
        public.current_app_role() IN ('admin','calidad_siac_sgi','planeacion_pdi','rectoria')
        OR (public.current_app_role() = 'coordinacion_programa' AND program_id IS NOT NULL AND public.user_has_program_scope(program_id))
    )
    WITH CHECK (
        public.current_app_role() IN ('admin','calidad_siac_sgi','planeacion_pdi','rectoria')
        OR (public.current_app_role() = 'coordinacion_programa' AND program_id IS NOT NULL AND public.user_has_program_scope(program_id))
    );

-- Riesgos IPERC y Estándares SST (Res. 0312)
CREATE POLICY p_sgi_risks_select ON public.sgi_risks_iperc FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_sgi_risks_write ON public.sgi_risks_iperc FOR ALL
    USING (public.current_app_role() IN ('admin','calidad_siac_sgi'))
    WITH CHECK (public.current_app_role() IN ('admin','calidad_siac_sgi'));

CREATE POLICY p_sgi_sst_select ON public.sgi_sst_standards FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_sgi_sst_write ON public.sgi_sst_standards FOR ALL
    USING (public.current_app_role() IN ('admin','calidad_siac_sgi'))
    WITH CHECK (public.current_app_role() IN ('admin','calidad_siac_sgi'));

-- Investigación, Extensión, Bienestar (agregados)
CREATE POLICY p_research_select ON public.research_products FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_research_write ON public.research_products FOR ALL
    USING (public.current_app_role() IN ('admin','investigacion'))
    WITH CHECK (public.current_app_role() IN ('admin','investigacion'));

CREATE POLICY p_agreements_select ON public.external_agreements FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_agreements_write ON public.external_agreements FOR ALL
    USING (public.current_app_role() IN ('admin','extension_proyeccion','rectoria'))
    WITH CHECK (public.current_app_role() IN ('admin','extension_proyeccion','rectoria'));

CREATE POLICY p_satv_select ON public.satv_alert_aggregates FOR SELECT
    USING (
        public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','calidad_siac_sgi','bienestar')
        OR public.user_has_program_scope(program_id)
    );
CREATE POLICY p_satv_write ON public.satv_alert_aggregates FOR ALL
    USING (public.current_app_role() IN ('admin','bienestar'))
    WITH CHECK (public.current_app_role() IN ('admin','bienestar'));

-- Motor OR-Tools
CREATE POLICY p_timetable_runs_select ON public.timetable_runs FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_timetable_runs_write ON public.timetable_runs FOR ALL
    USING (public.current_app_role() IN ('admin','vicerrectoria_academica'))
    WITH CHECK (public.current_app_role() IN ('admin','vicerrectoria_academica'));

CREATE POLICY p_timetable_assign_select ON public.timetable_assignments FOR SELECT
    USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_timetable_assign_write ON public.timetable_assignments FOR ALL
    USING (public.current_app_role() IN ('admin','vicerrectoria_academica'))
    WITH CHECK (public.current_app_role() IN ('admin','vicerrectoria_academica'));

-- Habeas Data Ley 1581
CREATE POLICY p_consent_select ON public.consent_records FOR SELECT
    USING (user_id = public.current_app_user_id() OR public.current_app_role() IN ('admin','calidad_siac_sgi'));
CREATE POLICY p_consent_insert ON public.consent_records FOR INSERT
    WITH CHECK (public.current_app_role() IS NOT NULL OR user_id IS NULL);

CREATE POLICY p_arco_select ON public.arco_requests FOR SELECT
    USING (user_id = public.current_app_user_id() OR public.current_app_role() IN ('admin','calidad_siac_sgi','rectoria'));
CREATE POLICY p_arco_insert ON public.arco_requests FOR INSERT
    WITH CHECK (public.current_app_role() IS NOT NULL);
CREATE POLICY p_arco_update ON public.arco_requests FOR UPDATE
    USING (public.current_app_role() IN ('admin','calidad_siac_sgi'))
    WITH CHECK (public.current_app_role() IN ('admin','calidad_siac_sgi'));

-- Audit logs: solo lectura para roles autorizados; solo INSERT permitido (sin UPDATE/DELETE)
CREATE POLICY p_audit_select ON public.audit_logs FOR SELECT
    USING (public.current_app_role() IN ('admin','rectoria','calidad_siac_sgi'));
CREATE POLICY p_audit_insert ON public.audit_logs FOR INSERT
    WITH CHECK (public.current_app_role() IS NOT NULL);

-- -----------------------------------------------------------------------------
-- 12. EXTENSIÓN v1.1.0: MATRÍCULAS MASIVAS, CASCADA PDI 2025-2030 Y PGVECTOR
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.student_enrollment_batches (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id      uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    period_id       uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    modality        text NOT NULL CHECK (modality IN ('presencial','virtual')),
    file_name       text NOT NULL,
    sha256_hex      text NOT NULL CHECK (length(sha256_hex) = 64),
    rows_total      integer NOT NULL DEFAULT 0 CHECK (rows_total >= 0),
    rows_loaded     integer NOT NULL DEFAULT 0 CHECK (rows_loaded >= 0),
    rows_rejected   integer NOT NULL DEFAULT 0 CHECK (rows_rejected >= 0),
    uploaded_by     uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_enrollments (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id            uuid REFERENCES public.student_enrollment_batches(id) ON DELETE SET NULL,
    student_code        text NOT NULL,
    student_ref_hash    text NOT NULL,
    program_id          uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    period_id           uuid NOT NULL REFERENCES public.academic_periods(id) ON DELETE RESTRICT,
    modality            text NOT NULL CHECK (modality IN ('presencial','virtual')),
    semester_level      smallint CHECK (semester_level BETWEEN 1 AND 12),
    enrollment_status   text NOT NULL DEFAULT 'rematriculado' CHECK (enrollment_status IN ('nuevo','antiguo','rematriculado','egresado','desertor')),
    created_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_ref_hash, program_id, period_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollment_batches_prog_period ON public.student_enrollment_batches(program_id, period_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_prog_period_mod ON public.student_enrollments(program_id, period_id, modality);
CREATE INDEX IF NOT EXISTS idx_enrollments_batch ON public.student_enrollments(batch_id);

CREATE TABLE IF NOT EXISTS public.pdi_pillars (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        text NOT NULL UNIQUE,
    name        text NOT NULL,
    horizon     text NOT NULL DEFAULT '2025-2030',
    description text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pdi_objectives (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pillar_id               uuid NOT NULL REFERENCES public.pdi_pillars(id) ON DELETE CASCADE,
    code                    text NOT NULL UNIQUE,
    name                    text NOT NULL,
    substantive_function    text NOT NULL CHECK (substantive_function IN ('docencia','investigacion','extension','bienestar','gestion_calidad')),
    created_at              timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pdi_cascade_goals (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    objective_id        uuid NOT NULL REFERENCES public.pdi_objectives(id) ON DELETE CASCADE,
    school_id           uuid REFERENCES public.schools(id) ON DELETE RESTRICT,
    program_id          uuid REFERENCES public.programs(id) ON DELETE RESTRICT,
    kpi_id              uuid REFERENCES public.kpi_definitions(id) ON DELETE SET NULL,
    code                text NOT NULL UNIQUE,
    goal_description    text NOT NULL,
    target_numeric      numeric(14,4),
    unit                text,
    target_year         smallint NOT NULL CHECK (target_year BETWEEN 2025 AND 2030),
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pdi_activities (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id                 uuid NOT NULL REFERENCES public.pdi_cascade_goals(id) ON DELETE CASCADE,
    code                    text NOT NULL UNIQUE,
    title                   text NOT NULL,
    responsible_user_id     uuid REFERENCES public.users(id) ON DELETE SET NULL,
    start_date              date,
    due_date                date,
    progress_pct            numeric(5,2) NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    status                  text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','en_curso','completada','retrasada')),
    evidence_submission_id  uuid REFERENCES public.evidence_submissions(id) ON DELETE SET NULL,
    updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pdi_objectives_pillar ON public.pdi_objectives(pillar_id);
CREATE INDEX IF NOT EXISTS idx_pdi_goals_objective ON public.pdi_cascade_goals(objective_id);
CREATE INDEX IF NOT EXISTS idx_pdi_goals_school_prog ON public.pdi_cascade_goals(school_id, program_id);
CREATE INDEX IF NOT EXISTS idx_pdi_activities_goal ON public.pdi_activities(goal_id);
CREATE INDEX IF NOT EXISTS idx_pdi_activities_resp ON public.pdi_activities(responsible_user_id);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
        CREATE EXTENSION IF NOT EXISTS vector;
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'normative_embeddings') THEN
            EXECUTE 'CREATE TABLE public.normative_embeddings (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_doc text NOT NULL, chunk_index integer NOT NULL CHECK (chunk_index >= 0), content_excerpt text NOT NULL, embedding vector(768), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (source_doc, chunk_index))';
        END IF;
    ELSE
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'normative_embeddings') THEN
            EXECUTE 'CREATE TABLE public.normative_embeddings (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_doc text NOT NULL, chunk_index integer NOT NULL CHECK (chunk_index >= 0), content_excerpt text NOT NULL, embedding_json jsonb, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (source_doc, chunk_index))';
        END IF;
    END IF;
END;
$$;

ALTER TABLE public.student_enrollment_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollment_batches FORCE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_pillars FORCE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_objectives FORCE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_cascade_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_cascade_goals FORCE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_activities FORCE ROW LEVEL SECURITY;

CREATE POLICY p_enr_batches_select ON public.student_enrollment_batches FOR SELECT
    USING (public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi') OR public.user_has_program_scope(program_id));
CREATE POLICY p_enr_batches_write ON public.student_enrollment_batches FOR INSERT
    WITH CHECK (uploaded_by = public.current_app_user_id() AND (public.current_app_role() IN ('admin','vicerrectoria_academica','planeacion_pdi') OR (public.current_app_role() = 'coordinacion_programa' AND public.user_has_program_scope(program_id))));
CREATE POLICY p_enrollments_select ON public.student_enrollments FOR SELECT
    USING (public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi','bienestar') OR public.user_has_program_scope(program_id));
CREATE POLICY p_enrollments_write ON public.student_enrollments FOR ALL
    USING (public.current_app_role() IN ('admin','vicerrectoria_academica') OR (public.current_app_role() = 'coordinacion_programa' AND public.user_has_program_scope(program_id)))
    WITH CHECK (public.current_app_role() IN ('admin','vicerrectoria_academica') OR (public.current_app_role() = 'coordinacion_programa' AND public.user_has_program_scope(program_id)));

CREATE POLICY p_pdi_pillars_read ON public.pdi_pillars FOR SELECT USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_pdi_pillars_write ON public.pdi_pillars FOR ALL
    USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi'))
    WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi'));
CREATE POLICY p_pdi_objectives_read ON public.pdi_objectives FOR SELECT USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_pdi_objectives_write ON public.pdi_objectives FOR ALL
    USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'))
    WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'));
CREATE POLICY p_pdi_goals_read ON public.pdi_cascade_goals FOR SELECT USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_pdi_goals_write ON public.pdi_cascade_goals FOR ALL
    USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'))
    WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'));
CREATE POLICY p_pdi_activities_read ON public.pdi_activities FOR SELECT USING (public.current_app_role() IS NOT NULL);
CREATE POLICY p_pdi_activities_write ON public.pdi_activities FOR ALL
    USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica','calidad_siac_sgi') OR responsible_user_id = public.current_app_user_id())
    WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica','calidad_siac_sgi') OR responsible_user_id = public.current_app_user_id());
