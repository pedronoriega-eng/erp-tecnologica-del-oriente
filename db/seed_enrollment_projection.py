"""Carga idempotente de la proyección real de matrículas Virtual y Presencial por semestre (1 a 9).

Fuente: Hoja de proyección institucional entregada por Planeación (2026-12-28).
Todos los registros se seudonomizan mediante SHA-256 (Ley 1581/2012).
"""

from __future__ import annotations

import hashlib
import os

import psycopg

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:erp_to_local_dev@localhost:54322/erp_to",
)

# (program_code_bd, excel_sigla, modality, meta_nuevos, {semestre: cantidad})
PROJECTION_DATA: list[tuple[str, str, str, int, dict[int, int]]] = [
    # VIRTUAL (6 programas · Meta nuevos: 685 · Total Sem 1-9: 1.634)
    ("ADMIN-VIRT", "AEMRU", "virtual", 70, {1: 5, 2: 27, 3: 15, 4: 15, 5: 16, 6: 23, 7: 17, 8: 39, 9: 47}),
    ("DERECHO-VIRT", "DER", "virtual", 350, {1: 154, 2: 408, 3: 6, 4: 41, 5: 14}),
    ("ING-SOFT-VIRT", "ISV", "virtual", 70, {1: 22, 2: 23, 3: 18, 4: 10, 5: 10, 6: 4, 7: 33, 8: 115}),
    ("ING-IND-VIRT", "INDU", "virtual", 50, {1: 19, 2: 8, 3: 1, 5: 1, 7: 8, 8: 11}),
    ("LEI-VIRT", "LEIRU", "virtual", 70, {1: 9, 2: 23, 3: 32, 4: 56, 5: 57, 6: 68, 7: 62, 8: 73, 9: 10}),
    ("SST-VIRT", "PSSTRU", "virtual", 75, {1: 19, 2: 14, 3: 4, 4: 17, 5: 2, 6: 10, 7: 19, 8: 49}),
    # PRESENCIAL (6 líneas consolidadas en 4 programas vigentes · Meta nuevos: 60 · Total Sem 1-9: 408)
    ("ADMIN-PRES", "AEM", "presencial", 20, {1: 1, 2: 7, 4: 4, 5: 15, 6: 7, 7: 5, 8: 4, 9: 15}),
    ("LEI-PRES", "LEI", "presencial", 20, {1: 9, 2: 15, 3: 23, 4: 18, 5: 47, 6: 24, 7: 23, 8: 7, 9: 5}),
    ("LEI-PRES", "LPI", "presencial", 0, {8: 3, 9: 22}),
    ("SST-PRES", "PSST", "presencial", 20, {1: 9, 2: 7, 3: 12}),
    ("SST-PRES", "SST", "presencial", 0, {4: 16, 5: 26, 6: 6, 7: 18, 8: 34, 9: 23}),
    ("TEC-HIG-SST", "HST", "presencial", 0, {4: 3}),
]


def main() -> None:
    total_loaded = 0
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id::text FROM public.academic_periods WHERE is_active = true LIMIT 1")
            period_id = cur.fetchone()[0]
            cur.execute("SELECT id::text FROM public.users WHERE role_code = 'admin' ORDER BY created_at LIMIT 1")
            admin_id = cur.fetchone()[0]

            # Limpiar lotes previos de proyección para idempotencia
            cur.execute("DELETE FROM public.student_enrollment_batches WHERE file_name LIKE 'proyeccion_oficial_%'")

            for prog_code, sigla, modality, _meta, semesters in PROJECTION_DATA:
                cur.execute("SELECT id::text FROM public.programs WHERE code = %s", (prog_code,))
                row = cur.fetchone()
                if not row:
                    continue
                program_id = row[0]
                file_name = f"proyeccion_oficial_{sigla}_{modality}.xlsx"
                sha = hashlib.sha256(f"{file_name}:{semesters}".encode("utf-8")).hexdigest()
                count_prog = sum(semesters.values())

                cur.execute(
                    """
                    INSERT INTO public.student_enrollment_batches
                        (program_id, period_id, modality, file_name, sha256_hex, rows_total, rows_loaded, uploaded_by)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING id::text
                    """,
                    (program_id, period_id, modality, file_name, sha, count_prog, count_prog, admin_id),
                )
                batch_id = cur.fetchone()[0]

                for sem, qty in semesters.items():
                    status = "nuevo" if sem == 1 else "rematriculado"
                    for idx in range(1, qty + 1):
                        st_code = f"{sigla}-S{sem}-{idx:03d}"
                        ref_hash = hashlib.sha256(f"TO-2026-PROJ-{st_code}".encode("utf-8")).hexdigest()
                        cur.execute(
                            """
                            INSERT INTO public.student_enrollments
                                (batch_id, student_code, student_ref_hash, program_id, period_id,
                                 modality, semester_level, enrollment_status)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                            ON CONFLICT (student_ref_hash, program_id, period_id) DO UPDATE SET
                                batch_id = EXCLUDED.batch_id,
                                modality = EXCLUDED.modality,
                                semester_level = EXCLUDED.semester_level,
                                enrollment_status = EXCLUDED.enrollment_status
                            """,
                            (batch_id, st_code, ref_hash, program_id, period_id, modality, sem, status),
                        )
                        total_loaded += 1
        conn.commit()
    print(f"PROJECTION_ENROLLMENTS_LOADED={total_loaded}")


if __name__ == "__main__":
    main()
