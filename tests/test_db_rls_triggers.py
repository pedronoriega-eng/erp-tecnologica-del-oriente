"""Pruebas reales contra PostgreSQL (RLS no-superuser, triggers KPI y audit trail SHA-256)."""

import hashlib
import os

import psycopg
import pytest

ADMIN_DB_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://postgres:erp_to_local_dev@localhost:54322/erp_to",
)
APP_DB_URL = os.environ.get(
    "DATABASE_APP_URL",
    "postgresql://erp_app_user:erp_app_local_dev@localhost:54322/erp_to",
)


def _get_ids(cur):
    cur.execute("SELECT id FROM public.users WHERE email = 'coord.ing-software-virt@erp.tecnologicadeloriente.edu.co'")
    ing_user = cur.fetchone()[0]
    cur.execute("SELECT id FROM public.programs WHERE code = 'ING-SOFT-VIRT'")
    ing_prog = cur.fetchone()[0]
    cur.execute("SELECT id FROM public.programs WHERE code = 'DERECHO-VIRT'")
    der_prog = cur.fetchone()[0]
    cur.execute("SELECT id FROM public.academic_periods WHERE is_active = true LIMIT 1")
    period_id = cur.fetchone()[0]
    cur.execute("SELECT id FROM public.kpi_definitions WHERE code = 'SGI-CUR-01'")
    kpi_id = cur.fetchone()[0]
    return ing_user, ing_prog, der_prog, period_id, kpi_id


