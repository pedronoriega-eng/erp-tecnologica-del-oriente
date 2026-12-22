"""Sembrado idempotente del ERP — Corporación Escuela Tecnológica del Oriente.

Carga exclusivamente datos reales verificados en Fase 1/2:
- 9 roles aprobados
- 3 escuelas
- 20 programas (16 vigentes web + 3 en trámite + 1 proyección Maestría)
- 14 centros de costos
- 4 periodos académicos (16 semanas / 2 momentos / N1-N6)
- 3 perfiles de carga docente (TC, MT, cátedra)
- Grupo COLLEGIUM + 3 semilleros (IDEPI, SAIF, GESTONOVA)
- 48 KPIs desde docs/KPI_CATALOG.json + kpi_snapshots iniciales
- 148 preguntas de autoevaluación saneadas (0 residuos de 'química')
- 25 cuentas iniciales (Argon2id, must_change_password=true)

Las contraseñas iniciales en texto plano se escriben ÚNICAMENTE en
`credentials_initial_local.md` (ignorado por Git).
"""

from __future__ import annotations

import json
import os
import re
import secrets
import string
from pathlib import Path
from typing import Any

import psycopg
from argon2 import PasswordHasher

ROOT = Path(__file__).resolve().parent.parent
PROGRAMS_JSON = ROOT / ".project_memory" / "research" / "programs_catalog.json"
CORPUS_JSON = ROOT / ".project_memory" / "research" / "institutional_corpus.json"
KPI_JSON = ROOT / "docs" / "KPI_CATALOG.json"
QUESTIONS_JS = ROOT / "Acreditación_Alta Calidad" / "portal-autoevaluacion" / "assets" / "js" / "questions.js"
CREDS_OUT = ROOT / "credentials_initial_local.md"

DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://postgres:erp_to_local_dev@localhost:54322/erp_to",
)

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=1)

ROLES = [
    ("admin", "Administrador", "Administración técnica, usuarios, roles y auditoría global.", "PA02", True),
    ("rectoria", "Rectoría", "Dirección estratégica, revisión por la dirección y aprobación institucional.", "PE01", False),
    ("vicerrectoria_academica", "Vicerrectoría Académica", "Gobierno académico, evaluación docente y ejecución del motor OR-Tools.", "PM01", False),
    ("planeacion_pdi", "Planeación / Plan de Desarrollo", "Seguimiento PDI 2027-2030 y 14 centros de costos.", "PA05", False),
    ("calidad_siac_sgi", "Calidad / SIAC-SGI", "SIAC, Acuerdo 01/2025, Decreto 1330, ISO 9001/14001:2026, ISO 45001:2018 y Res. 0312.", "PE02", False),
    ("coordinacion_programa", "Coordinaciones de Programa", "Gestión académica, carga de evidencias y KPIs del(los) programa(s) asignado(s).", "PM01", False),
    ("investigacion", "Investigación", "Grupo COLLEGIUM, semilleros, proyectos y productos I+D+i.", "PM02", False),
    ("extension_proyeccion", "Extensión y Proyección Social", "Convenios, educación continua, egresados y movilidad.", "PM03", False),
    ("bienestar", "Bienestar Institucional", "Permanencia estudiantil, bienestar y agregados SAT-V 2026.", "PM04", False),
]

SCHOOLS = [
    ("EDU", "Escuela de Educación, Arte y Humanidades"),
    ("ADM", "Escuela de Ciencias Administrativas, Económicas y Contables"),
    ("ING", "Escuela de Ingeniería y Tecnología"),
]

