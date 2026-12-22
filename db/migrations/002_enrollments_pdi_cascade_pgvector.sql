-- =============================================================================
-- Migración 002 (v1.1.0): Matrículas masivas (Presencial/Virtual),
-- despliegue en cascada PDI 2025-2030 (Pilares -> Objetivos -> Metas -> Actividades)
-- y soporte vectorial condicional (pgvector en Supabase Free / fallback jsonb).
-- Idempotente y segura sobre base existente.
-- =============================================================================

-- 1. Matrículas masivas por programa y modalidad (Ley 1581: sin PII cruda)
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
    student_ref_hash    text NOT NULL, -- Hash SHA-256 seudónimo (no almacenar cédula cruda)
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

-- 2. Despliegue en cascada del Plan de Desarrollo Institucional (PDI 2025-2030)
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

-- 3. Base vectorial condicional (pgvector en Supabase Free; fallback jsonb en Docker alpine)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
        CREATE EXTENSION IF NOT EXISTS vector;
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name = 'normative_embeddings'
        ) THEN
            EXECUTE '
                CREATE TABLE public.normative_embeddings (
                    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                    source_doc      text NOT NULL,
                    chunk_index     integer NOT NULL CHECK (chunk_index >= 0),
                    content_excerpt text NOT NULL,
                    embedding       vector(768),
                    created_at      timestamptz NOT NULL DEFAULT now(),
                    UNIQUE (source_doc, chunk_index)
                )
            ';
        END IF;
    ELSE
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name = 'normative_embeddings'
        ) THEN
            EXECUTE '
                CREATE TABLE public.normative_embeddings (
                    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                    source_doc      text NOT NULL,
                    chunk_index     integer NOT NULL CHECK (chunk_index >= 0),
                    content_excerpt text NOT NULL,
                    embedding_json  jsonb,
                    created_at      timestamptz NOT NULL DEFAULT now(),
                    UNIQUE (source_doc, chunk_index)
                )
            ';
        END IF;
    END IF;
END;
$$;

-- 4. RLS forzado y políticas de acceso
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

DO $$
BEGIN
    -- Matrículas: coordinadores solo acceden/cargan su(s) program_id
    DROP POLICY IF EXISTS p_enr_batches_select ON public.student_enrollment_batches;
    CREATE POLICY p_enr_batches_select ON public.student_enrollment_batches FOR SELECT
        USING (
            public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi')
            OR public.user_has_program_scope(program_id)
        );
    DROP POLICY IF EXISTS p_enr_batches_write ON public.student_enrollment_batches;
    CREATE POLICY p_enr_batches_write ON public.student_enrollment_batches FOR INSERT
        WITH CHECK (
            uploaded_by = public.current_app_user_id()
            AND (
                public.current_app_role() IN ('admin','vicerrectoria_academica','planeacion_pdi')
                OR (public.current_app_role() = 'coordinacion_programa' AND public.user_has_program_scope(program_id))
            )
        );

    DROP POLICY IF EXISTS p_enrollments_select ON public.student_enrollments;
    CREATE POLICY p_enrollments_select ON public.student_enrollments FOR SELECT
        USING (
            public.current_app_role() IN ('admin','rectoria','vicerrectoria_academica','planeacion_pdi','calidad_siac_sgi','bienestar')
            OR public.user_has_program_scope(program_id)
        );
    DROP POLICY IF EXISTS p_enrollments_write ON public.student_enrollments;
    CREATE POLICY p_enrollments_write ON public.student_enrollments FOR ALL
        USING (
            public.current_app_role() IN ('admin','vicerrectoria_academica')
            OR (public.current_app_role() = 'coordinacion_programa' AND public.user_has_program_scope(program_id))
        )
        WITH CHECK (
            public.current_app_role() IN ('admin','vicerrectoria_academica')
            OR (public.current_app_role() = 'coordinacion_programa' AND public.user_has_program_scope(program_id))
        );

    -- PDI en cascada: lectura global para autenticados; escritura según rol
    DROP POLICY IF EXISTS p_pdi_pillars_read ON public.pdi_pillars;
    CREATE POLICY p_pdi_pillars_read ON public.pdi_pillars FOR SELECT USING (public.current_app_role() IS NOT NULL);
    DROP POLICY IF EXISTS p_pdi_pillars_write ON public.pdi_pillars;
    CREATE POLICY p_pdi_pillars_write ON public.pdi_pillars FOR ALL
        USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi'))
        WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi'));

    DROP POLICY IF EXISTS p_pdi_objectives_read ON public.pdi_objectives;
    CREATE POLICY p_pdi_objectives_read ON public.pdi_objectives FOR SELECT USING (public.current_app_role() IS NOT NULL);
    DROP POLICY IF EXISTS p_pdi_objectives_write ON public.pdi_objectives;
    CREATE POLICY p_pdi_objectives_write ON public.pdi_objectives FOR ALL
        USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'))
        WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'));

    DROP POLICY IF EXISTS p_pdi_goals_read ON public.pdi_cascade_goals;
    CREATE POLICY p_pdi_goals_read ON public.pdi_cascade_goals FOR SELECT USING (public.current_app_role() IS NOT NULL);
    DROP POLICY IF EXISTS p_pdi_goals_write ON public.pdi_cascade_goals;
    CREATE POLICY p_pdi_goals_write ON public.pdi_cascade_goals FOR ALL
        USING (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'))
        WITH CHECK (public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica'));

    DROP POLICY IF EXISTS p_pdi_activities_read ON public.pdi_activities;
    CREATE POLICY p_pdi_activities_read ON public.pdi_activities FOR SELECT USING (public.current_app_role() IS NOT NULL);
    DROP POLICY IF EXISTS p_pdi_activities_write ON public.pdi_activities;
    CREATE POLICY p_pdi_activities_write ON public.pdi_activities FOR ALL
        USING (
            public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica','calidad_siac_sgi')
            OR responsible_user_id = public.current_app_user_id()
        )
        WITH CHECK (
            public.current_app_role() IN ('admin','rectoria','planeacion_pdi','vicerrectoria_academica','calidad_siac_sgi')
            OR responsible_user_id = public.current_app_user_id()
        );
END;
$$;

-- Permisos al rol no-superusuario erp_app_user si existe
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app_user') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON
            public.student_enrollment_batches,
            public.student_enrollments,
            public.pdi_pillars,
            public.pdi_objectives,
            public.pdi_cascade_goals,
            public.pdi_activities,
            public.normative_embeddings
        TO erp_app_user;
    END IF;
END;
$$;