def test_seed_counts_and_sanitization():
    with psycopg.connect(ADMIN_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM public.roles")
            assert cur.fetchone()[0] == 9

            cur.execute("SELECT COUNT(*) FROM public.programs")
            assert cur.fetchone()[0] == 20

            cur.execute("SELECT COUNT(*) FROM public.programs WHERE status = 'vigente'")
            assert cur.fetchone()[0] == 16

            cur.execute("SELECT COUNT(*) FROM public.cost_centers")
            assert cur.fetchone()[0] == 14

            cur.execute("SELECT COUNT(*) FROM public.kpi_definitions")
            assert cur.fetchone()[0] == 48

            cur.execute(
                """
                SELECT COUNT(*),
                       COUNT(*) FILTER (WHERE password_hash LIKE '$argon2id$%'),
                       COUNT(*) FILTER (WHERE must_change_password)
                  FROM public.users
                 WHERE email NOT LIKE 'tmp.%%' AND email NOT LIKE 'test.e2e.%%'
                """
            )
            total, argon_ok, must_chg = cur.fetchone()
            assert total >= 25
            assert argon_ok == total
            assert must_chg >= 25

            cur.execute("SELECT COUNT(*) FROM public.survey_questions")
            assert cur.fetchone()[0] == 148

            cur.execute("SELECT COUNT(*) FROM public.survey_questions WHERE question_text ~* 'qu[ií]mic' OR characteristic ~* 'qu[ií]mic'")
            assert cur.fetchone()[0] == 0


def test_kpi_snapshot_realtime_trigger():
    with psycopg.connect(ADMIN_DB_URL) as admin_conn:
        with admin_conn.cursor() as cur:
            ing_user, ing_prog, _, period_id, kpi_id = _get_ids(cur)

    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
            cur.execute(
                """
                INSERT INTO public.metric_measurements
                    (kpi_id, program_id, period_id, process_code, numerator, denominator, measured_value, recorded_by)
                VALUES (%s, %s, %s, 'PM01', 45, 48, 93.75, %s)
                """,
                (kpi_id, ing_prog, period_id, ing_user),
            )
            cur.execute(
                """
                SELECT current_value, progress_pct, semaphore
                  FROM public.kpi_snapshots
                 WHERE kpi_id = %s AND scope_key = %s AND period_id = %s
                """,
                (kpi_id, str(ing_prog), period_id),
            )
            row = cur.fetchone()
            assert row is not None
            assert float(row[0]) == pytest.approx(93.75, rel=1e-2)
            assert float(row[1]) == pytest.approx(93.75, rel=1e-2)
            assert row[2] == "verde"
        conn.rollback()


def test_rls_cross_program_isolation_negative():
    with psycopg.connect(ADMIN_DB_URL) as admin_conn:
        with admin_conn.cursor() as cur:
            ing_user, _, der_prog, period_id, kpi_id = _get_ids(cur)
            # Sembrar evidencia privada en Derecho Virtual usando admin
            cur.execute("SELECT id FROM public.users WHERE email = 'coord.derecho-virt@erp.tecnologicadeloriente.edu.co'")
            der_user = cur.fetchone()[0]
            cur.execute(
                """
                INSERT INTO public.evidence_submissions
                    (kpi_id, program_id, period_id, process_code, title, normative_ref, submitted_by)
                VALUES (%s, %s, %s, 'PM01', 'Evidencia privada Derecho TEST', 'Decreto 1330', %s)
                RETURNING id
                """,
                (kpi_id, der_prog, period_id, der_user),
            )
            priv_id = cur.fetchone()[0]
        admin_conn.commit()

    try:
        # 1) SELECT cruzado debe devolver 0 filas
        with psycopg.connect(APP_DB_URL) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
                cur.execute("SELECT id FROM public.evidence_submissions WHERE id = %s", (priv_id,))
                assert cur.fetchall() == []

        # 2) INSERT medición cruzada debe ser bloqueado por RLS
        with psycopg.connect(APP_DB_URL) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
                with pytest.raises(psycopg.errors.InsufficientPrivilege):
                    cur.execute(
                        """
                        INSERT INTO public.metric_measurements
                            (kpi_id, program_id, period_id, process_code, measured_value, recorded_by)
                        VALUES (%s, %s, %s, 'PM01', 99.0, %s)
                        """,
                        (kpi_id, der_prog, period_id, ing_user),
                    )
            conn.rollback()

        # 3) INSERT evidencia cruzada debe ser bloqueado por RLS
        with psycopg.connect(APP_DB_URL) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
                with pytest.raises(psycopg.errors.InsufficientPrivilege):
                    cur.execute(
                        """
                        INSERT INTO public.evidence_submissions
                            (kpi_id, program_id, period_id, process_code, title, normative_ref, submitted_by)
                        VALUES (%s, %s, %s, 'PM01', 'Intento indebido', 'Decreto 1330', %s)
                        """,
                        (kpi_id, der_prog, period_id, ing_user),
                    )
            conn.rollback()
    finally:
        with psycopg.connect(ADMIN_DB_URL) as admin_conn:
            with admin_conn.cursor() as cur:
                cur.execute("DELETE FROM public.evidence_submissions WHERE id = %s", (priv_id,))
            admin_conn.commit()


def test_audit_logs_immutable_and_hash_chain():
    with psycopg.connect(ADMIN_DB_URL) as admin_conn:
        with admin_conn.cursor() as cur:
            cur.execute("SELECT id FROM public.users WHERE email = 'admin@erp.tecnologicadeloriente.edu.co'")
            admin_id = cur.fetchone()[0]

    p1 = hashlib.sha256(b"evento-test-1").hexdigest()
    p2 = hashlib.sha256(b"evento-test-2").hexdigest()

    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(admin_id),))
            cur.execute(
                "INSERT INTO public.audit_logs (actor_user_id, actor_role, action, entity_table, entity_id, payload_sha256) VALUES (%s,'admin','TEST_1','t','1',%s) RETURNING id, entry_hash",
                (admin_id, p1),
            )
            id1, h1 = cur.fetchone()
            cur.execute(
                "INSERT INTO public.audit_logs (actor_user_id, actor_role, action, entity_table, entity_id, payload_sha256) VALUES (%s,'admin','TEST_2','t','2',%s) RETURNING id, prev_hash, entry_hash",
                (admin_id, p2),
            )
            id2, prev2, h2 = cur.fetchone()
            assert len(h1) == 64 and len(h2) == 64
            assert prev2 == h1

            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                cur.execute("UPDATE public.audit_logs SET action = 'TAMPERED' WHERE id = %s", (id1,))
        conn.rollback()

    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(admin_id),))
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                cur.execute("DELETE FROM public.audit_logs WHERE id >= 1")
        conn.rollback()