# Mapeo de los 16 programas reales de programs_catalog.json -> (code, school_code, coord_email)
PROGRAM_MAP = [
    ("Administración de Empresas - Virtual", "ADMIN-VIRT", "ADM", "coord.admin-virt@erp.tecnologicadeloriente.edu.co", "profesional", "virtual"),
    ("Administración de Empresas", "ADMIN-PRES", "ADM", "coord.admin-pres@erp.tecnologicadeloriente.edu.co", "profesional", "presencial"),
    ("Derecho - Virtual", "DERECHO-VIRT", "EDU", "coord.derecho-virt@erp.tecnologicadeloriente.edu.co", "profesional", "virtual"),
    ("Especialización en Gerencia de Proyectos Virtual", "ESP-PROY-VIRT", "ADM", "coord.esp-proyectos-virt@erp.tecnologicadeloriente.edu.co", "especializacion", "virtual"),
    ("Especialización en Gerencia de Proyectos", "ESP-PROY-PRES", "ADM", "coord.esp-proyectos-pres@erp.tecnologicadeloriente.edu.co", "especializacion", "presencial"),
    ("Especialización en Gerencia Integral del Riesgo, Seguridad y Salud en el Trabajo", "ESP-RIESGO-SST-PRES", "ING", "coord.esp-riesgo-sst-pres@erp.tecnologicadeloriente.edu.co", "especializacion", "presencial"),
    ("Especialización en Innovación Educativa en Entornos Virtuales - Virtual", "ESP-INNOV-VIRT", "EDU", "coord.esp-innovacion-virt@erp.tecnologicadeloriente.edu.co", "especializacion", "virtual"),
    ("Especialización en Inteligencia de Negocios y Analítica de Datos - Virtual", "ESP-BI-DATOS-VIRT", "ING", "coord.esp-bi-datos-virt@erp.tecnologicadeloriente.edu.co", "especializacion", "virtual"),
    ("Especialización en Seguridad y Salud en el Trabajo - Virtual", "ESP-SST-VIRT", "ING", "coord.esp-sst-virt@erp.tecnologicadeloriente.edu.co", "especializacion", "virtual"),
    ("Ingeniería de Software - Virtual", "ING-SOFT-VIRT", "ING", "coord.ing-software-virt@erp.tecnologicadeloriente.edu.co", "profesional", "virtual"),
    ("Ingeniería Industrial - Virtual", "ING-IND-VIRT", "ING", "coord.ing-industrial-virt@erp.tecnologicadeloriente.edu.co", "profesional", "virtual"),
    ("Licenciatura en Educación Infantil - Virtual", "LEI-VIRT", "EDU", "coord.lei-virt@erp.tecnologicadeloriente.edu.co", "licenciatura", "virtual"),
    ("Licenciatura en Educación Infantil", "LEI-PRES", "EDU", "coord.lei-pres@erp.tecnologicadeloriente.edu.co", "licenciatura", "presencial"),
    ("Seguridad y Salud en el Trabajo - Virtual", "SST-VIRT", "ING", "coord.sst-virt@erp.tecnologicadeloriente.edu.co", "profesional", "virtual"),
    ("Seguridad y Salud en el Trabajo", "SST-PRES", "ING", "coord.sst-pres@erp.tecnologicadeloriente.edu.co", "profesional", "presencial"),
    ("Técnico profesional en higiene y seguridad en el trabajo", "TEC-HIG-SST", "ING", "coord.tec-higiene-sst@erp.tecnologicadeloriente.edu.co", "tecnico_profesional", "presencial"),
]

# Mapeo de proceso del KPI_CATALOG.json -> código corto de proceso
def extract_process_code(proc_label: str) -> str:
    m = re.match(r"^(PE\d+|PM\d+|PA\d+)", proc_label.strip())
    return m.group(1) if m else "PE01"


def parse_kpi_target(meta: str) -> tuple[str, float | None]:
    txt = str(meta).strip()
    if "5.000" in txt:
        return "gte", 5000.0
    if txt.startswith("<="):
        direction = "lte"
    elif txt.startswith("="):
        direction = "eq"
    elif "-" in txt and "%" in txt:
        return "range", 90.0
    else:
        direction = "gte"
    m = re.search(r"(-?\d+(?:[.,]\d+)?)", txt)
    if m:
        val = float(m.group(1).replace(",", "."))
        return direction, val
    return direction, None