def test_bulk_enrollment_rls_by_program():
    with psycopg.connect(ADMIN_DB_URL) as admin_conn:
        with admin_conn.cursor() as cur:
            ing_user, ing_prog, der_prog, period_id, _ = _get_ids(cur)

    file_hash = hashlib.sha256(b"lote-matricula-ing-soft.csv").hexdigest()
    st_hash = hashlib.sha256(b"EST-SINTETICO-001").hexdigest()

    # Permitido: coordinador de Ing. Software Virtual carga lote en su programa
    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
            cur.execute(
                """
                INSERT INTO public.student_enrollment_batches
                    (program_id, period_id, modality, file_name, sha256_hex, rows_total, rows_loaded, uploaded_by)
                VALUES (%s,%s,'virtual','lote_test.csv',%s,1,1,%s)
                RETURNING id
                """,
                (ing_prog, period_id, file_hash, ing_user),
            )
            batch_id = cur.fetchone()[0]
            cur.execute(
                """
                INSERT INTO public.student_enrollments
                    (batch_id, student_code, student_ref_hash, program_id, period_id, modality, semester_level, enrollment_status)
                VALUES (%s,'COD-001',%s,%s,%s,'virtual',1,'nuevo')
                """,
                (batch_id, st_hash, ing_prog, period_id),
            )
        conn.rollback()

    # Bloqueado: coordinador de Ing. Software intenta cargar lote en Derecho Virtual
    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                cur.execute(
                    """
                    INSERT INTO public.student_enrollment_batches
                        (program_id, period_id, modality, file_name, sha256_hex, rows_total, rows_loaded, uploaded_by)
                    VALUES (%s,%s,'virtual','lote_indebido.csv',%s,1,1,%s)
                    """,
                    (der_prog, period_id, file_hash, ing_user),
                )
        conn.rollback()


def test_pdi_2025_2030_cascade_seed_and_rls():
    with psycopg.connect(ADMIN_DB_URL) as admin_conn:
        with admin_conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM public.pdi_pillars")
            assert cur.fetchone()[0] == 5
            cur.execute("SELECT COUNT(*) FROM public.pdi_objectives")
            assert cur.fetchone()[0] == 5
            cur.execute("SELECT COUNT(*) FROM public.pdi_cascade_goals")
            assert cur.fetchone()[0] == 9
            cur.execute("SELECT id FROM public.users WHERE email = 'planeacion@erp.tecnologicadeloriente.edu.co'")
            plan_user = cur.fetchone()[0]
            cur.execute("SELECT id FROM public.users WHERE email = 'coord.ing-software-virt@erp.tecnologicadeloriente.edu.co'")
            ing_user = cur.fetchone()[0]
            cur.execute("SELECT id FROM public.pdi_cascade_goals WHERE code = 'META-2027-EST'")
            goal_id = cur.fetchone()[0]

    # Permitido: planeacion_pdi crea actividad trazable
    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(plan_user),))
            cur.execute(
                """
                INSERT INTO public.pdi_activities (goal_id, code, title, responsible_user_id, progress_pct, status)
                VALUES (%s,'ACT-TEST-01','Campaña matrícula 2027',%s,25.0,'en_curso')
                """,
                (goal_id, plan_user),
            )
        conn.rollback()

    # Bloqueado: coordinador de programa no puede crear pilares globales
    with psycopg.connect(APP_DB_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('app.current_user_id', %s, true)", (str(ing_user),))
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                cur.execute(
                    "INSERT INTO public.pdi_pillars (code, name) VALUES ('PIL-99','Intento no autorizado')"
                )
        conn.rollback()