def generate_password(length: int = 18) -> str:
    alphabet = string.ascii_letters + string.digits + "!@#$%-_"
    while True:
        pwd = "".join(secrets.choice(alphabet) for _ in range(length))
        if (
            any(c.islower() for c in pwd)
            and any(c.isupper() for c in pwd)
            and any(c.isdigit() for c in pwd)
            and any(c in "!@#$%-_" for c in pwd)
        ):
            return pwd


def sanitize_text(text: str) -> str:
    """Elimina residuos de la plantilla externa de Licenciatura en Química."""
    replacements = [
        (r"de las profesi[oó]n del profesor de qu[ií]mica", "del desempeño profesional del programa académico"),
        (r"la profesi[oó]n del profesor de qu[ií]mica", "la profesión del programa académico"),
        (r"del profesor de qu[ií]mica", "de los egresados del programa académico"),
        (r"profesores de qu[ií]mica", "profesionales del programa académico"),
        (r"profesor de qu[ií]mica", "profesional del programa académico"),
        (r"de la Ense[ñn]anza de la Qu[ií]mica", "del campo disciplinar del programa académico"),
        (r"la Ense[ñn]anza de la Qu[ií]mica", "el campo disciplinar del programa académico"),
        (r"Ense[ñn]anza de la Qu[ií]mica", "formación del programa académico"),
        (r"Semana de la Qu[ií]mica", "Semana Tecnológica"),
        (r"Licenciatura en Qu[ií]mica", "el programa académico"),
        (r"Programa de Qu[ií]mica", "el programa académico"),
        (r"\bde la qu[ií]mica\b", "del área disciplinar"),
        (r"\bde Qu[ií]mica\b", "del área disciplinar"),
        (r"\bqu[ií]mica\b", "formación disciplinar"),
        (r"\bQu[ií]mica\b", "Formación disciplinar"),
        (r"Proyecto Educativo de la Universidad", "Proyecto Educativo Institucional (PEI)"),
        (r"\bde la Universidad\b", "de la Institución"),
        (r"\bla Universidad\b", "la Institución"),
    ]
    out = text
    for pat, rep in replacements:
        out = re.sub(pat, rep, out, flags=re.IGNORECASE if pat.startswith(r"\b") is False and "Química" not in pat else 0)
    # Limpieza final insensible a mayúsculas por si quedara algún residuo
    out = re.sub(r"qu[ií]mic[oa]s?", "disciplinar", out, flags=re.IGNORECASE)
    return " ".join(out.split())


def load_sanitized_questions() -> list[tuple[str, int, str, str, str]]:
    raw = QUESTIONS_JS.read_text(encoding="utf-8")
    m = re.search(r"const\s+QuestionsDB\s*=\s*(\{.*\})\s*;\s*window\.QuestionsDB", raw, re.DOTALL)
    if not m:
        raise RuntimeError("No se pudo parsear QuestionsDB desde questions.js")
    data = json.loads(m.group(1))
    rows: list[tuple[str, int, str, str, str]] = []
    used_codes: set[str] = set()
    for stakeholder, block in data.items():
        if stakeholder not in ("estudiantes", "docentes", "egresados", "administrativos", "empleadores"):
            continue
        for idx, q in enumerate(block.get("questions", []), start=1):
            qid = sanitize_text(str(q.get("id", f"{stakeholder}_{idx}")))
            code = qid
            if code in used_codes:
                code = f"{qid}_{idx}"
            used_codes.add(code)
            fm = re.search(r"(\d{1,2})", str(q.get("factor", "")))
            factor_num = int(fm.group(1)) if fm else 1
            if not (1 <= factor_num <= 12):
                factor_num = 1
            carac = sanitize_text(str(q.get("caracteristica", "")))
            texto = sanitize_text(str(q.get("texto", "")))
            rows.append((stakeholder, factor_num, carac, code, texto))
    return rows


def main() -> None:
    programs_web = json.loads(PROGRAMS_JSON.read_text(encoding="utf-8"))["programs"]
    web_by_name = {p["nombre"].strip(): p for p in programs_web}
    corpus = json.loads(CORPUS_JSON.read_text(encoding="utf-8"))
    kpi_catalog = json.loads(KPI_JSON.read_text(encoding="utf-8"))["kpis"]
    survey_rows = load_sanitized_questions()

    # Verificar 0 residuos de química antes de insertar
    leaks = [r for r in survey_rows if re.search(r"qu[ií]mic", r[2] + " " + r[3] + " " + r[4], re.IGNORECASE)]
    if leaks:
        raise RuntimeError(f"Quedaron {len(leaks)} preguntas con residuo de 'química'")

    generated_creds: list[dict[str, str]] = []

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            # 1. Roles
            for code, display_name, desc, proc, is_admin in ROLES:
                cur.execute(
                    """
                    INSERT INTO public.roles (code, display_name, description, process_code, is_system_admin)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (code) DO UPDATE SET
                        display_name = EXCLUDED.display_name,
                        description = EXCLUDED.description,
                        process_code = EXCLUDED.process_code,
                        is_system_admin = EXCLUDED.is_system_admin
                    """,
                    (code, display_name, desc, proc, is_admin),
                )

            # 2. Escuelas
            school_ids: dict[str, Any] = {}
            for code, name in SCHOOLS:
                cur.execute(
                    """
                    INSERT INTO public.schools (code, name)
                    VALUES (%s, %s)
                    ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
                    RETURNING id
                    """,
                    (code, name),
                )
                school_ids[code] = cur.fetchone()[0]

            # 3. Programas (16 vigentes + 3 en trámite + 1 proyección Maestría = 20)
            program_ids: dict[str, Any] = {}
            vigente_ids: list[Any] = []
            for web_name, pcode, scode, _, level, modality in PROGRAM_MAP:
                wp = web_by_name[web_name]
                acc_state = "diagnostico" if pcode in ("SST-PRES", "LEI-PRES") else "sin_iniciar"
                cur.execute(
                    """
                    INSERT INTO public.programs
                        (school_id, code, name, level, modality, snies_code, resolution_rc, credits,
                         duration_label, campus, status, accreditation_state, source_url)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'vigente',%s,%s)
                    ON CONFLICT (code) DO UPDATE SET
                        name = EXCLUDED.name,
                        snies_code = EXCLUDED.snies_code,
                        credits = EXCLUDED.credits,
                        duration_label = EXCLUDED.duration_label,
                        updated_at = now()
                    RETURNING id
                    """,
                    (
                        school_ids[scode], pcode, web_name, level, modality,
                        wp.get("snies"), wp.get("resolucion_rc"), wp.get("creditos"),
                        wp.get("duracion"), wp.get("sede") or "Bucaramanga",
                        acc_state, wp.get("url_fuente"),
                    ),
                )
                pid = cur.fetchone()[0]
                program_ids[pcode] = pid
                vigente_ids.append(pid)

            extras = [
                ("EDU", "TS-VIRT", "Trabajo Social - Virtual", "profesional", "virtual", None, 144, "8 semestres", "en_tramite"),
                ("ADM", "MKTG-DIG-RU", "Mercadeo y Publicidad Digital / Marketing Digital (RU)", "profesional", "registro_unico", None, 144, "8 semestres", "en_tramite"),
                ("EDU", "ESP-PED-PRES", "Especialización en Pedagogía y Didácticas Específicas", "especializacion", "presencial", None, None, None, "en_tramite"),
                ("ADM", "MAESTRIA-2027", "Maestría Institucional — Proyección 2027", "maestria", "virtual", None, None, "Proyección 2026-2032", "proyectado_maestria"),
            ]
            for scode, pcode, pname, level, modality, snies, credits, dur, status in extras:
                cur.execute(
                    """
                    INSERT INTO public.programs
                        (school_id, code, name, level, modality, snies_code, credits, duration_label, status)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (code) DO UPDATE SET status = EXCLUDED.status, updated_at = now()
                    RETURNING id
                    """,
                    (school_ids[scode], pcode, pname, level, modality, snies, credits, dur, status),
                )
                program_ids[pcode] = cur.fetchone()[0]

            # 4. 14 Centros de costos
            for idx, cname in enumerate(corpus["mapa_procesos_y_sgi"]["centros_costos_14"], start=1):
                cur.execute(
                    """
                    INSERT INTO public.cost_centers (code, name)
                    VALUES (%s, %s)
                    ON CONFLICT (code) DO NOTHING
                    """,
                    (f"CC-{idx:02d}", cname),
                )

            # 5. Periodos académicos (calendario 16 sem / 2 momentos / N1-N6)
            periods = [
                ("2026-2-M1-N1", 2026, 2, 1, "N1", "2026-07-20", "2026-09-12", True),
                ("2026-2-M1-N2", 2026, 2, 1, "N2", "2026-08-17", "2026-10-10", False),
                ("2026-2-M2-N3", 2026, 2, 2, "N3", "2026-09-14", "2026-11-07", False),
                ("2027-1-M1-N4", 2027, 1, 1, "N4", "2027-01-25", "2027-03-20", False),
            ]
            active_period_id = None
            for code, yr, sem, mom, intake, sd, ed, is_act in periods:
                cur.execute(
                    """
                    INSERT INTO public.academic_periods
                        (code, year, semester, moment, intake_code, start_date, end_date, is_active)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (code) DO UPDATE SET is_active = EXCLUDED.is_active
                    RETURNING id
                    """,
                    (code, yr, sem, mom, intake, sd, ed, is_act),
                )
                pid = cur.fetchone()[0]
                if is_act:
                    active_period_id = pid

            # 6. Perfiles de carga docente (prsentacion modelo.pdf + Nueva malla TS)
            profiles = [
                ("TC", 40, 30, 22, 480, 400, 800, 10, 6, 70, 40, 20, 25, 10, 5),
                ("MT", 20, 14, 12, 250, 225, 450, 5, 4, 70, 40, 20, 25, 10, 5),
                ("catedra", 10, 10, 10, 160, 140, 280, 2, 2, 70, 80, 20, 0, 0, 0),
            ]
            for row in profiles:
                cur.execute(
                    """
                    INSERT INTO public.instructor_workload_profiles
                        (dedication, weekly_contract_hours, max_direct_teaching_hours,
                         max_teaching_with_substantive, max_semester_hours, max_students_per_block,
                         max_students_per_semester, max_groups, max_courses, max_group_size,
                         pct_docencia, pct_preparacion, pct_investigacion, pct_extension, pct_gestion)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (dedication) DO NOTHING
                    """,
                    row,
                )

            # 7. Grupo COLLEGIUM y 3 semilleros
            cur.execute(
                """
                INSERT INTO public.research_groups (name, minciencias_status)
                VALUES ('COLLEGIUM', 'en_consolidacion_meta_2027')
                ON CONFLICT (name) DO UPDATE SET minciencias_status = EXCLUDED.minciencias_status
                RETURNING id
                """
            )
            group_id = cur.fetchone()[0]
            for sname, st_cnt, tch_cnt in [("IDEPI", 12, 2), ("SAIF", 33, 2), ("GESTONOVA", 8, 2)]:
                cur.execute(
                    """
                    INSERT INTO public.research_seedbeds (group_id, name, active_students, active_teachers)
                    VALUES (%s,%s,%s,%s)
                    ON CONFLICT (name) DO UPDATE SET
                        active_students = EXCLUDED.active_students,
                        active_teachers = EXCLUDED.active_teachers
                    """,
                    (group_id, sname, st_cnt, tch_cnt),
                )

            # 8. 48 KPIs + kpi_snapshots iniciales
            for k in kpi_catalog:
                pcode = extract_process_code(k["proceso_responsable"])
                direction, tval = parse_kpi_target(k["meta"])
                cur.execute(
                    """
                    INSERT INTO public.kpi_definitions
                        (code, name, dimension, process_code, owner_role_code, normative_framework,
                         cesu_or_1330_ref, formula_desc, unit, direction, target_value, target_label,
                         frequency, baseline_note, reconciliation_status, source_doc)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (code) DO UPDATE SET
                        name = EXCLUDED.name,
                        normative_framework = EXCLUDED.normative_framework,
                        target_label = EXCLUDED.target_label,
                        reconciliation_status = EXCLUDED.reconciliation_status
                    RETURNING id
                    """,
                    (
                        k["codigo"], k["nombre"], k["dimension"], pcode, k["rol_erp"],
                        k["norma_marco"], k.get("factor_cna_o_condicion_1330"), k["formula"],
                        k["unidad"], direction, tval, k["meta"], k["frecuencia"].lower(),
                        k.get("linea_base_verificada"), k["estado_conciliacion"], k.get("fuente"),
                    ),
                )
                kid = cur.fetchone()[0]
                cur.execute(
                    """
                    INSERT INTO public.kpi_snapshots
                        (kpi_id, program_id, scope_key, period_id, process_code, target_value, semaphore)
                    VALUES (%s, NULL, 'INST', %s, %s, %s, 'sin_dato')
                    ON CONFLICT (kpi_id, scope_key, period_id) DO NOTHING
                    """,
                    (kid, active_period_id, pcode, tval),
                )

            # 9. Banco de 148 preguntas saneadas
            for stakeholder, fnum, carac, qcode, qtext in survey_rows:
                cur.execute(
                    """
                    INSERT INTO public.survey_questions
                        (stakeholder, factor_number, characteristic, question_code, question_text, is_active)
                    VALUES (%s,%s,%s,%s,%s,true)
                    ON CONFLICT (question_code) DO UPDATE SET
                        question_text = EXCLUDED.question_text,
                        characteristic = EXCLUDED.characteristic
                    """,
                    (stakeholder, fnum, carac, qcode, qtext),
                )

            # 10. 25 Cuentas iniciales (9 transversales/dirección + 16 coordinaciones)
            accounts: list[tuple[str, str, str, str | None, list[Any]]] = [
                ("admin@erp.tecnologicadeloriente.edu.co", "Administrador del Sistema", "admin", "PA02", []),
                ("rectoria@erp.tecnologicadeloriente.edu.co", "Rectoría", "rectoria", "PE01", []),
                ("vicerrectoria@erp.tecnologicadeloriente.edu.co", "Vicerrectoría Académica", "vicerrectoria_academica", "PM01", vigente_ids),
                ("planeacion@erp.tecnologicadeloriente.edu.co", "Planeación y Plan de Desarrollo", "planeacion_pdi", "PA05", []),
                ("calidad.siac@erp.tecnologicadeloriente.edu.co", "Dirección de Calidad SIAC-SGI", "calidad_siac_sgi", "PE02", []),
                ("coordinacion.general@erp.tecnologicadeloriente.edu.co", "Coordinación General de Programas", "coordinacion_programa", "PM01", vigente_ids),
                ("investigacion@erp.tecnologicadeloriente.edu.co", "Coordinación de Investigación I+D+i", "investigacion", "PM02", []),
                ("extension@erp.tecnologicadeloriente.edu.co", "Extensión y Proyección Social", "extension_proyeccion", "PM03", []),
                ("bienestar@erp.tecnologicadeloriente.edu.co", "Bienestar Institucional", "bienestar", "PM04", []),
            ]
            for web_name, pcode, _, email, _, _ in PROGRAM_MAP:
                accounts.append((email, f"Coordinación · {web_name}", "coordinacion_programa", "PM01", [program_ids[pcode]]))

            for email, full_name, role_code, proc_code, scope_pids in accounts:
                cur.execute("SELECT id FROM public.users WHERE email = %s", (email,))
                existing = cur.fetchone()
                if existing:
                    uid = existing[0]
                    plain_note = "(ya existía — contraseña conservada)"
                else:
                    raw_pwd = generate_password(18)
                    pwd_hash = ph.hash(raw_pwd)
                    cur.execute(
                        """
                        INSERT INTO public.users
                            (email, full_name, role_code, process_code, password_hash, must_change_password, is_active)
                        VALUES (%s,%s,%s,%s,%s,true,true)
                        RETURNING id
                        """,
                        (email, full_name, role_code, proc_code, pwd_hash),
                    )
                    uid = cur.fetchone()[0]
                    plain_note = raw_pwd
                for spid in scope_pids:
                    cur.execute(
                        """
                        INSERT INTO public.user_program_scopes (user_id, program_id, can_write)
                        VALUES (%s, %s, true)
                        ON CONFLICT (user_id, program_id) DO NOTHING
                        """,
                        (uid, spid),
                    )
                generated_creds.append({
                    "email": email,
                    "full_name": full_name,
                    "role": role_code,
                    "process": proc_code or "",
                    "scopes": str(len(scope_pids)) if scope_pids else "N/A (proceso)",
                    "password": plain_note,
                })

            # 11. Cascada PDI 2025-2030 (5 pilares reales + objetivos + metas por Escuela/Programa)
            pillars = [
                ("PIL-01", "Sostenibilidad Financiera, Gestión Institucional y Transición a Corporación Universitaria", "2025-2030", "Fortalecer gobernanza, SGI (ISO 9001/14001:2026 + 45001:2018 + Res. 0312) y cambio de carácter."),
                ("PIL-02", "Gestión Académica, Alta Calidad, Maestrías y Logro de RAP", "2025-2030", "Acreditar programas (Acuerdo 01/2025), ofertar Maestrías y escalar a 5.000 (2027) -> 300.000 (2030)."),
                ("PIL-03", "Investigación, Innovación y Desarrollo (I+D+i)", "2025-2030", "Consolidar grupo COLLEGIUM en MinCiencias y fortalecer IDEPI, SAIF y GESTONOVA."),
                ("PIL-04", "Interacción con el Sector Externo e Internacionalización", "2025-2030", "Incrementar convenios activos, educación continua, movilidad y empleabilidad de egresados."),
                ("PIL-05", "Bienestar Institucional y Permanencia Estudiantil", "2025-2030", "Reducir deserción virtual/presencial mediante SAT-V 2026 y las 24 estrategias de bienestar."),
            ]
            pillar_ids = {}
            for code, name, horiz, desc in pillars:
                cur.execute(
                    """
                    INSERT INTO public.pdi_pillars (code, name, horizon, description)
                    VALUES (%s,%s,%s,%s)
                    ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description
                    RETURNING id
                    """,
                    (code, name, horiz, desc),
                )
                pillar_ids[code] = cur.fetchone()[0]

            objs = [
                ("OBJ-01", "PIL-01", "Implementar SGI ISO 9001/14001:2026 + 45001:2018 y Res. 0312", "gestion_calidad"),
                ("OBJ-02", "PIL-02", "Alcanzar 5.000 estudiantes en 2027, 300.000 al 2030 y ofertar Maestrías", "docencia"),
                ("OBJ-03", "PIL-03", "Categorizar COLLEGIUM y sostener >=6 productos ASC por programa/año", "investigacion"),
                ("OBJ-04", "PIL-04", "Alcanzar >=20 convenios vigentes y >=500 beneficiarios/año", "extension"),
                ("OBJ-05", "PIL-05", "Mantener permanencia >=85% y cobertura bienestar >=75%", "bienestar"),
            ]
            obj_ids = {}
            for ocode, pcode, oname, sfunc in objs:
                cur.execute(
                    """
                    INSERT INTO public.pdi_objectives (pillar_id, code, name, substantive_function)
                    VALUES (%s,%s,%s,%s)
                    ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
                    RETURNING id
                    """,
                    (pillar_ids[pcode], ocode, oname, sfunc),
                )
                obj_ids[ocode] = cur.fetchone()[0]

            cascade_goals = [
                ("META-2027-EST", "OBJ-02", None, None, "Matrícula institucional total 2027 (Presencial + Virtual)", 5000, "estudiantes", 2027),
                ("META-2030-EST", "OBJ-02", None, None, "Matrícula institucional total 2030 como Corporación Universitaria", 300000, "estudiantes", 2030),
                ("META-ADM-ACRED", "OBJ-02", school_ids["ADM"], program_ids["ADMIN-PRES"], "Radicar acreditación en alta calidad de Administración de Empresas", 1, "programa", 2027),
                ("META-MAESTRIA", "OBJ-02", school_ids["ADM"], program_ids["MAESTRIA-2027"], "Obtener Registro Calificado y lanzar primera cohorte de Maestría", 140, "nuevos/periodo", 2027),
                ("META-ING-SGI", "OBJ-01", school_ids["ING"], program_ids["SST-PRES"], "Cerrar brecha Acuerdo 01/2025 en SST Presencial", 85, "%", 2028),
                ("META-EDU-LEI", "OBJ-02", school_ids["EDU"], program_ids["LEI-PRES"], "Cerrar brecha Acuerdo 01/2025 en Lic. Educación Infantil", 85, "%", 2028),
                ("META-INV-ASC", "OBJ-03", None, None, "Productos ASC certificados por programa/vigencia", 6, "productos/prog", 2027),
                ("META-EXT-CONV", "OBJ-04", None, None, "Convenios activos de cooperación e impacto", 20, "convenios", 2027),
                ("META-BIE-PER", "OBJ-05", None, None, "Retención intersemestral institucional (SAT-V 2026)", 85, "%", 2027),
            ]
            for gcode, ocode, sid, pid, desc, tnum, unit, tyr in cascade_goals:
                cur.execute(
                    """
                    INSERT INTO public.pdi_cascade_goals
                        (objective_id, school_id, program_id, code, goal_description, target_numeric, unit, target_year)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (code) DO UPDATE SET goal_description = EXCLUDED.goal_description, target_numeric = EXCLUDED.target_numeric
                    """,
                    (obj_ids[ocode], sid, pid, gcode, desc, tnum, unit, tyr),
                )

            # Registro inicial en audit_logs
            cur.execute(
                """
                INSERT INTO public.audit_logs (actor_role, action, entity_table, entity_id, payload_sha256)
                VALUES ('system', 'SEED_INITIAL_V1_1', 'database', 'erp_to', repeat('a', 64))
                """
            )
        conn.commit()

    # Guardar credenciales solo si hubo contraseñas nuevas o no existe el archivo
    if any(not c["password"].startswith("(") for c in generated_creds) or not CREDS_OUT.exists():
        lines = [
            "# Credenciales Iniciales — ERP Tecnológica del Oriente (SOLO LOCAL, IGNORADO POR GIT)",
            "",
            "> **ADVERTENCIA DE SEGURIDAD:** Este archivo está bloqueado por `.gitignore` (`credentials_*.md`).",
            "> En la base de datos únicamente existen hashes **Argon2id**. Todas las cuentas tienen `must_change_password = true`.",
            "> Entregue estas credenciales por canal seguro y elimine este archivo tras distribuirlas.",
            "",
            "| # | Correo institucional | Rol | Proceso | Alcance programas | Contraseña temporal inicial |",
            "|---|---|---|---|---|---|",
        ]
        for i, c in enumerate(generated_creds, start=1):
            lines.append(
                f"| {i} | `{c['email']}` | `{c['role']}` | `{c['process']}` | {c['scopes']} | `{c['password']}` |"
            )
        CREDS_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(json.dumps({
        "roles": len(ROLES),
        "schools": len(SCHOOLS),
        "programs_total": len(program_ids),
        "programs_vigentes": len(vigente_ids),
        "kpis": len(kpi_catalog),
        "survey_questions_sanitized": len(survey_rows),
        "users_processed": len(generated_creds),
        "credentials_file": str(CREDS_OUT.name),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
