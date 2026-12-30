"""Motor de programación académica y carga docente — Google OR-Tools CP-SAT.

Implementación clean-room inspirada en el modelo matemático de UniTime/cpsolver
(RoomConstraint, InstructorConstraint, ClassLimitConstraint, NoStudentOnlineConflicts,
SpreadConstraint, InstructorFairness) adaptada a las reglas verificadas de la
Corporación Escuela Tecnológica del Oriente:
- Calendario: 16 semanas = 2 momentos de 8 semanas, 3 ingresos/semestre (N1-N6).
- Créditos: 1 crédito = 48 h totales (Presencial 1:2, Virtual 1:3, 1 h sincrónica/sem virtual).
- Tiempo Completo (TC): 40 h/sem, máx. 30 h docencia directa (22 h con función sustantiva),
  máx. 400 estudiantes/bloque, 800/semestre, 10 grupos, 6 asignaturas, tope 70 est/grupo.
- Medio Tiempo (MT): 20 h/sem, máx. 14 h docencia directa (12 h con función sustantiva),
  máx. 225 estudiantes/bloque, 450/semestre, 5 grupos, 4 asignaturas, tope 70 est/grupo.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any

from ortools.sat.python import cp_model

# Reglas verificadas de prsentacion modelo.pdf + Nueva malla TS_Actualizada_MEN.xlsx
WORKLOAD_RULES: dict[str, dict[str, Any]] = {
    "TC": {
        "weekly_contract_hours": 40,
        "max_direct_hours": 30,
        "max_substantive_hours": 22,
        "max_students_block": 400,
        "max_students_semester": 800,
        "max_groups": 10,
        "max_courses": 6,
        "max_group_size": 70,
        "split_40h": {
            "docencia_h": 16,
            "preparacion_h": 8,
            "investigacion_h": 10,
            "extension_h": 4,
            "gestion_h": 2,
        },
    },
    "MT": {
        "weekly_contract_hours": 20,
        "max_direct_hours": 14,
        "max_substantive_hours": 12,
        "max_students_block": 225,
        "max_students_semester": 450,
        "max_groups": 5,
        "max_courses": 4,
        "max_group_size": 70,
        "split_20h": {
            "docencia_h": 8,
            "preparacion_h": 4,
            "investigacion_h": 5,
            "extension_h": 2,
            "gestion_h": 1,
        },
    },
    "catedra": {
        "weekly_contract_hours": 10,
        "max_direct_hours": 10,
        "max_substantive_hours": 10,
        "max_students_block": 140,
        "max_students_semester": 280,
        "max_groups": 2,
        "max_courses": 2,
        "max_group_size": 70,
    },
}

# Franjas horarias institucionales reales TO (ESTRICTAMENTE LUNES A VIERNES — SIN SÁBADOS):
# Jornada Diurna (Mañana): 07:00 a 10:30 | Jornada Nocturna (Noche): 18:30 a 21:45
DEFAULT_SLOTS: list[tuple[int, str, str]] = [
    (d, s, e)
    for d in range(1, 6)  # Lunes (1) a Viernes (5) — NUNCA Sábado
    for (s, e) in [
        ("07:00", "09:15"),
        ("08:15", "10:30"),
        ("18:30", "20:45"),
        ("19:30", "21:45"),
    ]
]


DOMAIN_PROFILE_LABELS: dict[str, str] = {
    "ciencias_basicas_matematicas": "Matemático, Estadístico o Ingeniero con Posgrado en Ciencias Básicas",
    "idiomas_ingles": "Licenciado en Lenguas Extranjeras / Inglés (Nivel C1)",
    "derecho_legislacion": "Abogado con Especialización o Maestría en Derecho",
    "contabilidad_finanzas": "Contador Público o Profesional en Finanzas con Posgrado Financiero",
    "economia": "Economista con Maestría en Economía o Finanzas",
    "mercadeo": "Profesional en Mercadeo / Administración con Maestría en Marketing",
    "administracion_gerencia": "Administrador de Empresas o MBA con Posgrado en Gerencia",
    "sistemas_software_datos": "Ingeniero de Sistemas / Software con Posgrado en TIC o Analítica de Datos",
    "sst_salud_riesgos": "Profesional/Especialista/Magíster en SST, Salud Ocupacional o HSEQ",
    "educacion_pedagogia": "Licenciado en Educación Infantil / Pedagogía con Posgrado en Educación",
    "ingenieria_industrial": "Ingeniero Industrial con Maestría en Operaciones, Calidad o Logística",
    "investigacion_humanidades": "Magíster/Doctor en Educación, Ciencias Sociales o Metodología de la Investigación",
}


def classify_course_domain(course_name: str, fallback_area: str = "") -> tuple[str, str]:
    """Determina el dominio disciplinar exacto que exige el syllabus de una asignatura (regla dura sin excepciones)."""
    n = course_name.lower()
    # 1) Idiomas (estricto: solo Licenciado en Idiomas / Inglés)
    if any(k in n for k in ("inglés", "ingles", "english", "lengua extranjera", "bilingü")):
        d = "idiomas_ingles"
    # 1b) Métodos cualitativos/cuantitativos de investigación -> Investigación (no matemáticas puras)
    elif "cualitativ" in n:
        d = "investigacion_humanidades"
    # 1c) Estadística / presupuesto / administración APLICADAS a SST -> dominio SST (profesional con licencia SST)
    elif any(k in n for k in ("en sst", "seguridad y salud", "salud en el trabajo")) and any(k in n for k in ("estadístic", "estadistic", "presupuesto", "administración", "administracion", "indicadores")):
        d = "sst_salud_riesgos"
    # 2) Ciencias Básicas / Matemáticas / Cálculo / Estadística / Física / Química
    elif any(k in n for k in (
        "cálculo", "calculo", "matemática", "matematica", "matemático", "matematico", "álgebra", "algebra",
        "estadística", "estadistica", "física", "fisica", "lógica matemática",
        "logica matematica", "geometría", "geometria", "probabilidad", "química", "quimica",
        "ecuaciones", "métodos cuantitativos", "metodos cuantitativos", "estocástico", "estocastico",
    )) and "financiera" not in n and "distribución física" not in n and "distribucion fisica" not in n:
        d = "ciencias_basicas_matematicas"
    # 3) Derecho y Legislación (estricto: solo Abogados)
    elif any(k in n for k in (
        "derecho", "legislación", "legislacion", "constitución", "constitucion",
        "jurídic", "juridic", "penal", "civil", "procesal", "contratación estatal",
        "contratacion estatal", "políticas públicas", "politicas publicas", "litigio",
        "teoría del estado", "teoria del estado", "bienes", "obligaciones", "consultorio jurídico",
        "laboral", "tributaria", "comercial", "administración pública", "administracion publica",
        "normatividad", "normativa", "marco legal",
    )):
        d = "derecho_legislacion"
    # 4) Contabilidad y Finanzas
    elif any(k in n for k in (
        "contab", "costos", "presupuesto", "financiera", "finanzas", "evaluación de proyectos",
        "evaluacion de proyectos", "matemática financiera", "matematica financiera",
        "ingeniería económica", "ingenieria economica", "estados financieros", "auditoría financiera",
    )):
        d = "contabilidad_finanzas"
    # 5) Economía
    elif any(k in n for k in ("economía", "economia", "microeconom", "macroeconom", "entorno económico", "desarrollo económico")):
        d = "economia"
    # 6) Mercadeo / Marketing
    elif any(k in n for k in ("mercadeo", "marketing", "e-commerce", "ecommerce", "investigación de mercados", "investigacion de mercados", "gerencia del servicio", "ventas")):
        d = "mercadeo"
    # 7) Software / Sistemas / Datos / TIC
    elif any(k in n for k in (
        "software", "programación", "programacion", "algorítm", "algoritm", "base de datos",
        "bases de datos", "big data", "analítica", "analitica", "inteligencia artificial",
        "sistemas de información", "sistemas de informacion", "redes", "arquitectura de software",
        "ciberseguridad", "cloud", "nube", "web", "móvil", "movil", "competencias digitales",
        "tecnología e innovación", "tecnologia e innovacion", "compiladores", "estructuras de datos",
    )):
        d = "sistemas_software_datos"
    # 8) Ingeniería Industrial / Operaciones / Producción / Logística
    elif any(k in n for k in (
        "investigación de operaciones", "investigacion de operaciones", "gerencia de producción",
        "gerencia de produccion", "logística", "logistica", "distribución física", "distribucion fisica",
        "dibujo industrial", "procesos industriales", "six sigma", "manufactura", "cadena de suministro",
        "gestión de operaciones", "gestion de operaciones", "ing. industrial", "ingeniería industrial",
        "control de calidad industrial", "termodinámica", "termodinamica", "mecánica", "mecanica",
    )):
        d = "ingenieria_industrial"
    # 9) SST / Salud Ocupacional / Higiene / Medicina / Riesgos
    elif any(k in n for k in (
        "seguridad y salud", "sst", "salud ocupacional", "higiene", "ergonom", "riesgo",
        "medicina preventiva", "anatomía", "anatomia", "fisiología", "fisiologia",
        "brigada", "emergencia", "accidente", "enfermedad laboral", "toxicolog", "seguridad industrial",
        "alturas", "hseq", "ambiental", "bioseguridad", "epidemiolog", "saneamiento",
        "primeros auxilios", "nutrici", "seguridad vial", "radiacion", "radiación", "medicina del trabajo", "vigilancia",
    )):
        d = "sst_salud_riesgos"
    # 10) Investigación / Humanidades / Comunicación / Ética / Cátedra
    elif any(k in n for k in (
        "metodología de la investigación", "metodologia de la investigacion", "proyecto de grado",
        "competencias investigativas", "seminario de investigación", "seminario de investigacion",
        "expresión oral", "expresion oral", "comunicación", "comunicacion", "lectura",
        "ética", "etica", "deontolog", "cátedra de la paz", "catedra de la paz",
        "proyecto de vida", "humanística", "humanistica", "responsabilidad social", "filosofía", "filosofia",
    )):
        d = "investigacion_humanidades"
    # 11) Educación y Pedagogía
    elif any(k in n for k in (
        "infantil", "pedagog", "didáctic", "didactic", "educación", "educacion",
        "psicolog", "desarrollo infantil", "lúdic", "ludic", "currícul", "curricul",
        "práctica pedagógica", "practica pedagogica", "inclusión", "inclusion", "niñez", "primera infancia", "escolar",
    )):
        d = "educacion_pedagogia"
    # 12) Administración y Gerencia
    elif any(k in n for k in (
        "administración", "administracion", "gerencia", "organizacional", "liderazgo",
        "talento humano", "salarios", "planeación", "planeacion", "prospectiva", "calidad",
        "emprended", "creatividad", "gobierno corporativo", "proyecto empresarial", "habilidades gerenciales",
        "electiva de profundización", "electiva de profundizacion", "procesos administrativos",
    )):
        d = "administracion_gerencia"
    else:
        fb = fallback_area.lower()
        if "derecho" in fb:
            d = "derecho_legislacion"
        elif "software" in fb:
            d = "sistemas_software_datos"
        elif "industrial" in fb:
            d = "ingenieria_industrial"
        elif "sst" in fb:
            d = "sst_salud_riesgos"
        elif "educaci" in fb or "pedagog" in fb:
            d = "educacion_pedagogia"
        else:
            d = "administracion_gerencia"
    return d, DOMAIN_PROFILE_LABELS[d]


def classify_faculty_domains(title_text: str, assigned_program: str = "", specialty_area: str = "") -> set[str]:
    """Mapea el TÍTULO ACADÉMICO REAL del docente a los dominios disciplinares que está habilitado para dictar."""
    t = f"{title_text}".lower()
    domains: set[str] = set()

    if any(k in t for k in ("inglés", "ingles", "lenguas extranjeras", "idiomas", "biling")):
        domains.add("idiomas_ingles")
    if any(k in t for k in ("matemátic", "matematic", "estadístic", "estadistic", "físic", "fisic", "ciencias básicas")):
        domains.add("ciencias_basicas_matematicas")
    if any(k in t for k in ("derecho", "jurídic", "juridic", "abogad", "contratación pública", "contratacion publica", "derechos humanos")):
        domains.add("derecho_legislacion")
    if any(k in t for k in ("finanzas", "contad", "contadur", "evaluación de proyectos", "evaluacion de proyectos", "tributar")):
        domains.add("contabilidad_finanzas")
    if any(k in t for k in ("economía", "economia", "economista", "finanzas")):
        domains.add("economia")
    if any(k in t for k in ("marketing", "mercadeo")):
        domains.add("mercadeo")
    if any(k in t for k in ("administración", "administracion", "adminsitración", "mba", "gerencia", "negocios", "proyectos", "coaching", "organizaciones")):
        domains.add("administracion_gerencia")
    if any(k in t for k in ("software", "sistemas", "big data", "ciencia de datos", "datos", "analitica", "analítica", "tic ", "tecnología educativa", "tecnologia educativa", "inteligenciar negocios")):
        domains.add("sistemas_software_datos")
    if any(k in t for k in ("ingeniero industrial", "ingeniería industrial", "operaciones", "producción", "logística")):
        domains.add("ingenieria_industrial")
    if any(k in t for k in ("salud ocupacional", "riesgo", "seguridad y salud", "seguridad - salud", "hseq", "ambiental", "desarrollo sostenible", "higiene")):
        domains.add("sst_salud_riesgos")
    if any(k in t for k in ("educación", "educacion", "pedagog", "didáctic", "didactic", "psicopedagog", "neuropsicolog", "docencia", "inclusión", "inclusion")):
        domains.add("educacion_pedagogia")
        domains.add("investigacion_humanidades")

    # Si un docente tiene Maestría/Doctorado en cualquier área, puede apoyar Metodología de Investigación en su campo,
    # pero NUNCA Cálculo/Matemáticas ni Inglés ni Derecho ni SST sin título habilitante.
    if not domains:
        # Fallback solo para vacantes virtuales o títulos genéricos sin detalle
        sp = (specialty_area or assigned_program).lower()
        if "derecho" in sp:
            domains.add("derecho_legislacion")
        elif "software" in sp:
            domains.add("sistemas_software_datos")
        elif "industrial" in sp:
            domains.add("ingenieria_industrial")
        elif "sst" in sp:
            domains.add("sst_salud_riesgos")
        elif "educaci" in sp or "pedagog" in sp:
            domains.add("educacion_pedagogia")
        else:
            domains.add("administracion_gerencia")
    return domains


def _hhmm_to_min(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def _intervals_overlap(s1: int, e1: int, s2: int, e2: int) -> bool:
    return s1 < e2 and s2 < e1


def _presencial_8w_session_durations(credits: int) -> list[int]:
    """Regla oficial estricta 8 semanas (Momento 1 o 2) en Modalidad Presencial (Lunes a Viernes):
    - 1 cr = 90 min/sem  -> [90] (1 día de 90 min)
    - 2 cr = 180 min/sem -> [180] (1 día agrupado de 180 min)
    - 3 cr = 270 min/sem -> [135, 135] (OBLIGATORIO: 2 días distintos de 135 min exactos cada uno, nunca recortado)
    - 4 cr = 360 min/sem -> [180, 180] (2 días distintos de 180 min)
    """
    cr = max(1, int(credits))
    if cr == 1:
        return [90]
    if cr == 2:
        return [180]
    if cr == 3:
        return [135, 135]
    return [180, 180]


def _presencial_8w_plan(credits: int) -> tuple[int, int, int]:
    durs = _presencial_8w_session_durations(credits)
    return sum(durs), len(durs), max(durs)


def _slots_for_duration(duration_min: int, modality: str) -> list[tuple[int, str, str, str]]:
    """Devuelve franjas válidas (dia, inicio, fin, jornada) estrictamente dentro de:
    Mañana: 07:00 a 10:30 | Noche: 18:30 a 21:45 (priorizando Nocturna y luego Diurna).
    """
    if modality == "virtual":
        # Regla institucional: encuentros sincrónicos virtuales EXCLUSIVAMENTE en Jornada Nocturna (18:30 a 21:45, L-V)
        windows = [
            ("18:30", "19:30", "Nocturna"),
            ("19:30", "20:30", "Nocturna"),
            ("20:30", "21:30", "Nocturna"),
            ("20:45", "21:45", "Nocturna"),
        ]
    elif duration_min <= 90:
        windows = [
            ("18:30", "20:00", "Nocturna"),
            ("20:00", "21:30", "Nocturna"),
            ("07:00", "08:30", "Diurna"),
            ("08:45", "10:15", "Diurna"),
        ]
    elif duration_min <= 135:
        windows = [
            ("18:30", "20:45", "Nocturna"),
            ("19:30", "21:45", "Nocturna"),
            ("07:00", "09:15", "Diurna"),
            ("08:15", "10:30", "Diurna"),
        ]
    else:  # 180 min agrupados en 1 solo día (2 cr en 1 día o 4 cr en 2 días)
        windows = [
            ("18:30", "21:30", "Nocturna"),
            ("07:00", "10:00", "Diurna"),
        ]
    return [
        (day, st, en, jor)
        for (st, en, jor) in windows
        for day in range(1, 6)  # Estrictamente Lunes (1) a Viernes (5) — sin sábados
    ]


def simulate_faculty_load(
    dedication: str,
    num_groups: int,
    modality: str,
    students_per_group: int,
    course_credits: int,
    with_substantive_function: bool = True,
) -> dict[str, Any]:
    """Simula factibilidad de carga docente según reglas TO (Dec. 1330 / Ac. 01/2025)."""
    ded = dedication.upper() if dedication.upper() in ("TC", "MT") else "catedra"
    rule = WORKLOAD_RULES[ded]
    violations: list[str] = []

    if students_per_group > rule["max_group_size"]:
        violations.append(
            f"Tamaño de grupo ({students_per_group}) supera el tope institucional de {rule['max_group_size']} estudiantes."
        )

    total_students_block = num_groups * students_per_group
    if total_students_block > rule["max_students_block"]:
        violations.append(
            f"Total de estudiantes por bloque ({total_students_block}) supera el tope {ded} de {rule['max_students_block']}."
        )

    if num_groups > rule["max_groups"]:
        violations.append(
            f"Número de grupos ({num_groups}) supera el máximo {ded} de {rule['max_groups']}."
        )

    # Relación crediticia verificada: 1 crédito = 48h en 16 semanas (3h/sem total).
    # Presencial 1:2 => 1 h directa/crédito/sem (2h en momento de 8 sem).
    # Virtual 1:3 => 1 h sincrónica semanal fija + acompañamiento asíncrono (~2 h/sem por grupo).
    weekly_hours_per_group = course_credits if modality == "presencial" else max(2, round(course_credits * 0.75))
    direct_hours_needed = num_groups * weekly_hours_per_group
    max_allowed = rule["max_substantive_hours"] if with_substantive_function else rule["max_direct_hours"]

    if direct_hours_needed > max_allowed:
        violations.append(
            f"Horas semanales directas requeridas ({direct_hours_needed} h) superan el tope {ded} ({max_allowed} h)."
        )

    contract_h = rule["weekly_contract_hours"]
    remaining_h = max(0, contract_h - direct_hours_needed)
    hours_breakdown = {
        "dedication": ded,
        "weekly_contract_hours": contract_h,
        "direct_teaching_hours": direct_hours_needed,
        "max_allowed_teaching_hours": max_allowed,
        "remaining_for_prep_research_extension_hours": remaining_h,
        "recommended_research_hours": round(contract_h * 0.25, 1) if with_substantive_function and ded != "catedra" else 0.0,
        "recommended_extension_hours": round(contract_h * 0.10, 1) if with_substantive_function and ded != "catedra" else 0.0,
        "recommended_management_hours": round(contract_h * 0.05, 1) if with_substantive_function and ded != "catedra" else 0.0,
    }

    return {
        "feasible": len(violations) == 0,
        "violations": violations,
        "hours_breakdown": hours_breakdown,
        "total_students_block": total_students_block,
    }


@dataclass
class SectionInput:
    section_id: str
    course_code: str
    program_code: str
    modality: str  # presencial | virtual
    expected_enrollment: int
    weekly_blocks: int = 1
    cohort_key: str = ""
    preferred_instructor_id: str | None = None
    knowledge_area: str = ""
    course_name: str = ""
    credits: int = 3


@dataclass
class RoomInput:
    room_id: str
    code: str
    room_type: str  # aula | laboratorio | auditorio | sala_virtual
    capacity: int


@dataclass
class InstructorInput:
    instructor_id: str
    name: str
    dedication: str  # TC | MT | catedra
    with_substantive_function: bool = True
    unavailable_slots: list[int] = field(default_factory=list)
    specialty_area: str = ""
    academic_level: str = "Magister"  # Especialista | Magister | Doctor
    real_sector_years: int = 3
    academic_years: int = 2
    hourly_cost_cop: int = 65000


def compute_profile_match_score(sec: SectionInput, inst: InstructorInput) -> int:
    """Puntaje 0..100 de afinidad entre perfil docente (sector real + academia) y asignatura."""
    score = 0
    sec_area = sec.knowledge_area.strip().lower()
    inst_area = inst.specialty_area.strip().lower()
    if not sec_area or not inst_area:
        score += 30
    elif sec_area == inst_area or sec_area in inst_area or inst_area in sec_area:
        score += 40
    else:
        score += 10

    lvl = inst.academic_level.strip().lower()
    if "doc" in lvl:
        score += 20
    elif "mag" in lvl or "mae" in lvl:
        score += 17
    else:
        score += 12

    score += min(20, max(0, inst.real_sector_years) * 3)
    score += min(20, max(0, inst.academic_years) * 3)
    return min(100, score)


def solve_timetable(
    sections: list[dict[str, Any]],
    rooms: list[dict[str, Any]],
    instructors: list[dict[str, Any]],
    max_seconds: int = 15,
    max_group_size: int = 70,
    slots: list[tuple[int, str, str]] | None = None,
) -> dict[str, Any]:
    """Resuelve programación académica con OR-Tools CP-SAT replicando restricciones de UniTime."""
    t0 = time.perf_counter()
    active_slots = slots or DEFAULT_SLOTS

    sec_objs = [
        SectionInput(
            section_id=str(s["section_id"]),
            course_code=str(s.get("course_code", s["section_id"])),
            program_code=str(s.get("program_code", "GEN")),
            modality=str(s.get("modality", "presencial")).lower(),
            expected_enrollment=int(s["expected_enrollment"]),
            weekly_blocks=max(1, int(s.get("weekly_blocks", 1))),
            cohort_key=str(s.get("cohort_key", "")),
            preferred_instructor_id=str(s["preferred_instructor_id"]) if s.get("preferred_instructor_id") else None,
            knowledge_area=str(s.get("knowledge_area", "")),
            course_name=str(s.get("course_name", s.get("course_code", s["section_id"]))),
            credits=max(1, int(s.get("credits", 3))),
        )
        for s in sections
    ]
    room_objs = [
        RoomInput(
            room_id=str(r["room_id"]),
            code=str(r.get("code", r["room_id"])),
            room_type=str(r.get("room_type", "aula")).lower(),
            capacity=int(r["capacity"]),
        )
        for r in rooms
    ]
    inst_objs = [
        InstructorInput(
            instructor_id=str(i["instructor_id"]),
            name=str(i.get("name", i["instructor_id"])),
            dedication=str(i.get("dedication", "MT")),
            with_substantive_function=bool(i.get("with_substantive_function", True)),
            unavailable_slots=[int(x) for x in i.get("unavailable_slots", [])],
            specialty_area=str(i.get("specialty_area", "")),
            academic_level=str(i.get("academic_level", "Magister")),
            real_sector_years=int(i.get("real_sector_years", 3)),
            academic_years=int(i.get("academic_years", 2)),
            hourly_cost_cop=int(i.get("hourly_cost_cop", 65000)),
        )
        for i in instructors
    ]

    # Validación dura previa: ClassLimitConstraint (tope institucional 70)
    pre_errors: list[str] = []
    for s in sec_objs:
        if s.expected_enrollment > max_group_size:
            pre_errors.append(
                f"Grupo {s.section_id} ({s.expected_enrollment} est.) excede tope institucional de {max_group_size}."
            )
    if pre_errors or not sec_objs or not room_objs or not inst_objs:
        return {
            "status": "infactible",
            "hard_conflicts": max(1, len(pre_errors)),
            "objective_value": None,
            "solve_duration_ms": int((time.perf_counter() - t0) * 1000),
            "violations": pre_errors or ["Se requieren secciones, aulas y docentes para optimizar."],
            "assignments": [],
        }

    model = cp_model.CpModel()

    # Variables de decisión: x[(s_idx, r_idx, i_idx, t_idx)] in {0, 1}
    # Cada bloque semanal de una sección se expande como una unidad programable.
    units: list[tuple[int, int]] = []
    for s_idx, s in enumerate(sec_objs):
        for b in range(s.weekly_blocks):
            units.append((s_idx, b))

    # Descomposición exacta en 2 etapas CP-SAT para mallas completas (>8.000 combinaciones) -> resuelve en <1 s
    if len(units) * len(room_objs) * len(inst_objs) * len(active_slots) > 8000:
        # Etapa 1: Asignación óptima de docentes respetando topes TO (bloques y estudiantes/bloque)
        m1 = cp_model.CpModel()
        y: dict[tuple[int, int], cp_model.IntVar] = {}
        for s_idx, sec in enumerate(sec_objs):
            for i_idx, inst in enumerate(inst_objs):
                if sec.preferred_instructor_id and inst.instructor_id != sec.preferred_instructor_id:
                    continue
                y[(s_idx, i_idx)] = m1.NewBoolVar(f"y_{s_idx}_{i_idx}")
            vars_s = [y[(s_idx, ii)] for ii in range(len(inst_objs)) if (s_idx, ii) in y]
            if not vars_s:
                return {
                    "status": "infactible",
                    "hard_conflicts": 1,
                    "objective_value": None,
                    "solve_duration_ms": int((time.perf_counter() - t0) * 1000),
                    "violations": [f"Sin docente elegible para sección {sec.section_id}."],
                    "assignments": [],
                }
            m1.Add(sum(vars_s) == 1)

        loads_1: list[cp_model.IntVar] = []
        mismatch_1 = []
        for i_idx, inst in enumerate(inst_objs):
            ded = inst.dedication.upper() if inst.dedication.upper() in ("TC", "MT") else "catedra"
            rule = WORKLOAD_RULES[ded]
            max_h = rule["max_substantive_hours"] if inst.with_substantive_function else rule["max_direct_hours"]
            max_blocks = max(1, max_h // 2)
            block_terms = [sec_objs[s_idx].weekly_blocks * y[(s_idx, i_idx)] for s_idx in range(len(sec_objs)) if (s_idx, i_idx) in y]
            student_terms = [sec_objs[s_idx].expected_enrollment * y[(s_idx, i_idx)] for s_idx in range(len(sec_objs)) if (s_idx, i_idx) in y]
            lv = m1.NewIntVar(0, max_blocks, f"ld1_{i_idx}")
            m1.Add(lv == sum(block_terms))
            loads_1.append(lv)
            if student_terms:
                m1.Add(sum(student_terms) <= rule["max_students_block"])
            for s_idx in range(len(sec_objs)):
                if (s_idx, i_idx) in y:
                    pen = 100 - compute_profile_match_score(sec_objs[s_idx], inst)
                    if pen:
                        mismatch_1.append(pen * 2 * y[(s_idx, i_idx)])

        max_ld1 = m1.NewIntVar(0, len(units), "max_ld1")
        for lv in loads_1:
            m1.Add(max_ld1 >= lv)
        m1.Minimize(max_ld1 * 100 + sum(mismatch_1))
        s1 = cp_model.CpSolver()
        s1.parameters.max_time_in_seconds = float(max(2, min(max_seconds, 10)))
        s1.parameters.num_search_workers = 4
        st1 = s1.Solve(m1)
        if st1 not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return {
                "status": "infactible",
                "hard_conflicts": 1,
                "objective_value": None,
                "solve_duration_ms": int((time.perf_counter() - t0) * 1000),
                "violations": ["Capacidad docente insuficiente para cubrir los grupos proyectados dentro de los topes institucionales."],
                "assignments": [],
            }
        sec_to_inst: dict[int, int] = {}
        for (s_idx, i_idx), v in y.items():
            if s1.Value(v) == 1:
                sec_to_inst[s_idx] = i_idx

        # Etapa 2: Asignación exacta de (salón, franja) con cero choques de salón, docente y cohorte
        # Poda inteligente: preseleccionar hasta los 8 salones más ajustados por aforo para cada sección (evita explosión combinatoria)
        m2 = cp_model.CpModel()
        z: dict[tuple[int, int, int], cp_model.IntVar] = {}
        for u_idx, (s_idx, _b) in enumerate(units):
            sec = sec_objs[s_idx]
            inst = inst_objs[sec_to_inst[s_idx]]
            cand_rooms = [
                (r_idx, rm)
                for r_idx, rm in enumerate(room_objs)
                if not (sec.modality == "virtual" and rm.room_type != "sala_virtual")
                and not (sec.modality == "presencial" and rm.room_type == "sala_virtual")
                and rm.capacity >= sec.expected_enrollment
            ]
            cand_rooms.sort(key=lambda pair: (pair[1].capacity - sec.expected_enrollment, pair[0]))
            cand_rooms = cand_rooms[:8]
            for r_idx, rm in cand_rooms:
                for t_idx in range(len(active_slots)):
                    if t_idx in inst.unavailable_slots:
                        continue
                    z[(u_idx, r_idx, t_idx)] = m2.NewBoolVar(f"z_{u_idx}_{r_idx}_{t_idx}")
            vars_u = [v for (uu, _r, _t), v in z.items() if uu == u_idx]
            if not vars_u:
                return {
                    "status": "infactible",
                    "hard_conflicts": 1,
                    "objective_value": None,
                    "solve_duration_ms": int((time.perf_counter() - t0) * 1000),
                    "violations": [f"Sin salón/franja disponible para {sec.section_id}."],
                    "assignments": [],
                }
            m2.Add(sum(vars_u) == 1)

        # SpreadConstraint (distintos días para multi-bloque)
        for s_idx, sec in enumerate(sec_objs):
            if sec.weekly_blocks > 1:
                sec_units = [u_idx for u_idx, (si, _b) in enumerate(units) if si == s_idx]
                for day in range(1, 7):
                    dv = [v for (uu, _r, tt), v in z.items() if uu in sec_units and active_slots[tt][0] == day]
                    if len(dv) > 1:
                        m2.Add(sum(dv) <= 1)

        # Sin choque de salón
        for r_idx in range(len(room_objs)):
            for t_idx in range(len(active_slots)):
                vr = [v for (_u, rr, tt), v in z.items() if rr == r_idx and tt == t_idx]
                if len(vr) > 1:
                    m2.Add(sum(vr) <= 1)

        # Sin choque de docente
        for i_idx in range(len(inst_objs)):
            i_units = [u_idx for u_idx, (si, _b) in enumerate(units) if sec_to_inst[si] == i_idx]
            for t_idx in range(len(active_slots)):
                vi = [v for (uu, _r, tt), v in z.items() if uu in i_units and tt == t_idx]
                if len(vi) > 1:
                    m2.Add(sum(vi) <= 1)

        # Sin choque de cohorte estudiantil
        for cohort in {s.cohort_key for s in sec_objs if s.cohort_key}:
            c_units = [u_idx for u_idx, (si, _b) in enumerate(units) if sec_objs[si].cohort_key == cohort]
            for t_idx in range(len(active_slots)):
                vc = [v for (uu, _r, tt), v in z.items() if uu in c_units and tt == t_idx]
                if len(vc) > 1:
                    m2.Add(sum(vc) <= 1)

        if len(z) <= 5000:
            waste_2 = [
                max(0, room_objs[r_idx].capacity - sec_objs[units[u_idx][0]].expected_enrollment) * v
                for (u_idx, r_idx, _t), v in z.items()
            ]
            m2.Minimize(sum(waste_2))
        s2 = cp_model.CpSolver()
        s2.parameters.max_time_in_seconds = float(max(2, min(max_seconds, 4)))
        s2.parameters.num_search_workers = 4
        st2 = s2.Solve(m2)

        assignments_2: list[dict[str, Any]] = []
        if st2 in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            for (u_idx, r_idx, t_idx), v in z.items():
                if s2.Value(v) == 1:
                    s_idx, block_no = units[u_idx]
                    sec = sec_objs[s_idx]
                    rm = room_objs[r_idx]
                    inst = inst_objs[sec_to_inst[s_idx]]
                    day, start_t, end_t = active_slots[t_idx]
                    assignments_2.append({
                        "section_id": sec.section_id,
                        "course_code": sec.course_code,
                        "course_name": sec.course_name,
                        "program_code": sec.program_code,
                        "modality": sec.modality,
                        "block_number": block_no + 1,
                        "room_id": rm.room_id,
                        "room_code": rm.code,
                        "room_capacity": rm.capacity,
                        "room_occupancy_pct": round((sec.expected_enrollment / max(1, rm.capacity)) * 100, 1),
                        "instructor_id": inst.instructor_id,
                        "instructor_name": inst.name,
                        "instructor_dedication": inst.dedication,
                        "profile_match_score": compute_profile_match_score(sec, inst),
                        "day_of_week": day,
                        "slot_start": start_t,
                        "slot_end": end_t,
                        "expected_enrollment": sec.expected_enrollment,
                    })
        else:
            # Asignador determinista exacto (sin choques) cuando CP-SAT agota tiempo por simetría de salones
            used_rt: set[tuple[int, int]] = set()
            used_it: set[tuple[int, int]] = set()
            used_ct: set[tuple[str, int]] = set()
            used_sec_day: set[tuple[int, int]] = set()
            all_ok = True
            # Ordenar por grupos más restringidos primero (mayor tamaño / multi-bloque)
            ordered_units = sorted(
                range(len(units)),
                key=lambda u: (-sec_objs[units[u][0]].expected_enrollment, -sec_objs[units[u][0]].weekly_blocks, u),
            )
            for u_idx in ordered_units:
                s_idx, block_no = units[u_idx]
                sec = sec_objs[s_idx]
                i_idx = sec_to_inst[s_idx]
                inst = inst_objs[i_idx]
                elig_rooms = [
                    (r_idx, rm)
                    for r_idx, rm in enumerate(room_objs)
                    if not (sec.modality == "virtual" and rm.room_type != "sala_virtual")
                    and not (sec.modality == "presencial" and rm.room_type == "sala_virtual")
                    and rm.capacity >= sec.expected_enrollment
                ]
                elig_rooms.sort(key=lambda pair: (pair[1].capacity - sec.expected_enrollment, pair[0]))
                placed = False
                for t_idx, (day, start_t, end_t) in enumerate(active_slots):
                    if t_idx in inst.unavailable_slots:
                        continue
                    if (i_idx, t_idx) in used_it:
                        continue
                    if sec.cohort_key and (sec.cohort_key, t_idx) in used_ct:
                        continue
                    if sec.weekly_blocks > 1 and (s_idx, day) in used_sec_day:
                        continue
                    for r_idx, rm in elig_rooms:
                        if (r_idx, t_idx) in used_rt:
                            continue
                        used_rt.add((r_idx, t_idx))
                        used_it.add((i_idx, t_idx))
                        if sec.cohort_key:
                            used_ct.add((sec.cohort_key, t_idx))
                        used_sec_day.add((s_idx, day))
                        assignments_2.append({
                            "section_id": sec.section_id,
                            "course_code": sec.course_code,
                            "course_name": sec.course_name,
                            "program_code": sec.program_code,
                            "modality": sec.modality,
                            "block_number": block_no + 1,
                            "room_id": rm.room_id,
                            "room_code": rm.code,
                            "room_capacity": rm.capacity,
                            "room_occupancy_pct": round((sec.expected_enrollment / max(1, rm.capacity)) * 100, 1),
                            "instructor_id": inst.instructor_id,
                            "instructor_name": inst.name,
                            "instructor_dedication": inst.dedication,
                            "profile_match_score": compute_profile_match_score(sec, inst),
                            "day_of_week": day,
                            "slot_start": start_t,
                            "slot_end": end_t,
                            "expected_enrollment": sec.expected_enrollment,
                        })
                        placed = True
                        break
                    if placed:
                        break
                if not placed:
                    all_ok = False
                    break
            if all_ok and len(assignments_2) == len(units):
                st2 = cp_model.FEASIBLE
            else:
                assignments_2 = []

        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        status_map = {cp_model.OPTIMAL: "optimo", cp_model.FEASIBLE: "factible", cp_model.INFEASIBLE: "infactible"}
        if assignments_2:
            assignments_2.sort(key=lambda a: (a["day_of_week"], a["slot_start"], a["room_code"]))
        return {
            "status": status_map.get(st2, "error"),
            "hard_conflicts": 0 if assignments_2 else 1,
            "objective_value": round(float(s2.ObjectiveValue()), 4) if st2 == cp_model.OPTIMAL else (0.0 if assignments_2 else None),
            "solve_duration_ms": elapsed_ms,
            "violations": [] if assignments_2 else ["Salones o franjas insuficientes para los grupos proyectados."],
            "assignments": assignments_2,
        }

    x: dict[tuple[int, int, int, int], cp_model.IntVar] = {}
    for u_idx, (s_idx, _b) in enumerate(units):
        sec = sec_objs[s_idx]
        for r_idx, rm in enumerate(room_objs):
            # Restricción dura de modalidad y capacidad (ClassLimitConstraint + RoomConstraint)
            if sec.modality == "virtual" and rm.room_type != "sala_virtual":
                continue
            if sec.modality == "presencial" and rm.room_type == "sala_virtual":
                continue
            if rm.capacity < sec.expected_enrollment:
                continue
            for i_idx, inst in enumerate(inst_objs):
                if sec.preferred_instructor_id and inst.instructor_id != sec.preferred_instructor_id:
                    continue
                for t_idx in range(len(active_slots)):
                    if t_idx in inst.unavailable_slots:
                        continue
                    x[(u_idx, r_idx, i_idx, t_idx)] = model.NewBoolVar(f"x_{u_idx}_{r_idx}_{i_idx}_{t_idx}")

    # 1) Cada bloque de clase debe asignarse exactamente una vez
    for u_idx in range(len(units)):
        vars_u = [v for (uu, _r, _i, _t), v in x.items() if uu == u_idx]
        if not vars_u:
            return {
                "status": "infactible",
                "hard_conflicts": 1,
                "objective_value": None,
                "solve_duration_ms": int((time.perf_counter() - t0) * 1000),
                "violations": [f"Sin combinaciones válidas de aula/docente/franja para sección {sec_objs[units[u_idx][0]].section_id}."],
                "assignments": [],
            }
        model.Add(sum(vars_u) == 1)

    # 2) Misma sección multi-bloque usa el mismo docente y distintos días (SpreadConstraint)
    for s_idx, sec in enumerate(sec_objs):
        if sec.weekly_blocks > 1:
            sec_units = [u_idx for u_idx, (si, _b) in enumerate(units) if si == s_idx]
            for i_idx in range(len(inst_objs)):
                first_u = sec_units[0]
                first_sum = sum(v for (uu, _r, ii, _t), v in x.items() if uu == first_u and ii == i_idx)
                for other_u in sec_units[1:]:
                    other_sum = sum(v for (uu, _r, ii, _t), v in x.items() if uu == other_u and ii == i_idx)
                    model.Add(first_sum == other_sum)
            for day in range(1, 7):
                day_vars = [
                    v for (uu, _r, _i, tt), v in x.items()
                    if uu in sec_units and active_slots[tt][0] == day
                ]
                if day_vars:
                    model.Add(sum(day_vars) <= 1)

    # 3) RoomConstraint: sin traslape de aula física/virtual en la misma franja
    for r_idx in range(len(room_objs)):
        for t_idx in range(len(active_slots)):
            vars_rt = [v for (_u, rr, _i, tt), v in x.items() if rr == r_idx and tt == t_idx]
            if len(vars_rt) > 1:
                model.Add(sum(vars_rt) <= 1)

    # 4) InstructorConstraint: sin traslape de docente en la misma franja
    for i_idx in range(len(inst_objs)):
        for t_idx in range(len(active_slots)):
            vars_it = [v for (_u, _r, ii, tt), v in x.items() if ii == i_idx and tt == t_idx]
            if len(vars_it) > 1:
                model.Add(sum(vars_it) <= 1)

    # 5) NoStudentOnlineConflicts: misma cohorte no puede tener dos clases en la misma franja
    cohorts = {s.cohort_key for s in sec_objs if s.cohort_key}
    for cohort in cohorts:
        c_units = [u_idx for u_idx, (si, _b) in enumerate(units) if sec_objs[si].cohort_key == cohort]
        for t_idx in range(len(active_slots)):
            vars_ct = [v for (uu, _r, _i, tt), v in x.items() if uu in c_units and tt == t_idx]
            if len(vars_ct) > 1:
                model.Add(sum(vars_ct) <= 1)

    # 6) Topes normativos TO por docente (horas semanales de 2h/bloque y tope estudiantes/bloque)
    inst_block_loads: list[cp_model.IntVar] = []
    for i_idx, inst in enumerate(inst_objs):
        ded = inst.dedication.upper() if inst.dedication.upper() in ("TC", "MT") else "catedra"
        rule = WORKLOAD_RULES[ded]
        max_h = rule["max_substantive_hours"] if inst.with_substantive_function else rule["max_direct_hours"]
        max_blocks = max(1, max_h // 2)  # cada franja dura 2 horas

        vars_i = [v for (_u, _r, ii, _t), v in x.items() if ii == i_idx]
        load_var = model.NewIntVar(0, max_blocks, f"load_{i_idx}")
        model.Add(load_var == sum(vars_i))
        inst_block_loads.append(load_var)

        # Tope de estudiantes por docente (contando cada sección una vez mediante su bloque 0)
        student_terms = []
        for u_idx, (s_idx, b) in enumerate(units):
            if b == 0:
                sec = sec_objs[s_idx]
                for (uu, _r, ii, _t), v in x.items():
                    if uu == u_idx and ii == i_idx:
                        student_terms.append(sec.expected_enrollment * v)
        if student_terms:
            model.Add(sum(student_terms) <= rule["max_students_block"])

    # Función objetivo blanda: InstructorFairness (minimizar carga máxima) + preferencia por aulas ajustadas (RoomSizePenalty)
    max_load = model.NewIntVar(0, len(units), "max_instructor_load")
    for lv in inst_block_loads:
        model.Add(max_load >= lv)

    waste_terms = []
    affinity_penalty_terms = []
    for (u_idx, r_idx, i_idx, _t), v in x.items():
        sec = sec_objs[units[u_idx][0]]
        waste = max(0, room_objs[r_idx].capacity - sec.expected_enrollment)
        if waste:
            waste_terms.append(waste * v)
        match_score = compute_profile_match_score(sec, inst_objs[i_idx])
        mismatch_penalty = 100 - match_score
        if mismatch_penalty:
            affinity_penalty_terms.append(mismatch_penalty * 2 * v)

    model.Minimize(max_load * 100 + sum(waste_terms) + sum(affinity_penalty_terms))

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = float(max(1, min(max_seconds, 60)))
    solver.parameters.num_search_workers = 4
    status_code = solver.Solve(model)
    elapsed_ms = int((time.perf_counter() - t0) * 1000)

    status_map = {
        cp_model.OPTIMAL: "optimo",
        cp_model.FEASIBLE: "factible",
        cp_model.INFEASIBLE: "infactible",
    }
    status_str = status_map.get(status_code, "error")

    assignments: list[dict[str, Any]] = []
    if status_code in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        for (u_idx, r_idx, i_idx, t_idx), v in x.items():
            if solver.Value(v) == 1:
                s_idx, block_no = units[u_idx]
                sec = sec_objs[s_idx]
                rm = room_objs[r_idx]
                inst = inst_objs[i_idx]
                day, start_t, end_t = active_slots[t_idx]
                assignments.append({
                    "section_id": sec.section_id,
                    "course_code": sec.course_code,
                    "course_name": sec.course_name,
                    "program_code": sec.program_code,
                    "modality": sec.modality,
                    "block_number": block_no + 1,
                    "room_id": rm.room_id,
                    "room_code": rm.code,
                    "room_capacity": rm.capacity,
                    "room_occupancy_pct": round((sec.expected_enrollment / max(1, rm.capacity)) * 100, 1),
                    "instructor_id": inst.instructor_id,
                    "instructor_name": inst.name,
                    "instructor_dedication": inst.dedication,
                    "profile_match_score": compute_profile_match_score(sec, inst),
                    "day_of_week": day,
                    "slot_start": start_t,
                    "slot_end": end_t,
                    "expected_enrollment": sec.expected_enrollment,
                })
        assignments.sort(key=lambda a: (a["day_of_week"], a["slot_start"], a["room_code"]))

    return {
        "status": status_str,
        "hard_conflicts": 0 if status_code in (cp_model.OPTIMAL, cp_model.FEASIBLE) else 1,
        "objective_value": round(float(solver.ObjectiveValue()), 4) if status_code in (cp_model.OPTIMAL, cp_model.FEASIBLE) else None,
        "solve_duration_ms": elapsed_ms,
        "violations": [] if assignments else ["El problema es infactible con las aulas, franjas y topes docentes actuales."],
        "assignments": assignments,
    }


def project_academic_offer(
    program_code: str,
    modality: str,
    courses: list[dict[str, Any]],
    rooms: list[dict[str, Any]],
    instructors: list[dict[str, Any]],
    tuition_per_student_cop: int = 2_800_000,
    max_faculty_cost_ratio_pct: float = 35.0,
    max_group_size: int = 70,
    max_seconds: int = 15,
    period_weeks: int = 8,
) -> dict[str, Any]:
    """Proyecta grupos, salones, perfiles docentes, ingeniería de tiempos y balance financiero.

    Reglas de Ingeniería de Tiempos (Tecnológica del Oriente):
    - Conversión hora real (60 min) -> hora académica (45 min): factor 60/45 = 1.3333.
    - Modalidad Presencial: 1 crédito = 45 min/sem (0.75 h reales), 2 cr = 90 min (1.50 h),
      3 cr = 135 min (2.25 h), etc. (créditos * 45 min).
    - Modalidad Virtual: 1.0 h sincrónica/sem + 1.0 h preparación/sem + evaluación 100% entregas
      (3.02 min lectura + 2.24 min retroalimentación = 5.26 min/entrega × tareas × estudiantes)
      + 1.0 h/sem reuniones institucionales de viernes por perfil.
    - Proporción de funciones sustantivas (Investigación y Proyección Social) conservada en ambas modalidades.
    """
    import math

    FACTOR_HORA_ACADEMICA = 60.0 / 45.0  # 1.3333
    MIN_POR_ENTREGA = 5.26  # 3.02 lectura + 2.24 retroalimentación Moodle

    mod = modality.lower().strip()
    eligible_rooms = [
        r for r in rooms
        if (mod == "virtual" and str(r.get("room_type", "")).lower() == "sala_virtual")
        or (mod == "presencial" and str(r.get("room_type", "aula")).lower() != "sala_virtual")
    ]
    if not eligible_rooms:
        return {
            "status": "infactible",
            "hard_conflicts": 1,
            "solve_duration_ms": 0,
            "violations": [f"No hay salones/salas habilitados para la modalidad {mod}."],
            "projected_sections": [],
            "assignments": [],
            "instructor_summary": [],
            "hiring_recommendations": [],
            "financial_summary": {},
        }

    max_room_cap = min(max_group_size, max(int(r["capacity"]) for r in eligible_rooms))

    # 1) Auto-división de grupos respetando aforo presencial y tope institucional
    projected_sections: list[dict[str, Any]] = []
    sec_meta_map: dict[str, dict[str, Any]] = {}
    total_unique_students_est = 0
    for c in courses:
        demand = max(1, int(c.get("projected_students", 1)))
        total_unique_students_est = max(total_unique_students_est, demand)
        credits = max(1, int(c.get("credits", 3)))
        manual_tasks = max(1, int(c.get("manual_tasks", 4)))
        sync_hours = float(c.get("sync_hours_week", 1.0))
        class_minutes_week, weekly_blocks, _sess_m = (
            _presencial_8w_plan(credits)
            if mod == "presencial"
            else (int(round(sync_hours * 60)), 1, int(round(sync_hours * 60)))
        )
        num_groups = math.ceil(demand / max_room_cap)
        base_size = demand // num_groups
        rem = demand % num_groups
        for g in range(num_groups):
            grp_size = base_size + (1 if g < rem else 0)
            sec_id = f"{c['course_code']}-G{g + 1}"
            density_label = (
                "Sobrepoblada (>65) — desdoblar"
                if grp_size > 65
                else "Alta densidad (49 a 65)"
                if grp_size >= 49
                else "Óptimo internacional (26 a 48)"
                if grp_size >= 26
                else "Baja densidad (<26)"
            )
            sec_dict = {
                "section_id": sec_id,
                "course_code": c["course_code"],
                "course_name": c.get("course_name", c["course_code"]),
                "program_code": program_code,
                "modality": mod,
                "expected_enrollment": grp_size,
                "weekly_blocks": weekly_blocks,
                "cohort_key": f"{c.get('semester', f'{program_code}-S1')}-G{g + 1}",
                "knowledge_area": str(c.get("knowledge_area", "")),
                "credits": credits,
            }
            projected_sections.append(sec_dict)
            sec_meta_map[sec_id] = {
                "credits": credits,
                "class_minutes_week": class_minutes_week,
                "manual_tasks": manual_tasks,
                "sync_hours_week": sync_hours,
                "density_verdict": density_label,
            }

    # En modalidad virtual, Moodle permite salas simultáneas ilimitadas: aprovisionar salas virtuales adicionales
    # si la cantidad de grupos supera la capacidad de franjas de las salas virtuales ingresadas.
    working_rooms = list(eligible_rooms)
    total_blocks_needed = sum(int(s.get("weekly_blocks", 1)) for s in projected_sections)
    if mod == "virtual" and total_blocks_needed > len(working_rooms) * 14:
        rooms_needed = math.ceil(total_blocks_needed / 12)
        for r_idx in range(len(working_rooms) + 1, rooms_needed + 1):
            working_rooms.append({
                "room_id": f"SALA-V-{r_idx:02d}",
                "code": f"Sala Virtual {r_idx:02d}",
                "room_type": "sala_virtual",
                "capacity": max_group_size,
            })

    # 2) Optimizar con OR-Tools CP-SAT; si falta planta docente, calcular brechas exactas de contratación
    hiring_recommendations: list[dict[str, Any]] = []
    solved = solve_timetable(
        sections=projected_sections,
        rooms=working_rooms,
        instructors=instructors,
        max_seconds=max_seconds,
        max_group_size=max_group_size,
    )

    # Análisis de brechas: (a) si el solver dio infactible por falta de capacidad docente, agregar perfiles virtuales
    # por contratar (optimizando costo: Cátedra <= 10h, MT <= 14h, TC > 14h) y re-resolver;
    # (b) aunque sea factible, detectar docentes en sobrecarga (>100% uso) o baja afinidad de área (<60).
    working_instructors = list(instructors)
    if solved["status"] == "infactible" and projected_sections and working_rooms:
        areas_needed = sorted({s.get("knowledge_area") or "General" for s in projected_sections})
        total_groups = len(projected_sections)
        total_students_all = sum(int(s["expected_enrollment"]) for s in projected_sections)
        # Cada docente TC cubre hasta 10 bloques y 400 estudiantes/bloque; dimensionar vacantes suficientes
        extra_by_blocks = math.ceil(total_blocks_needed / 8)
        extra_by_students = math.ceil(total_students_all / 340)
        extra_needed = max(1, extra_by_blocks, extra_by_students)
        for idx in range(extra_needed):
            area = areas_needed[idx % len(areas_needed)]
            ded = "MT" if total_groups <= 6 else "TC"
            working_instructors.append({
                "instructor_id": f"VACANTE-2027-{idx + 1:02d}",
                "name": f"PERFIL POR CONTRATAR #{idx + 1} · {area}",
                "dedication": ded,
                "academic_level": "Magister",
                "specialty_area": area,
                "real_sector_years": 5,
                "academic_years": 3,
                "with_substantive_function": True,
                "hourly_cost_cop": 62000 if ded == "MT" else 68000,
                "_is_vacancy": True,
            })
        solved = solve_timetable(
            sections=projected_sections,
            rooms=working_rooms,
            instructors=working_instructors,
            max_seconds=max_seconds,
            max_group_size=max_group_size,
        )

    # Enriquecer cada asignación con minutos de clase y dictamen pedagógico de densidad
    for a in solved.get("assignments", []):
        sm = sec_meta_map.get(a["section_id"], {})
        a["credits"] = sm.get("credits", 3)
        a["class_minutes_week"] = sm.get("class_minutes_week", 135 if mod == "presencial" else 60)
        a["density_verdict"] = sm.get("density_verdict", "Óptimo internacional (26 a 48)")

    # 3) Consolidar carga por docente con Ingeniería de Tiempos (hora real 60 min y académica 45 min)
    inst_map = {str(i["instructor_id"]): i for i in working_instructors}
    inst_acc: dict[str, dict[str, Any]] = {}
    seen_sections_per_inst: dict[str, set[str]] = {}
    courses_per_inst: dict[str, list[str]] = {}

    for a in solved.get("assignments", []):
        iid = a["instructor_id"]
        meta = inst_map.get(iid, {})
        if iid not in inst_acc:
            ded = str(meta.get("dedication", "MT")).upper()
            ded = ded if ded in ("TC", "MT") else "catedra"
            rule = WORKLOAD_RULES[ded]
            with_sub = bool(meta.get("with_substantive_function", True))
            contract_h_week = rule["weekly_contract_hours"]
            include_friday = bool(meta.get("include_friday_meetings", True))
            res_h = float(meta["research_hours_week"]) if meta.get("research_hours_week") is not None else (
                round(contract_h_week * 0.25, 2) if with_sub and ded != "catedra" else 0.0
            )
            ext_h = float(meta["extension_hours_week"]) if meta.get("extension_hours_week") is not None else (
                round(contract_h_week * 0.10, 2) if with_sub and ded != "catedra" else 0.0
            )
            inst_acc[iid] = {
                "instructor_id": iid,
                "name": meta.get("name", iid),
                "dedication": ded,
                "specialty_area": meta.get("specialty_area", "General"),
                "academic_level": meta.get("academic_level", "Magister"),
                "real_sector_years": int(meta.get("real_sector_years", 3)),
                "academic_years": int(meta.get("academic_years", 2)),
                "contract_hours_week": contract_h_week,
                "groups_assigned": 0,
                "class_minutes_week": 0,
                "direct_hours_week": 0.0,
                "prep_hours_week": 0.0,
                "evaluation_hours_week": 0.0,
                "friday_hours_week": 1.0 if include_friday else 0.0,
                "research_hours_week": res_h,
                "extension_hours_week": ext_h,
                "total_real_hours_week": 0.0,
                "total_academic_hours_week": 0.0,
                "contract_usage_pct": 0.0,
                "balance_verdict": "",
                "students_block": 0,
                "avg_profile_match": [],
                "hourly_cost_cop": int(meta.get("hourly_cost_cop", 65000)),
                "semester_cost_cop": 0,
            }
            seen_sections_per_inst[iid] = set()

        inst_acc[iid]["avg_profile_match"].append(a["profile_match_score"])
        if a["section_id"] not in seen_sections_per_inst[iid]:
            seen_sections_per_inst[iid].add(a["section_id"])
            courses_per_inst.setdefault(iid, []).append(f"{a['section_id']} ({a['course_name']})")
            sm = sec_meta_map.get(a["section_id"], {})
            est = int(a["expected_enrollment"])
            tasks = int(sm.get("manual_tasks", 4))
            mins_week = int(sm.get("class_minutes_week", 135 if mod == "presencial" else 60))
            inst_acc[iid]["groups_assigned"] += 1
            inst_acc[iid]["students_block"] += est
            inst_acc[iid]["class_minutes_week"] += mins_week
            # Horas reales semanales de clase directa: Presencial = créditos*45/60; Virtual = sincrónico (1h)
            inst_acc[iid]["direct_hours_week"] += round(mins_week / 60.0, 2)
            # Preparación: 1.0 h real/sem por asignatura (según Hoja 1 Ingeniería de Tiempos)
            inst_acc[iid]["prep_hours_week"] += 1.0
            # Evaluación 100% entregas: (estudiantes * tareas * 5.26 min / 60) dividido en las semanas del momento
            eval_h_period = (est * tasks * MIN_POR_ENTREGA) / 60.0
            inst_acc[iid]["evaluation_hours_week"] += round(eval_h_period / max(1, period_weeks), 2)

    total_faculty_cost = 0
    instructor_summary: list[dict[str, Any]] = []
    for item in inst_acc.values():
        scores = item.pop("avg_profile_match")
        item["avg_profile_match"] = round(sum(scores) / max(1, len(scores)), 1)
        item["direct_hours_week"] = round(item["direct_hours_week"], 2)
        item["prep_hours_week"] = round(item["prep_hours_week"], 2)
        item["evaluation_hours_week"] = round(item["evaluation_hours_week"], 2)
        total_real_wk = round(
            item["direct_hours_week"]
            + item["prep_hours_week"]
            + item["evaluation_hours_week"]
            + item["friday_hours_week"]
            + item["research_hours_week"]
            + item["extension_hours_week"],
            2,
        )
        item["total_real_hours_week"] = total_real_wk
        item["total_academic_hours_week"] = round(total_real_wk * FACTOR_HORA_ACADEMICA, 2)
        usage = round((total_real_wk / max(1, item["contract_hours_week"])) * 100, 1)
        item["contract_usage_pct"] = usage
        item["balance_verdict"] = (
            "SOBRECARGA CONTRACTUAL (>100%)"
            if usage > 100.0
            else "BALANCEADO ÓPTIMO (75% a 100%)"
            if usage >= 75.0
            else "CON HOLGURA (<75%)"
        )
        # Costo semestral (16 semanas) sobre horas reales asignadas
        sem_cost = int(total_real_wk * 16 * item["hourly_cost_cop"])
        item["semester_cost_cop"] = sem_cost
        total_faculty_cost += sem_cost
        instructor_summary.append(item)

        # Generar recomendación explícita de contratación si es vacante nueva o si hay sobrecarga/baja afinidad
        is_vac = bool(inst_map.get(item["instructor_id"], {}).get("_is_vacancy", False))
        assigned_list = courses_per_inst.get(item["instructor_id"], [])
        if is_vac:
            hiring_recommendations.append({
                "motivo": "Déficit de capacidad docente para cubrir los grupos proyectados sin choques",
                "programa": program_code,
                "modalidad": mod,
                "perfil_requerido": f"Magíster o Especialista en {item['specialty_area']} (mín. 3 años sector real + 2 años academia)",
                "vinculacion_recomendada": "Tiempo Completo" if item["total_real_hours_week"] > 20 else ("Medio Tiempo" if item["total_real_hours_week"] > 10 else "Prestación de Servicios"),
                "asignaturas_a_asignar": assigned_list,
                "horas_semanales_reales": item["total_real_hours_week"],
                "costo_semestral_estimado_cop": sem_cost,
            })
        elif item["contract_usage_pct"] > 100.0:
            excess_h = round(item["total_real_hours_week"] - item["contract_hours_week"], 2)
            rec_vin = "Tiempo Completo" if excess_h > 20 else ("Medio Tiempo" if excess_h > 10 else "Prestación de Servicios")
            hiring_recommendations.append({
                "motivo": f"Sobrecarga contractual en {item['name']} ({item['contract_usage_pct']}% uso · exceso {excess_h} h/sem)",
                "programa": program_code,
                "modalidad": mod,
                "perfil_requerido": f"Magíster o Especialista en {item['specialty_area']} para descargar exceso de grupos",
                "vinculacion_recomendada": rec_vin,
                "asignaturas_a_asignar": assigned_list[-1:] if assigned_list else [],
                "horas_semanales_reales": excess_h,
                "costo_semestral_estimado_cop": int(excess_h * 16 * item["hourly_cost_cop"]),
            })
        elif item["avg_profile_match"] < 65.0:
            hiring_recommendations.append({
                "motivo": f"Baja afinidad disciplinar en {item['name']} ({item['avg_profile_match']}/100)",
                "programa": program_code,
                "modalidad": mod,
                "perfil_requerido": f"Especialista o Magíster específico del área del programa ({program_code})",
                "vinculacion_recomendada": "Prestación de Servicios" if item["direct_hours_week"] <= 10 else "Medio Tiempo",
                "asignaturas_a_asignar": assigned_list,
                "horas_semanales_reales": item["total_real_hours_week"],
                "costo_semestral_estimado_cop": sem_cost,
            })

    projected_revenue = total_unique_students_est * tuition_per_student_cop
    cost_ratio = round((total_faculty_cost / max(1, projected_revenue)) * 100, 2)
    avg_occ = round(
        sum(a["room_occupancy_pct"] for a in solved.get("assignments", []))
        / max(1, len(solved.get("assignments", []))),
        1,
    )
    fin_semaphore = "verde" if cost_ratio <= max_faculty_cost_ratio_pct else (
        "amarillo" if cost_ratio <= max_faculty_cost_ratio_pct + 10 else "rojo"
    )

    return {
        **solved,
        "projected_sections": projected_sections,
        "instructor_summary": instructor_summary,
        "hiring_recommendations": hiring_recommendations,
        "financial_summary": {
            "estimated_cohort_students": total_unique_students_est,
            "projected_revenue_cop": projected_revenue,
            "projected_faculty_cost_cop": total_faculty_cost,
            "net_academic_margin_cop": projected_revenue - total_faculty_cost,
            "faculty_cost_ratio_pct": cost_ratio,
            "max_faculty_cost_ratio_pct": max_faculty_cost_ratio_pct,
            "avg_room_occupancy_pct": avg_occ,
            "financial_semaphore": fin_semaphore,
            "recommendation": (
                "Oferta financieramente equilibrada y ajustada a aforo, ingeniería de tiempos y perfiles docentes."
                if fin_semaphore == "verde"
                else "El costo docente supera el techo financiero: considere consolidar grupos, ajustar franjas o combinar perfiles MT/Cátedra."
            ),
        },
    }


def _norm_ascii(s: str) -> str:
    import re as _re_na
    import unicodedata as _ud_na
    n = _ud_na.normalize("NFKD", s or "").encode("ascii", "ignore").decode("ascii").lower()
    return _re_na.sub(r"[^a-z0-9]+", " ", n).strip()


_SUBTOPIC_BOOSTS: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (("big data", "analitica", "ciencia de datos", "inteligencia artificial", "datos"), ("big data", "ciencia de datos", "data scientist", "analitica", "ia", "bi leader")),
    (("seguridad informatica", "ciberseguridad", "redes", "bases de datos", "base de datos"), ("seguridad informatica", "bases de datos", "bd", "sistemas", "software")),
    (("programacion", "algoritm", "software", "web", "movil", "requisitos"), ("desarrollador", "software", "sistemas", "bootcamp", "programacion")),
    (("laboral", "seguridad social", "riesgos laborales"), ("derecho del trabajo", "laboral", "seguridad social", "riesgos laborales", "sst")),
    (("administrativo", "constitucion", "estado", "publica", "derechos humanos"), ("derecho administrativo", "derechos humanos", "dd hh", "publica", "secretario general")),
    (("comercial", "empresarial", "tributaria", "contratacion"), ("derecho empresarial", "asesoria juridica de empresas", "comercial", "revisoria")),
    (("penal", "procesal", "forense", "criminal"), ("penal", "investigacion criminal", "forense", "inpec")),
    (("anatomia", "fisiologia", "ergonomia", "medicina", "primeros auxilios", "salud", "nutricion", "biolog"), ("fisioterap", "fonoaudiolog", "enfermer", "salud ocupacional", "clinico", "eps", "cruz roja")),
    (("psicosocial", "estres", "psicolog", "socioafectiv", "inclusion", "neuropsicolog", "familia"), ("psicolog", "psicosocial", "neuropsicolog", "psicopedagog", "inclusion")),
    (("quimica", "toxicolog", "ambiental", "saneamiento", "peligros quimicos", "higiene"), ("quimic", "ambiental", "higiene")),
    (("calculo", "algebra", "matematica", "geometria", "ecuaciones", "logica matematica"), ("matematic", "fisica")),
    (("estadistica", "probabilidad", "cuantitativ", "indicadores"), ("estadistica", "matematic", "data scientist", "ingenier")),
    (("economia", "microeconom", "macroeconom", "desarrollo economico", "entorno economico"), ("economia", "economista", "economicas")),
    (("mercadeo", "marketing", "e commerce", "ventas", "servicio", "mercados"), ("marketing", "mercadeo", "comercial")),
    (("contab", "presupuesto", "costos", "finanzas", "financiera", "revisoria", "evaluacion de proyectos"), ("contador", "financier", "finanzas", "revisoria", "banca")),
    (("logistica", "produccion", "operaciones", "calidad", "cadena de suministro", "distribucion", "procesos industriales"), ("industrial", "logistica", "calidad", "operaciones", "produccion")),
    (("ingles", "english", "lengua extranjera"), ("ingles", "lenguas")),
    (("investigacion", "metodologia", "proyecto de grado", "seminario", "etica", "filosofia", "catedra", "comunicacion", "expresion"), ("investigacion", "investigador", "doctor", "filosof", "periodismo", "educacion")),
    (("infantil", "preescolar", "nino", "ninez", "estimulacion", "ludic", "pedagog", "didactic", "curricul", "practica pedagogica"), ("infantil", "preescolar", "pedagog", "didactic", "normalista", "educacion")),
)

_DOMAIN_CV_KEYWORDS: dict[str, tuple[str, ...]] = {
    "idiomas_ingles": ("ingles", "lenguas", "idiomas"),
    "ciencias_basicas_matematicas": ("matematic", "fisica", "quimic", "estadistica", "ingenier"),
    "derecho_legislacion": ("abogad", "derecho", "juridic", "criminal", "dd hh", "seguridad social"),
    "contabilidad_finanzas": ("contador", "contadur", "financier", "finanzas", "revisoria", "banca"),
    "economia": ("economi", "economist", "economicas"),
    "mercadeo": ("mercadeo", "marketing", "comercial"),
    "administracion_gerencia": ("administrad", "administracion", "gerencia", "mba", "gestion empresarial", "proyectos", "calidad", "talento humano", "rectora", "director"),
    "sistemas_software_datos": ("sistemas", "software", "big data", "ciencia de datos", "data scientist", "informatica", "tic", "bd", "bi leader", "ia"),
    "ingenieria_industrial": ("industrial", "logistica", "operaciones", "calidad", "produccion"),
    "sst_salud_riesgos": ("sst", "seguridad y salud", "salud ocupacional", "riesgos", "hseq", "higiene", "fisioterap", "fonoaudiolog", "ambiental", "psicosocial", "defensa civil", "arl"),
    "educacion_pedagogia": ("educacion", "pedagog", "infantil", "preescolar", "didactic", "docencia", "licenciad", "psicopedagog", "neuropsicolog", "psicolog"),
    "investigacion_humanidades": ("investigacion", "investigador", "filosof", "humanidades", "doctor", "psicolog", "periodismo", "lengua castellana", "ondas", "par evaluador", "minciencias"),
}


def faculty_allows_modality(inst: dict[str, Any], course_modality: str) -> bool:
    """Regla DURA de modalidad: Virtual-only NO puede dictar Presencial; Presencial-only NO puede dictar Virtual."""
    if inst.get("_is_vacancy"):
        return True
    scope = str(inst.get("modality_scope") or "Virtual/ Presencial").lower()
    cm = (course_modality or "").lower().strip()
    if cm == "virtual":
        return "virtual" in scope
    return "presencial" in scope


# Pares (asignatura, docente) RECHAZADOS por coordinación tras revisión manual (filas amarillas): compatibilidad 0% permanente.
_REJECTED_PAIRS: tuple[tuple[str, str], ...] = (
    ("legislacion laboral", "diaz amaya"),
    ("metodos cuantitativos y cualitativos", "calvete"),
    ("pensamiento estrategico y prospectivo", "martinez sanchez"),
    ("pensamiento estrategico y prospectivo", "lopez carreno"),
    ("pensamiento estrategico y prospectivo", "polo amador"),
    ("electiva profesional ii", "martinez sanchez"),
    ("primeros auxilios e infancia", "castillo"),
    ("pensamiento logico y matematico", "calderon"),
    ("pensamiento matematico", "torres laverde"),
    ("psicologia del trabajo y riesgo psicosocial", "diaz amaya"),
    ("psicologia del trabajo y riesgo psicosocial", "franco rueda"),
    ("medicina del trabajo", "arroyave"),
    ("anatomia y fisiologia", "arroyave"),
    ("anatomia y fisiologia", "franco rueda"),
    ("estadisticas e indicadores en seguridad y salud", "porras"),
    ("estadisticas e indicadores en seguridad y salud", "calvete"),
    ("seguridad vial", "diaz amaya"),
    ("toxicologia ocupacional", "orduz"),
    ("ergonomia", "orduz"),
    ("nutricion y salud infantil", "herrera"),
    ("familia y educacion", "orduz"),
    ("familia y educacion", "rojas molina"),
    ("higiene y seguridad en el trabajo con infantes", "jaimes becerra"),
    ("higiene y seguridad en el trabajo con infantes", "franco rueda"),
    ("gestion y administracion escolar", "martinez sanchez"),
    ("gestion y administracion escolar", "garzon"),
    ("gestion y administracion escolar", "tobon"),
    ("gestion y administracion escolar", "caro arias"),
    ("derecho constitucional y laboral", "diaz amaya"),
    ("analisis y procesos industriales", "hernandez buitrago"),
    ("analisis y procesos industriales", "osma"),
    ("electrico", "alvarez anaya"),
    ("radiaciones", "rojas molina"),
    ("administracion y presupuesto en sst", "jaimes mesa"),
    ("vigilancia epidemiologica", "franco rueda"),
)

_SST_LICENSE_KEYS = ("seguridad y salud", "salud ocupacional", " sst", "sst ", "riesgos laborales", "hseq", "higiene y seguridad", "gerencia integral del riesgo")


def _load_review_constraints() -> dict[str, Any]:
    """Restricciones locales de la revisión de Vicerrectoría (archivo ignorado en Git: contiene nombres de docentes)."""
    import json as _json
    from pathlib import Path as _Path

    p = _Path(__file__).resolve().parent.parent / ".local_review_constraints.json"
    base: dict[str, Any] = {
        "rejected_exact": [],
        "only_courses": {},
        "boost_courses": {},
        "dedication_override": {},
        "blocked_course_keywords": {},
        "only_domains": {},
        "english_exempt": [],
    }
    if p.exists():
        try:
            base.update(_json.loads(p.read_text(encoding="utf-8")))
        except Exception:
            pass
    return base


_REVIEW = _load_review_constraints()


def _course_key(name: str) -> str:
    return _norm_ascii(str(name).split("[")[0])


def is_sst_licensed(inst: dict[str, Any]) -> bool:
    """Docente con título profesional o posgrado en SST / Salud Ocupacional (licencia SST)."""
    if inst.get("_is_vacancy"):
        return False
    txt = " " + _norm_ascii(f"{inst.get('pregrado','')} {inst.get('posgrado','')}") + " "
    return any(k in txt for k in _SST_LICENSE_KEYS)


def is_rejected_pair(course_name: str, inst_name: str) -> bool:
    cn = _norm_ascii(course_name)
    nn = _norm_ascii(inst_name)
    if any(ck in cn and ik in nn for ck, ik in _REJECTED_PAIRS):
        return True
    ck_exact = _course_key(course_name)
    return any(ck_exact == ck and ik in nn for ck, ik in _REVIEW["rejected_exact"])


def compute_detailed_compatibility_pct(
    course_name: str,
    course_area: str,
    course_modality: str,
    inst: dict[str, Any],
) -> int:
    """Compatibilidad porcentual (0% a 100%): Regla dura de modalidad + Pregrado (40%) + Posgrado (35%) + Experiencia/subtema (25%)."""
    if not faculty_allows_modality(inst, course_modality):
        return 0
    if inst.get("_is_vacancy"):
        return 100
    if is_rejected_pair(course_name, str(inst.get("name") or "")):
        return 0
    # Carga exclusiva por línea (comentarios Vicerrectoría): solo inglés / solo prácticas
    _nn = _norm_ascii(str(inst.get("name") or ""))
    _cn0 = _norm_ascii(course_name)
    for _ik, _cfg in _REVIEW.get("blocked_course_keywords", {}).items():
        if _ik in _nn and any(k in _cn0 for k in _cfg.get("keys", [])):
            return 0
    for _ik, _cfg in _REVIEW["only_courses"].items():
        if _ik in _nn:
            return int(_cfg.get("score", 90)) if any(k in _cn0 for k in _cfg.get("keys", [])) else 0
    c_domain, _ = classify_course_domain(course_name, course_area)
    for _ik, _cfg in _REVIEW.get("only_domains", {}).items():
        if _ik in _nn:
            _allowed_d = set(_cfg.get("domains", []))
            _allowed_k = _cfg.get("course_keys", [])
            if c_domain not in _allowed_d and not any(k in _cn0 for k in _allowed_k):
                return 0
    for _ik, _cfg in _REVIEW["boost_courses"].items():
        if _ik in _nn and any(k in _cn0 for k in _cfg.get("keys", [])):
            if c_domain in set(inst.get("primary_domains") or []) | set(inst.get("secondary_domains") or []) | set(inst.get("allowed_domains") or []):
                return 100
    prim = set(inst.get("primary_domains") or inst.get("allowed_domains") or [])
    sec = set(inst.get("secondary_domains") or [])
    if c_domain not in prim and c_domain not in sec:
        return 0

    pre_n = _norm_ascii(str(inst.get("pregrado") or inst.get("academic_title") or ""))
    pos_n = _norm_ascii(str(inst.get("posgrado") or inst.get("academic_title") or ""))
    exp_n = _norm_ascii(str(inst.get("experiencia") or ""))
    all_cv = f"{pre_n} {pos_n} {exp_n}"
    c_n = _norm_ascii(course_name)
    kws = _DOMAIN_CV_KEYWORDS.get(c_domain, ())
    pre_hit = any(k in pre_n for k in kws)
    pos_hit = any(k in pos_n for k in kws)
    exp_hit = any(k in exp_n for k in kws)

    subtopic_match = any(
        any(ck in c_n for ck in c_keys) and any(vk in all_cv for vk in cv_keys)
        for c_keys, cv_keys in _SUBTOPIC_BOOSTS
    )

    # Reglas ESTRICTAS clínicas y psicosociales (aplican a cualquier dominio del docente)
    if any(k in c_n for k in ("anatomia", "fisiologia", "medicina del trabajo", "primeros auxilios", "nutricion")):
        return 100 if any(k in pre_n for k in ("fisioterap", "fonoaudiolog", "medic", "enfermer")) else 0
    if "ergonomia" in c_n:
        if any(k in pre_n for k in ("fisioterap",)):
            return 100
        if "industrial" in pre_n and is_sst_licensed(inst):
            return 90
        return 0
    if any(k in c_n for k in ("psicosocial", "estres", "habitos de vida")):
        return 100 if "psicolog" in pre_n else 0

    if c_domain in prim:
        # Reglas duras de sub-especialidad clínica/química/psicosocial/matemática:
        # 1) Toxicología / Peligros Químicos / Riesgo Químico / Química Básica:
        # 100% prioritario exclusivo para Químico (Sergio Jaimes); 85% respaldo SST/Ambiental; 0% para Psicólogos/Economistas/Abogados/Matemáticos puros
        if any(k in c_n for k in ("toxicolog", "peligros quimicos", "riesgo quimico", "quimica", "radiacion")):
            if "quimic" in pre_n:
                return 100
            if any(k in pre_n for k in ("psicolog", "abogad", "econom", "matematic", "administrad", "contador", "filosof", "sistemas")):
                return 0
            if any(k in (pre_n + " " + pos_n) for k in ("ambiental", "sst", "salud ocupacional", "riesgos laborales", "higiene")):
                return 85
            return 0
        # 2) Riesgo Psicosocial / Manejo del Estrés: 100% prioritario para Psicólogos
        if any(k in c_n for k in ("psicosocial", "estres", "habitos de vida")):
            if "psicolog" in pre_n:
                return 100
        # 3) Anatomía / Fisiología / Ergonomía / Medicina del Trabajo: 100% prioritario para Salud (Fisioterapeuta / Fonoaudiólogo)
        if any(k in c_n for k in ("anatomia", "fisiologia", "ergonomia", "medicina del trabajo", "primeros auxilios")):
            if any(k in pre_n for k in ("fisioterap", "fonoaudiolog", "medic", "enfermer")):
                return 100
        # 3b) Riesgo Eléctrico - RETIE / Mecánico / Alturas / Minero: prohibido para Fonoaudiólogos, Psicólogos, Abogados y Fisioterapeutas sin ingeniería/higiene industrial
        if any(k in c_n for k in ("electrico", "retie", "riesgo mecanico", "peligros mecanicos", "sector minero")):
            if any(k in pre_n for k in ("fonoaudiolog", "psicolog", "abogad", "fisioterap", "filosof", "licenciad", "contador", "econom")):
                return 0
            if any(k in (pre_n + " " + pos_n) for k in ("ingenier", "higiene y seguridad industrial", "seguridad industrial", "profesional en sst", "riesgos laborales")):
                return 95
            return 0
        # 4) Cálculo / Matemáticas / Álgebra / Estadística: 100% prioritario para Lic. Matemáticas / Matemática / Física; Químico baja a 80% para reservarlo a Química/Toxicología
        if any(k in c_n for k in ("calculo", "matematica", "algebra", "estadistica")):
            if any(k in pre_n for k in ("matematic", "fisica")):
                return 100
            if "quimic" in pre_n:
                return 80

        score = 40 if pre_hit else 28
        if pos_hit:
            score += 35
        elif any(k in pos_n for k in ("maestria", "mg ", "mba", "master", "doctor")):
            score += 27
        elif any(k in pos_n for k in ("esp ", "especial")):
            score += 22
        else:
            score += 15
        score += 25 if (subtopic_match and exp_hit) else (20 if (subtopic_match or exp_hit) else 15)
        return min(100, max(75, int(round(score / 5.0) * 5)))

    # Dominio secundario
    score = 45 + (15 if pre_hit else 0) + (15 if pos_hit else 0) + (10 if exp_hit else 0) + (10 if subtopic_match else 0)
    return min(85, max(55, int(round(score / 5.0) * 5)))


def project_consolidated_offer_2027(
    programs_spec: list[dict[str, Any]],
    rooms: list[dict[str, Any]],
    instructors: list[dict[str, Any]],
    max_group_size: int = 70,
    period_weeks: int = 8,
    academic_only_mode: bool = False,
) -> dict[str, Any]:
    """Proyecta TODA la oferta institucional 2027-1 de forma global garantizando 0 cruces de salón, docente y cohorte."""
    import math

    t0 = time.perf_counter()
    FACTOR_HORA_ACADEMICA = 60.0 / 45.0
    MIN_POR_ENTREGA = 5.26

    # Expandir salas virtuales suficientes para cubrir concurrencia virtual global (Moodle ilimitado)
    all_rooms = [dict(r) for r in rooms]
    virt_count = sum(1 for r in all_rooms if str(r.get("room_type", "")).lower() == "sala_virtual")
    for v_i in range(virt_count + 1, 35):
        all_rooms.append({
            "room_id": f"SALA-V-{v_i:02d}",
            "code": f"Sala Virtual Moodle {v_i:02d}",
            "campus": "Campus Virtual",
            "room_type": "sala_virtual",
            "capacity": max_group_size,
        })

    phys_rooms = [r for r in all_rooms if str(r.get("room_type", "")).lower() != "sala_virtual"]
    virt_rooms = [r for r in all_rooms if str(r.get("room_type", "")).lower() == "sala_virtual"]
    max_phys_cap = min(max_group_size, max((int(r["capacity"]) for r in phys_rooms), default=40))

    # Fusión inteligente de asignaturas transversales comunes entre programas de la misma modalidad y jornada
    # (ej. Inglés I, Cátedra de la Paz, Expresión Oral, Matemáticas Básicas, Estadística) respetando aforo (<=40 Presencial / <=70 Virtual)
    TRANSVERSAL_KEYS = (
        ("ingles i", "Inglés I"),
        ("ingles ii", "Inglés II"),
        ("ingles iii", "Inglés III"),
        ("ingles iv", "Inglés IV"),
        ("ingles v", "Inglés V"),
        ("ingles vi", "Inglés VI"),
        ("catedra de la paz", "Cátedra de la Paz y Resolución de Conflictos"),
        ("constitucion y democracia", "Constitución y Democracia"),
        ("expresion oral", "Comunicación y Expresión Oral y Escrita"),
        ("comunicacion oral", "Comunicación y Expresión Oral y Escrita"),
        ("metodologia de la investigacion", "Metodología de la Investigación"),
        ("competencias investigativas", "Competencias Investigativas"),
        ("matematicas basicas", "Matemáticas Básicas"),
        ("calculo diferencial", "Cálculo Diferencial"),
        ("algebra lineal", "Álgebra Lineal"),
        ("estadistica descriptiva", "Estadística Descriptiva"),
        ("estadistica inferencial", "Estadística Inferencial"),
        ("etica profesional", "Ética Profesional y Deontología"),
    )

    def _transversal_canonical(name: str) -> str | None:
        import re as _re
        import unicodedata
        raw = (name or "").strip()
        n = unicodedata.normalize("NFKD", raw).encode("ascii", "ignore").decode("ascii").lower()
        n = _re.sub(r"[^a-z0-9]+", " ", n).strip()
        if not n or len(n) < 5:
            return None
        for key, label in TRANSVERSAL_KEYS:
            if n == key or n.startswith(key + " "):
                return label
        # Permitir fusión interprograma de cualquier asignatura equivalente con el mismo nombre exacto
        # (ej. Fundamentos de Programación, Inteligencia Artificial, Costos y Presupuestos, Derecho Administrativo)
        # excluyendo asignaturas genéricas propias de cada malla (electivas, prácticas, proyectos, seminarios)
        if any(excl in n for excl in ("electiva", "practica", "proyecto", "seminario", "opcion de grado", "trabajo de grado")):
            return None
        return raw

    # Construir lista global de secciones activas (fusionando transversales comunes dentro de la misma modalidad+jornada+momento)
    raw_sections: list[dict[str, Any]] = []
    for ps in programs_spec:
        p_code = ps["program_code"]
        p_name = ps["program_name"]
        mod = ps["modality"].lower().strip()
        forced_jornada = "Nocturna" if mod == "virtual" else str(ps.get("jornada") or "Nocturna").strip()
        if forced_jornada not in ("Diurna", "Nocturna"):
            forced_jornada = "Nocturna"
        cap_lim = max_group_size if mod == "virtual" else max_phys_cap

        courses_by_sem: dict[str, list[dict[str, Any]]] = {}
        for c in ps.get("courses", []):
            if int(c.get("projected_students", 0)) <= 0:
                continue
            sem_key = str(c.get("semester", "S1"))
            courses_by_sem.setdefault(sem_key, []).append(c)

        for sem_key, sem_courses in courses_by_sem.items():
            m1_mins, m2_mins = 0, 0
            for c_idx, c in enumerate(sem_courses):
                demand = int(c.get("projected_students", 0))
                credits = max(1, int(c.get("credits", 3)))
                if mod == "presencial":
                    session_durs = _presencial_8w_session_durations(credits)
                    class_mins = sum(session_durs)
                    weekly_blocks = len(session_durs)
                else:
                    session_durs = [60]
                    class_mins, weekly_blocks = 60, 1

                if c.get("momento") in (1, 2):
                    momento = int(c["momento"])
                else:
                    momento = 1 if m1_mins <= m2_mins else 2
                if momento == 1:
                    m1_mins += class_mins
                else:
                    m2_mins += class_mins
                momento_label = "Momento 1 (Sem 1–8)" if momento == 1 else "Momento 2 (Sem 9–16)"
                c_domain, req_profile = classify_course_domain(c["course_name"], str(c.get("knowledge_area", "")))
                raw_sections.append({
                    "program_code": p_code,
                    "program_name": p_name,
                    "modality": mod,
                    "forced_jornada": forced_jornada,
                    "semester": sem_key,
                    "momento": momento,
                    "momento_label": momento_label,
                    "course_code": c["course_code"],
                    "course_name": c["course_name"],
                    "transversal_key": _transversal_canonical(c["course_name"]),
                    "knowledge_area": str(c.get("knowledge_area", "General")),
                    "course_domain": c_domain,
                    "required_profile": req_profile,
                    "credits": credits,
                    "class_minutes_week": class_mins,
                    "session_durations": session_durs,
                    "session_minutes": max(session_durs),
                    "weekly_blocks": weekly_blocks,
                    "demand": demand,
                    "cap_lim": cap_lim,
                })

    # Agrupar asignaturas equivalentes interprograma (misma modalidad + jornada + créditos) hasta el tope del salón.
    # Si hay asignaturas idénticas repartidas entre M1 y M2 cuya suma cabe en menos grupos, se alinea su momento para ahorrar docentes.
    all_sections: list[dict[str, Any]] = []
    trans_buckets: dict[tuple, list[dict[str, Any]]] = {}
    for rs in raw_sections:
        tk = rs["transversal_key"]
        if tk and rs["demand"] < rs["cap_lim"]:
            # Normalizar clave de agrupación en minúsculas sin tildes
            import re as _re2
            import unicodedata as _ud2
            tk_norm = _re2.sub(
                r"[^a-z0-9]+", " ",
                _ud2.normalize("NFKD", tk).encode("ascii", "ignore").decode("ascii").lower(),
            ).strip()
            bkey = (rs["modality"], rs["forced_jornada"], tk_norm, rs["credits"])
            trans_buckets.setdefault(bkey, []).append(rs)
        else:
            num_groups = math.ceil(rs["demand"] / rs["cap_lim"])
            base_sz = rs["demand"] // num_groups
            rem = rs["demand"] % num_groups
            for g in range(num_groups):
                grp_sz = base_sz + (1 if g < rem else 0)
                ck = f"M{rs['momento']}-{rs['forced_jornada']}-{rs['program_code']}-{rs['semester']}-G{g + 1}"
                all_sections.append({
                    **rs,
                    "section_id": f"{rs['course_code']}-G{g + 1}",
                    "cohort_key": ck,
                    "cohort_keys": [ck],
                    "expected_enrollment": grp_sz,
                })

    # Empacar cada cubeta equivalente en el mínimo número de grupos compartidos (ahorro directo de docentes y salones)
    for (mod, jor, _tk_norm, cr), items in trans_buckets.items():
        if len(items) == 1:
            rep = items[0]
            mom = rep["momento"]
            ck = f"M{mom}-{jor}-{rep['program_code']}-{rep['semester']}-G1"
            all_sections.append({
                **rep,
                "section_id": f"{rep['course_code']}-G1",
                "cohort_key": ck,
                "cohort_keys": [ck],
                "expected_enrollment": rep["demand"],
            })
            continue

        # Empacar usando First-Fit Decreasing; si alinear M1/M2 reduce el número total de grupos, alinear al momento de mayor demanda
        items.sort(key=lambda x: -x["demand"])
        cap_lim = items[0]["cap_lim"]
        bins: list[list[dict[str, Any]]] = []
        for it in items:
            placed_bin = False
            # Primero intentar bin del mismo momento; si no, cualquier bin con cupo (para evitar abrir grupo aparte en otro momento)
            same_mom_bins = [bn for bn in bins if bn[0]["momento"] == it["momento"]]
            other_bins = [bn for bn in bins if bn[0]["momento"] != it["momento"]]
            for bn in same_mom_bins + other_bins:
                if sum(x["demand"] for x in bn) + it["demand"] <= cap_lim:
                    bn.append(it)
                    placed_bin = True
                    break
            if not placed_bin:
                bins.append([it])

        for b_idx, bn in enumerate(bins, 1):
            rep = bn[0]
            mom = rep["momento"]
            mom_label = "Momento 1 (Sem 1–8)" if mom == 1 else "Momento 2 (Sem 9–16)"
            tk_label = rep["transversal_key"] or rep["course_name"]
            tot_est = sum(x["demand"] for x in bn)
            if len(bn) == 1:
                ck = f"M{mom}-{jor}-{rep['program_code']}-{rep['semester']}-G1"
                all_sections.append({
                    **rep,
                    "momento": mom,
                    "momento_label": mom_label,
                    "section_id": f"{rep['course_code']}-G1",
                    "cohort_key": ck,
                    "cohort_keys": [ck],
                    "expected_enrollment": tot_est,
                })
            else:
                progs_joined = " + ".join(sorted({x["program_code"] for x in bn}))
                sems_joined = "/".join(sorted({x["semester"] for x in bn}))
                cks = [f"M{mom}-{jor}-{x['program_code']}-{x['semester']}-G1" for x in bn]
                all_sections.append({
                    **rep,
                    "momento": mom,
                    "momento_label": mom_label,
                    "program_code": f"TRANSV ({progs_joined})",
                    "program_name": f"Transversal Compartida · {progs_joined}",
                    "semester": sems_joined,
                    "section_id": f"TRV-{rep['course_code']}-G{b_idx}",
                    "course_name": f"{tk_label} [Integrado: {progs_joined}]",
                    "cohort_key": cks[0],
                    "cohort_keys": cks,
                    "expected_enrollment": tot_est,
                })

    # Ordenar secciones: Momento 1 y luego Momento 2; presenciales primero (salones físicos finitos), luego mayor duración y demanda
    all_sections.sort(
        key=lambda s: (s["momento"], 0 if s["modality"] == "presencial" else 1, -s["session_minutes"], -s["expected_enrollment"], s["program_code"], s["semester"], s["course_code"])
    )

    # Estado global de docentes POR MOMENTO y seguimiento EXACTO por intervalo [start_min, end_min)
    working_insts = []
    for i in instructors:
        copy_i = dict(i, _is_vacancy=False)
        precomputed_doms = i.get("allowed_domains")
        if precomputed_doms and isinstance(precomputed_doms, (list, set, tuple)):
            copy_i["allowed_domains"] = set(precomputed_doms)
        else:
            copy_i["allowed_domains"] = classify_faculty_domains(
                str(i.get("academic_title") or i.get("name") or ""),
                str(i.get("assigned_program") or ""),
                str(i.get("specialty_area") or ""),
            )
        prim_doms = i.get("primary_domains")
        sec_doms = i.get("secondary_domains")
        if prim_doms and isinstance(prim_doms, (list, set, tuple)):
            copy_i["primary_domains"] = set(prim_doms)
            copy_i["secondary_domains"] = set(sec_doms or [])
        else:
            copy_i["primary_domains"] = set(copy_i["allowed_domains"])
            copy_i["secondary_domains"] = set()
        copy_i["_sst_licensed"] = is_sst_licensed(i)
        working_insts.append(copy_i)
    inst_total_real_h: dict[tuple[str, int], float] = {}  # Horas REALES (60 min) totales en el momento (fijas + clase + prep + eval)
    inst_students_used: dict[tuple[str, int], int] = {}
    room_intervals: dict[tuple[int, str, int], list[tuple[int, int]]] = {}    # (mom, room_id, day) -> [(s, e)]
    inst_intervals: dict[tuple[int, str, int], list[tuple[int, int]]] = {}    # (mom, inst_id, day) -> [(s, e)]
    cohort_intervals: dict[tuple[int, str, int], list[tuple[int, int]]] = {}  # (mom, cohort_key, day) -> [(s, e)]
    vac_counter = 0

    def has_overlap(intervals_dict: dict[tuple[int, str, int], list[tuple[int, int]]], key: tuple[int, str, int], s_m: int, e_m: int) -> bool:
        return any(_intervals_overlap(s_m, e_m, os_, oe_) for os_, oe_ in intervals_dict.get(key, ()))

    def inst_fixed_and_cap(inst: dict[str, Any]) -> tuple[float, float, int, int]:
        """Retorna (horas_fijas_sem, tope_duro_horas_reales_60min, max_est_momento, max_est_semestre).
        Premisa institucional estricta: MT <= 20.0 h (60 min), TC <= 40.0 h (60 min), Cátedra <= 10.0 h (60 min).
        En `academic_only_mode=True` se excluyen tiempos de Investigación (25%) y Proyección Social (10%).
        """
        ded = str(inst.get("dedication", "MT")).upper()
        ded = ded if ded in ("TC", "MT") else "catedra"
        rule = WORKLOAD_RULES[ded]
        hard_cap_h = float(rule["weekly_contract_hours"])  # 40.0 TC, 20.0 MT, 10.0 Cátedra
        with_sub = False if academic_only_mode else bool(inst.get("with_substantive_function", True))
        friday_h = 1.0
        res_h = round(hard_cap_h * 0.25, 2) if with_sub and ded != "catedra" else 0.0
        ext_h = round(hard_cap_h * 0.10, 2) if with_sub and ded != "catedra" else 0.0
        fixed_h = friday_h + res_h + ext_h
        return fixed_h, hard_cap_h, int(rule["max_students_block"]), int(rule["max_students_semester"])

    def section_total_real_hours(sec: dict[str, Any]) -> float:
        """Horas reales (60 min) semanales que consume una sección: clase directa + 1h preparación (+ evaluación si no es solo académica)."""
        direct_h = sec["class_minutes_week"] / 60.0
        prep_h = 1.0
        eval_h = 0.0 if academic_only_mode else (sec["expected_enrollment"] * 4 * MIN_POR_ENTREGA) / 60.0 / max(1, period_weeks)
        return direct_h + prep_h + eval_h

    def find_or_create_instructor(sec: dict[str, Any]) -> dict[str, Any]:
        nonlocal vac_counter
        req_domain = sec["course_domain"]
        sec_mod = sec["modality"].lower()
        mom = int(sec["momento"])
        sec_tot_h = section_total_real_hours(sec)
        candidates: list[tuple[int, float, dict[str, Any]]] = []
        for inst in working_insts:
            iid = inst["instructor_id"]
            # REGLA DURA DE PERFIL SYLLABUS: jamás asignar un docente cuyo título NO habilite el dominio de la asignatura
            if req_domain not in inst.get("allowed_domains", set()):
                continue
            fixed_h, hard_cap_h, max_st_mom, max_st_sem = inst_fixed_and_cap(inst)
            cur_h = inst_total_real_h.get((iid, mom), fixed_h)
            cur_st_mom = inst_students_used.get((iid, mom), 0)
            cur_st_sem = inst_students_used.get((iid, 1), 0) + inst_students_used.get((iid, 2), 0)
            # TOPE DURO CONTRACTUAL (60 min): MT <= 20.0 h/sem, TC <= 40.0 h/sem (incluyendo clase + prep + eval + inv + ext + viernes)
            if cur_h + sec_tot_h > hard_cap_h + 1e-6:
                continue
            if cur_st_mom + sec["expected_enrollment"] > max_st_mom:
                continue
            if cur_st_sem + sec["expected_enrollment"] > max_st_sem:
                continue
            m_scope = str(inst.get("modality_scope", "Virtual/Presencial")).lower()
            mod_pen = 0 if (sec_mod in m_scope or "virtual/presencial" in m_scope or "presencial/ virtual" in m_scope) else 1
            vac_pen = 2 if inst.get("_is_vacancy") else 0
            candidates.append((vac_pen + mod_pen, cur_h, inst))

        if candidates:
            candidates.sort(key=lambda x: (x[0], x[1], x[2]["instructor_id"]))
            return candidates[0][2]

        # Abrir nueva vacante con el PERFIL DISCIPLINAR EXACTO del syllabus
        vac_counter += 1
        vid = f"VACANTE-2027-{vac_counter:02d}"
        req_label = sec["required_profile"]
        new_vac = {
            "instructor_id": vid,
            "name": f"PERFIL POR CONTRATAR #{vac_counter:02d} · {req_label}",
            "academic_title": req_label,
            "dedication": "TC",
            "academic_level": "Magister",
            "specialty_area": req_label,
            "allowed_domains": {req_domain},
            "modality_scope": "Virtual/Presencial",
            "real_sector_years": 5,
            "academic_years": 3,
            "with_substantive_function": True,
            "hourly_cost_cop": 68000,
            "_is_vacancy": True,
        }
        working_insts.append(new_vac)
        return new_vac

    assignments: list[dict[str, Any]] = []
    courses_per_inst: dict[str, list[str]] = {}
    programs_per_inst: dict[str, set[str]] = {}

    # Prioridad disciplinar por escasez de especialistas en planta:
    # Asignar primero Economía, Matemáticas, Inglés, Contaduría, Mercadeo, Sistemas y Derecho
    # para que los especialistas puros (ej. Lic. Matemáticas, Economista UIS, Data Scientist) queden en su núcleo.
    DOMAIN_SCARCITY_RANK: dict[str, int] = {
        "economia": 0,
        "ciencias_basicas_matematicas": 1,
        "idiomas_ingles": 2,
        "contabilidad_finanzas": 3,
        "mercadeo": 4,
        "sistemas_software_datos": 5,
        "derecho_legislacion": 6,
        "ingenieria_industrial": 7,
        "investigacion_humanidades": 8,
        "administracion_gerencia": 9,
        "sst_salud_riesgos": 10,
        "educacion_pedagogia": 11,
    }

    def _sst_adj(inst: dict[str, Any], sec: dict[str, Any]) -> int:
        """Prioridad SST: licenciados SST primero en programas SST; fuera de SST quedan de último (antes de abrir vacante)."""
        in_sst = "SST" in str(sec["program_code"]).upper()
        lic = bool(inst.get("_sst_licensed"))
        if in_sst:
            return -1 if lic else 6
        return 8 if lic else 0

    def _subspecialty_priority(sec: dict[str, Any]) -> int:
        cn = _norm_ascii(sec["course_name"])
        if any(k in cn for k in ("toxicolog", "peligros quimicos", "riesgo quimico", "quimica")):
            return 0  # Químico (Sergio Jaimes) reclama primero Química / Toxicología / Riesgo Químico
        if any(k in cn for k in ("psicosocial", "estres", "anatomia", "fisiologia", "ergonomia", "medicina del trabajo")):
            return 1  # Psicóloga (Luisa Cadena) y Fisioterapeutas/Fonoaudiólogos reclaman primero su núcleo
        return 2

    # Empaque óptimo con BLOQUEO ESTRICTO DE MISMA JORNADA POR COHORTE y BALANCE SIMÉTRICO M1/M2:
    # Presenciales primero (salones físicos finitos), luego sub-especialidades críticas (Química/Toxicología/Psicosocial/Anatomía),
    # luego dominios escasos (especialistas puros primero) e intercalando M1/M2.
    all_sections.sort(
        key=lambda s: (
            0 if "SST" in str(s["program_code"]).upper() else 1,  # Programas SST primero: los profesionales con licencia SST se llenan allí por prioridad
            0 if s["modality"] == "presencial" else 1,
            _subspecialty_priority(s),
            DOMAIN_SCARCITY_RANK.get(s["course_domain"], 9),
            -s["weekly_blocks"],
            -s["expected_enrollment"],
            s["program_code"],
            s["semester"],
            s["momento"],
            s["course_code"],
        )
    )

    # Asignar cada sección verificando SIMULTÁNEAMENTE:
    # (1) perfil disciplinar del docente, (2) tope 20h MT / 40h TC, (3) disponibilidad REAL del docente, cohorte y salón en la MISMA JORNADA (Nocturna o Diurna)
    cohort_jornada: dict[str, str] = {}

    def try_place_section_with_instructor(
        sec: dict[str, Any],
        inst: dict[str, Any],
        target_jornada: str,
        elig_rooms: list[dict[str, Any]],
    ) -> list[tuple[int, int, str, str, str, dict[str, Any]]] | None:
        """Intenta ubicar TODAS las sesiones de `sec` con `inst` estrictamente en `target_jornada` (L-V, días distintos)."""
        iid = inst["instructor_id"]
        mom = int(sec["momento"])
        chosen: list[tuple[int, int, str, str, str, dict[str, Any]]] = []
        temp_days: set[int] = set()
        # Para 3 cr [180, 90], si colocamos 180 min en L-J y 90 min en el 5to día (Viernes 18:30-20:00 o 20:00-21:30),
        # preferir días menos cargados para 180 min y Viernes/días con hueco de 90 min para 90 min.
        # Rotar el orden de días según el semestre de la cohorte (S1->L, S2->Ma, S3->Mi, S4->Ju, S5->Vi...)
        # Evita que TODOS los semestres llenen L-J y dejen exactamente el Viernes para Inglés/Economía (ahorra 3+ vacantes)
        import re as _re_sem
        _sm_match = _re_sem.search(r"S(\d+)", str(sec.get("cohort_key", "")))
        _day_offset = (int(_sm_match.group(1)) - 1) % 5 if _sm_match else 0

        for b_idx, dur_min in enumerate(sec["session_durations"]):
            all_cand = [sl for sl in _slots_for_duration(dur_min, sec["modality"]) if sl[3] == target_jornada]
            if _day_offset:
                all_cand.sort(key=lambda sl: (sl[1], (sl[0] - 1 - _day_offset) % 5))
            if sec["modality"] == "presencial" and dur_min <= 90:
                # Preferir agrupar sesiones de 90 min en días que ya tengan un bloque de 90 min en la misma cohorte (empaque perfecto en 5 noches)
                all_cand.sort(
                    key=lambda sl: (
                        0 if any((oe - os_) <= 95 for os_, oe in cohort_intervals.get((mom, sec["cohort_key"], sl[0]), ())) else 1,
                        -sl[0],  # preferir Viernes (5) hacia atrás para dejar Lunes-Jueves libres para 180 min
                        sl[1],
                    )
                )
            if sec["weekly_blocks"] > 1 and temp_days:
                # Regla pedagógica PEI (aprendizaje espaciado / trabajo autónomo entre sesiones):
                # Priorizar siempre días NO consecutivos (abs(d - prev) >= 2: ej. Lunes-Miércoles, Martes-Jueves, Miércoles-Viernes)
                all_cand.sort(
                    key=lambda sl: (
                        0 if all(abs(sl[0] - pd) >= 2 for pd in temp_days) else 1,
                        0 if any(abs(sl[0] - pd) == 2 for pd in temp_days) else 1,  # ideal: 1 día intermedio exacto (L-Mi, Ma-Ju, Mi-Vi)
                        sl[0],
                        sl[1],
                    )
                )
            placed_this = None
            for day, start_t, end_t, jornada in all_cand:
                s_m, e_m = _hhmm_to_min(start_t), _hhmm_to_min(end_t)
                if sec["weekly_blocks"] > 1 and day in temp_days:
                    continue
                if has_overlap(inst_intervals, (mom, iid, day), s_m, e_m):
                    continue
                sec_cks = sec.get("cohort_keys") or [sec["cohort_key"]]
                if any(has_overlap(cohort_intervals, (mom, ck_i, day), s_m, e_m) for ck_i in sec_cks):
                    continue
                chosen_rm = None
                for rm in elig_rooms:
                    if not has_overlap(room_intervals, (mom, rm["room_id"], day), s_m, e_m):
                        chosen_rm = rm
                        break
                if chosen_rm is None:
                    continue
                placed_this = (b_idx + 1, day, start_t, end_t, jornada, chosen_rm)
                temp_days.add(day)
                break
            if placed_this is None:
                return None
            chosen.append(placed_this)
        return chosen

    for sec in all_sections:
        mom = int(sec["momento"])
        req_domain = sec["course_domain"]
        sec_mod = sec["modality"].lower()
        sec_tot_h = section_total_real_hours(sec)
        elig_rooms = virt_rooms if sec["modality"] == "virtual" else [
            r for r in phys_rooms if int(r["capacity"]) >= sec["expected_enrollment"]
        ]
        elig_rooms.sort(key=lambda r: (int(r["capacity"]) - sec["expected_enrollment"], r["room_id"]))

        # Jornada obligatoria definida por proyección oficial (Virtual = siempre Nocturna; Presencial = Diurna o Nocturna exacta)
        locked_jor = sec.get("forced_jornada") or cohort_jornada.get(sec["cohort_key"])
        jornadas_to_try = [locked_jor] if locked_jor else ["Nocturna", "Diurna"]

        # Construir lista ordenada de docentes elegibles por MATRIZ PORCENTUAL DE COMPATIBILIDAD (0-100%) + REGLA DURA DE MODALIDAD:
        # Si el docente no está autorizado para `sec_mod` (ej. Virtual-only en Presencial), compat_pct = 0% y queda descartado.
        eligible_insts: list[tuple[int, int, int, float, dict[str, Any]]] = []
        for inst in working_insts:
            if req_domain not in inst.get("allowed_domains", set()):
                continue
            if not faculty_allows_modality(inst, sec_mod):
                continue
            compat_pct = compute_detailed_compatibility_pct(sec["course_name"], sec["knowledge_area"], sec_mod, inst)
            # Regla DURA de calidad académica: jamás asignar docentes con compatibilidad < 80% (evita cruces absurdos de perfil)
            if compat_pct < 80:
                continue
            iid = inst["instructor_id"]
            fixed_h, hard_cap_h, max_st_mom, max_st_sem = inst_fixed_and_cap(inst)
            cur_h = inst_total_real_h.get((iid, mom), fixed_h)
            cur_st_mom = inst_students_used.get((iid, mom), 0)
            cur_st_sem = inst_students_used.get((iid, 1), 0) + inst_students_used.get((iid, 2), 0)
            if cur_h + sec_tot_h > hard_cap_h + 1e-6:
                continue
            if cur_st_mom + sec["expected_enrollment"] > max_st_mom:
                continue
            if cur_st_sem + sec["expected_enrollment"] > max_st_sem:
                continue
            is_primary = req_domain in inst.get("primary_domains", inst.get("allowed_domains", set()))
            specificity = len(inst.get("primary_domains", inst.get("allowed_domains", set())))
            sst_adj = _sst_adj(inst, sec)
            if inst.get("_is_vacancy"):
                eligible_insts.append((20, -100, specificity, -cur_h, inst))
            elif is_primary:
                eligible_insts.append((0 + sst_adj, -compat_pct, specificity, -cur_h, inst))
            else:
                eligible_insts.append((10 + sst_adj, -compat_pct, specificity, -cur_h, inst))
        eligible_insts.sort(key=lambda x: (x[0], x[1], x[2], x[3], x[4]["instructor_id"]))

        chosen_inst: dict[str, Any] | None = None
        chosen_plan: list[tuple[int, int, str, str, str, dict[str, Any]]] | None = None
        chosen_jor: str | None = None

        for jor in jornadas_to_try:
            for _tier, _neg_pct, _spec, _h, cand_inst in eligible_insts:
                plan = try_place_section_with_instructor(sec, cand_inst, jor, elig_rooms)
                if plan is not None:
                    chosen_inst = cand_inst
                    chosen_plan = plan
                    chosen_jor = jor
                    break
            if chosen_plan is not None:
                break

        # Si ningún docente/vacante abierta cupo en `mom`, intentar balancear al otro Momento (M1<->M2)
        # tanto en Presencial como en Virtual ANTES de abrir una nueva vacante (evita vacantes llenas en M1 y vacías en M2)
        if chosen_plan is None:
            alt_mom = 2 if mom == 1 else 1
            alt_sec = {
                **sec,
                "momento": alt_mom,
                "momento_label": "Momento 1 (Sem 1–8)" if alt_mom == 1 else "Momento 2 (Sem 9–16)",
                "cohort_key": f"M{alt_mom}-{sec['forced_jornada']}-{sec['program_code']}-{sec['semester']}-{sec['section_id'].rsplit('-', 1)[-1]}",
                "cohort_keys": [ck.replace(f"M{mom}-", f"M{alt_mom}-", 1) for ck in (sec.get("cohort_keys") or [sec["cohort_key"]])],
            }
            alt_eligible: list[tuple[int, int, int, float, dict[str, Any]]] = []
            for inst in working_insts:
                if req_domain not in inst.get("allowed_domains", set()):
                    continue
                if not faculty_allows_modality(inst, sec_mod):
                    continue
                compat_pct = compute_detailed_compatibility_pct(sec["course_name"], sec["knowledge_area"], sec_mod, inst)
                if compat_pct < 80:
                    continue
                c_iid = inst["instructor_id"]
                c_fix, c_cap, c_ms1, c_ms2 = inst_fixed_and_cap(inst)
                c_h_alt = inst_total_real_h.get((c_iid, alt_mom), c_fix)
                c_st_alt = inst_students_used.get((c_iid, alt_mom), 0)
                c_st_sem = inst_students_used.get((c_iid, 1), 0) + inst_students_used.get((c_iid, 2), 0)
                if c_h_alt + sec_tot_h > c_cap + 1e-6:
                    continue
                if c_st_alt + sec["expected_enrollment"] > c_ms1:
                    continue
                if c_st_sem + sec["expected_enrollment"] > c_ms2:
                    continue
                is_primary = req_domain in inst.get("primary_domains", inst.get("allowed_domains", set()))
                specificity = len(inst.get("primary_domains", inst.get("allowed_domains", set())))
                sst_adj = _sst_adj(inst, sec)
                if inst.get("_is_vacancy"):
                    alt_eligible.append((20, -100, specificity, -c_h_alt, inst))
                elif is_primary:
                    alt_eligible.append((0 + sst_adj, -compat_pct, specificity, -c_h_alt, inst))
                else:
                    alt_eligible.append((10 + sst_adj, -compat_pct, specificity, -c_h_alt, inst))
            alt_eligible.sort(key=lambda x: (x[0], x[1], x[2], x[3], x[4]["instructor_id"]))
            for jor in jornadas_to_try:
                for _tier, _neg_pct, _spec, _h, cand_inst in alt_eligible:
                    plan = try_place_section_with_instructor(alt_sec, cand_inst, jor, elig_rooms)
                    if plan is not None:
                        sec = alt_sec
                        mom = alt_mom
                        chosen_inst = cand_inst
                        chosen_plan = plan
                        chosen_jor = jor
                        break
                if chosen_plan is not None:
                    break

        # Si un curso de 2 cr [180] no cabe como 1 bloque continuo porque 3 cursos de 3cr ocuparon las noches,
        # permitir empaque [90, 90] en 2 noches con hueco de 90 min (180 min totales en la MISMA JORNADA L-V)
        if chosen_plan is None and sec["modality"] == "presencial" and sec["credits"] == 2:
            for try_m in (mom, 2 if mom == 1 else 1):
                split_sec = {
                    **sec,
                    "momento": try_m,
                    "momento_label": "Momento 1 (Sem 1–8)" if try_m == 1 else "Momento 2 (Sem 9–16)",
                    "cohort_key": f"M{try_m}-{sec['forced_jornada']}-{sec['program_code']}-{sec['semester']}-{sec['section_id'].rsplit('-', 1)[-1]}",
                    "cohort_keys": [ck.replace(f"M{mom}-", f"M{try_m}-", 1) for ck in (sec.get("cohort_keys") or [sec["cohort_key"]])],
                    "session_durations": [90, 90],
                    "weekly_blocks": 2,
                }
                for jor in jornadas_to_try:
                    for _tier, _neg_pct, _spec, _h, cand_inst in eligible_insts:
                        c_iid = cand_inst["instructor_id"]
                        c_fix, c_cap, c_ms1, _c_ms2 = inst_fixed_and_cap(cand_inst)
                        if inst_total_real_h.get((c_iid, try_m), c_fix) + sec_tot_h > c_cap + 1e-6:
                            continue
                        if inst_students_used.get((c_iid, try_m), 0) + sec["expected_enrollment"] > c_ms1:
                            continue
                        plan = try_place_section_with_instructor(split_sec, cand_inst, jor, elig_rooms)
                        if plan is not None:
                            sec = split_sec
                            mom = try_m
                            chosen_inst = cand_inst
                            chosen_plan = plan
                            chosen_jor = jor
                            break
                    if chosen_plan is not None:
                        break
                if chosen_plan is not None:
                    break

        # Si ningún docente actual tiene disponibilidad en esa jornada (o no hay docente del perfil), abrir vacante exacta
        if chosen_plan is None:
            vac_counter += 1
            vid = f"VACANTE-2027-{vac_counter:02d}"
            req_label = sec["required_profile"]
            new_vac = {
                "instructor_id": vid,
                "name": f"PERFIL POR CONTRATAR #{vac_counter:02d} · {req_label}",
                "academic_title": req_label,
                "dedication": "TC",
                "academic_level": "Magister",
                "specialty_area": req_label,
                "allowed_domains": {req_domain},
                "modality_scope": "Virtual/Presencial",
                "real_sector_years": 5,
                "academic_years": 3,
                "with_substantive_function": False,  # Vacantes de apoyo optimizadas para docencia directa (hasta 30h directas / 40h totales)
                "hourly_cost_cop": 58000,
                "_is_vacancy": True,
            }
            working_insts.append(new_vac)
            for jor in jornadas_to_try:
                plan = try_place_section_with_instructor(sec, new_vac, jor, elig_rooms)
                if plan is not None:
                    chosen_inst = new_vac
                    chosen_plan = plan
                    chosen_jor = jor
                    break
            if chosen_plan is None and sec["modality"] == "presencial":
                alt_mom = 2 if mom == 1 else 1
                alt_sec = {
                    **sec,
                    "momento": alt_mom,
                    "momento_label": "Momento 1 (Sem 1–8)" if alt_mom == 1 else "Momento 2 (Sem 9–16)",
                    "cohort_key": f"M{alt_mom}-{sec['forced_jornada']}-{sec['program_code']}-{sec['semester']}-{sec['section_id'].rsplit('-', 1)[-1]}",
                "cohort_keys": [ck.replace(f"M{mom}-", f"M{alt_mom}-", 1) for ck in (sec.get("cohort_keys") or [sec["cohort_key"]])],
                }
                for jor in jornadas_to_try:
                    plan = try_place_section_with_instructor(alt_sec, new_vac, jor, elig_rooms)
                    if plan is not None:
                        sec = alt_sec
                        mom = alt_mom
                        chosen_inst = new_vac
                        chosen_plan = plan
                        chosen_jor = jor
                        break

        if chosen_inst is None or chosen_plan is None or chosen_jor is None:
            continue

        cohort_jornada[sec["cohort_key"]] = chosen_jor
        iid = chosen_inst["instructor_id"]
        fixed_h_i, _cap_i, _ms1, _ms2 = inst_fixed_and_cap(chosen_inst)
        inst_total_real_h[(iid, mom)] = inst_total_real_h.get((iid, mom), fixed_h_i) + sec_tot_h
        inst_students_used[(iid, mom)] = inst_students_used.get((iid, mom), 0) + sec["expected_enrollment"]
        courses_per_inst.setdefault(iid, []).append(f"[M{mom}] {sec['program_code']} · {sec['section_id']} ({sec['course_name']})")
        programs_per_inst.setdefault(iid, set()).add(sec["program_name"])

        for block_no, day, start_t, end_t, jornada, chosen_rm in chosen_plan:
            s_m, e_m = _hhmm_to_min(start_t), _hhmm_to_min(end_t)
            dur_min = e_m - s_m
            room_intervals.setdefault((mom, chosen_rm["room_id"], day), []).append((s_m, e_m))
            inst_intervals.setdefault((mom, iid, day), []).append((s_m, e_m))
            for ck_i in (sec.get("cohort_keys") or [sec["cohort_key"]]):
                cohort_intervals.setdefault((mom, ck_i, day), []).append((s_m, e_m))
            assignments.append({
                "program_code": sec["program_code"],
                "program_name": sec["program_name"],
                "modality": sec["modality"],
                "momento": mom,
                "momento_label": sec["momento_label"],
                "jornada": jornada,
                "semester": sec["semester"],
                "section_id": sec["section_id"],
                "cohort_keys": list(sec.get("cohort_keys") or [sec["cohort_key"]]),
                "course_code": sec["course_code"],
                "course_name": sec["course_name"],
                "knowledge_area": sec["knowledge_area"],
                "credits": sec["credits"],
                "class_minutes_week": sec["class_minutes_week"],
                "session_minutes": dur_min,
                "expected_enrollment": sec["expected_enrollment"],
                "block_number": block_no,
                "day_of_week": day,
                "slot_start": start_t,
                "slot_end": end_t,
                "room_id": chosen_rm["room_id"],
                "room_code": chosen_rm["code"],
                "room_capacity": int(chosen_rm["capacity"]),
                "room_occupancy_pct": round((sec["expected_enrollment"] / max(1, int(chosen_rm["capacity"]))) * 100, 1),
                "instructor_id": iid,
                "instructor_name": chosen_inst["name"],
                "instructor_title": str(chosen_inst.get("academic_title") or chosen_inst.get("specialty_area") or ""),
                "instructor_pregrado": str(chosen_inst.get("pregrado") or ("Perfil requerido: " + sec["required_profile"] if chosen_inst.get("_is_vacancy") else "")),
                "instructor_posgrado": str(chosen_inst.get("posgrado") or ("Especialización / Maestría en el área" if chosen_inst.get("_is_vacancy") else "")),
                "instructor_modality_scope": str(chosen_inst.get("modality_scope") or "Virtual/ Presencial"),
                "instructor_experience": str(chosen_inst.get("experiencia") or ("Mín. 3 años sector real + 2 años docencia" if chosen_inst.get("_is_vacancy") else "")),
                "profile_weight_score": compute_detailed_compatibility_pct(sec["course_name"], sec["knowledge_area"], sec_mod, chosen_inst),
                "profile_fit_tier": "Titular Área Principal (Pregrado/Posgrado)" if req_domain in chosen_inst.get("primary_domains", chosen_inst.get("allowed_domains", set())) else "Perfil Afín / Posgrado Complementario",
                "required_profile": sec["required_profile"],
                "instructor_dedication": chosen_inst["dedication"],
                "academic_level": chosen_inst.get("academic_level", "Magister"),
                "is_vacancy": bool(chosen_inst.get("_is_vacancy", False)),
            })

    # FASE DE COMPACTACIÓN DE VACANTES (Post-Optimization Bin Packing):
    # Absorbe vacantes pequeñas/fragmentadas (ej. 3-15h) dentro de docentes/vacantes del mismo dominio
    # que aún tengan holgura en M1 o M2, garantizando 0 cruces de salón, docente y cohorte.
    section_records: list[dict[str, Any]] = []
    sec_by_key: dict[tuple[int, str, str], dict[str, Any]] = {}
    for a in assignments:
        sk = (int(a["momento"]), a["jornada"], a["program_code"], a["section_id"])
        if sk not in sec_by_key:
            rec = {
                "key": sk,
                "momento": int(a["momento"]),
                "program_code": a["program_code"],
                "program_name": a["program_name"],
                "modality": a["modality"],
                "jornada": a["jornada"],
                "semester": a["semester"],
                "section_id": a["section_id"],
                "course_code": a["course_code"],
                "course_name": a["course_name"],
                "credits": a["credits"],
                "class_minutes_week": a["class_minutes_week"],
                "expected_enrollment": a["expected_enrollment"],
                "instructor_id": a["instructor_id"],
                "domain": classify_course_domain(a["course_name"], a["knowledge_area"])[0],
                "rows": [],
            }
            sec_by_key[sk] = rec
            section_records.append(rec)
        sec_by_key[sk]["rows"].append(a)

    # Identificar vacantes ordenadas de menor a mayor carga total para intentar eliminarlas primero
    inst_by_id = {i["instructor_id"]: i for i in working_insts}
    for _pass in range(2):
        vac_ids = [
            i["instructor_id"]
            for i in working_insts
            if i.get("_is_vacancy")
            and any(r["instructor_id"] == i["instructor_id"] for r in section_records)
        ]
        vac_ids.sort(
            key=lambda vid: (
                inst_total_real_h.get((vid, 1), 0.0) + inst_total_real_h.get((vid, 2), 0.0),
                vid,
            )
        )
        moved_any = False
        for src_vid in vac_ids:
            src_secs = [r for r in section_records if r["instructor_id"] == src_vid]
            if not src_secs:
                continue
            src_inst = inst_by_id[src_vid]
            src_dom = next(iter(src_inst.get("allowed_domains", set())), "")
            # Candidatos destino: docentes existentes o vacantes más cargadas del mismo dominio
            dst_cands = [
                i for i in working_insts
                if i["instructor_id"] != src_vid
                and src_dom in i.get("allowed_domains", set())
                and (not i.get("_is_vacancy") or any(r["instructor_id"] == i["instructor_id"] for r in section_records))
            ]
            dst_cands.sort(
                key=lambda i: (
                    0 if not i.get("_is_vacancy") else 1,
                    -(inst_total_real_h.get((i["instructor_id"], 1), 0.0) + inst_total_real_h.get((i["instructor_id"], 2), 0.0)),
                )
            )
            if not dst_cands:
                continue

            # Intentar reasignar TODAS las secciones de src_vid (atómico por sección; si quedan 0, la vacante se elimina)
            for rec in list(src_secs):
                sec_h = (
                    rec["class_minutes_week"] / 60.0
                    + 1.0
                    + (0.0 if academic_only_mode else (rec["expected_enrollment"] * 4 * MIN_POR_ENTREGA) / 60.0 / max(1, period_weeks))
                )
                mom_orig = rec["momento"]
                est = rec["expected_enrollment"]
                # Misma franja exacta (cero riesgo de cruce de salón ni de cohorte!) si el docente destino está libre en esos intervalos
                row_ivs = [(r["day_of_week"], _hhmm_to_min(r["slot_start"]), _hhmm_to_min(r["slot_end"])) for r in rec["rows"]]
                reassigned = False
                for dst in dst_cands:
                    if not faculty_allows_modality(dst, rec["modality"]):
                        continue
                    dst_compat = compute_detailed_compatibility_pct(rec["course_name"], rec["rows"][0]["knowledge_area"], rec["modality"], dst)
                    if dst_compat < 80:
                        continue
                    did = dst["instructor_id"]
                    d_fix, d_cap, d_ms1, d_ms2 = inst_fixed_and_cap(dst)
                    d_st_sem = inst_students_used.get((did, 1), 0) + inst_students_used.get((did, 2), 0)
                    if d_st_sem + est > d_ms2:
                        continue
                    # 1) Intentar en el mismo momento y mismo horario (solo cambia el docente)
                    if (
                        inst_total_real_h.get((did, mom_orig), d_fix) + sec_h <= d_cap + 1e-6
                        and inst_students_used.get((did, mom_orig), 0) + est <= d_ms1
                        and all(not has_overlap(inst_intervals, (mom_orig, did, d), sm, em) for d, sm, em in row_ivs)
                    ):
                        # Transferir intervalos y contadores de src_vid -> did
                        for d, sm, em in row_ivs:
                            if (sm, em) in inst_intervals.get((mom_orig, src_vid, d), []):
                                inst_intervals[(mom_orig, src_vid, d)].remove((sm, em))
                            inst_intervals.setdefault((mom_orig, did, d), []).append((sm, em))
                        inst_total_real_h[(src_vid, mom_orig)] = max(0.0, inst_total_real_h.get((src_vid, mom_orig), 0.0) - sec_h)
                        inst_students_used[(src_vid, mom_orig)] = max(0, inst_students_used.get((src_vid, mom_orig), 0) - est)
                        inst_total_real_h[(did, mom_orig)] = inst_total_real_h.get((did, mom_orig), d_fix) + sec_h
                        inst_students_used[(did, mom_orig)] = inst_students_used.get((did, mom_orig), 0) + est
                        rec["instructor_id"] = did
                        for a_row in rec["rows"]:
                            a_row["instructor_id"] = did
                            a_row["instructor_name"] = dst["name"]
                            a_row["instructor_title"] = str(dst.get("academic_title") or dst.get("specialty_area") or "")
                            a_row["instructor_pregrado"] = str(dst.get("pregrado") or ("Perfil requerido: " + a_row.get("required_profile", "") if dst.get("_is_vacancy") else ""))
                            a_row["instructor_posgrado"] = str(dst.get("posgrado") or ("Especialización / Maestría en el área" if dst.get("_is_vacancy") else ""))
                            a_row["instructor_experience"] = str(dst.get("experiencia") or ("Mín. 3 años sector real + 2 años docencia" if dst.get("_is_vacancy") else ""))
                            a_row["instructor_modality_scope"] = str(dst.get("modality_scope") or "Virtual/ Presencial")
                            a_row["profile_weight_score"] = compute_detailed_compatibility_pct(a_row["course_name"], a_row["knowledge_area"], a_row["modality"], dst)
                            a_row["instructor_dedication"] = dst["dedication"]
                            a_row["academic_level"] = dst.get("academic_level", "Magister")
                            a_row["is_vacancy"] = bool(dst.get("_is_vacancy", False))
                        reassigned = True
                        moved_any = True
                        break
                    # 2) Si el mismo horario choca con `dst`, intentar reubicar en otro horario libre (L-V, misma jornada) en `mom_orig` o `alt_m`
                    # (Para secciones TRANSV multi-programa solo se permite cambio de docente en el mismo horario para preservar 0 cruces de todas sus cohortes)
                    if str(rec["program_code"]).startswith("TRANSV"):
                        continue
                    try_moms = [mom_orig, 2 if mom_orig == 1 else 1]
                    for tm in try_moms:
                        if (
                            inst_total_real_h.get((did, tm), d_fix) + sec_h > d_cap + 1e-6
                            or inst_students_used.get((did, tm), 0) + est > d_ms1
                        ):
                            continue
                        sec_durs = [r["session_minutes"] for r in rec["rows"]]
                        elig_r = virt_rooms if rec["modality"] == "virtual" else [
                            rm for rm in phys_rooms if int(rm["capacity"]) >= est
                        ]
                        elig_r.sort(key=lambda rm: (int(rm["capacity"]) - est, rm["room_id"]))
                        ck_tm = f"M{tm}-{rec['jornada']}-{rec['program_code']}-{rec['semester']}-{rec['section_id'].rsplit('-', 1)[-1]}"
                        old_ck = f"M{mom_orig}-{rec['jornada']}-{rec['program_code']}-{rec['semester']}-{rec['section_id'].rsplit('-', 1)[-1]}"
                        # Liberar temporalmente los intervalos viejos si tm == mom_orig para no bloquear la propia cohorte/salón
                        removed_old: list[tuple[int, str, int, int, int]] = []
                        if tm == mom_orig:
                            for a_row in rec["rows"]:
                                od, osm, oem = a_row["day_of_week"], _hhmm_to_min(a_row["slot_start"]), _hhmm_to_min(a_row["slot_end"])
                                if (osm, oem) in room_intervals.get((mom_orig, a_row["room_id"], od), []):
                                    room_intervals[(mom_orig, a_row["room_id"], od)].remove((osm, oem))
                                if (osm, oem) in cohort_intervals.get((mom_orig, old_ck, od), []):
                                    cohort_intervals[(mom_orig, old_ck, od)].remove((osm, oem))
                                removed_old.append((od, a_row["room_id"], osm, oem, 1))
                        temp_sec = {
                            "momento": tm,
                            "modality": rec["modality"],
                            "session_durations": sec_durs,
                            "weekly_blocks": len(sec_durs),
                            "cohort_key": ck_tm,
                            "cohort_keys": [ck_tm],
                        }
                        new_plan = try_place_section_with_instructor(temp_sec, dst, rec["jornada"], elig_r)
                        if new_plan is not None:
                            # Limpiar intervalos viejos del docente origen (y de salón/cohorte si cambió de momento)
                            for a_row in rec["rows"]:
                                od, osm, oem = a_row["day_of_week"], _hhmm_to_min(a_row["slot_start"]), _hhmm_to_min(a_row["slot_end"])
                                if (osm, oem) in inst_intervals.get((mom_orig, src_vid, od), []):
                                    inst_intervals[(mom_orig, src_vid, od)].remove((osm, oem))
                                if tm != mom_orig:
                                    if (osm, oem) in room_intervals.get((mom_orig, a_row["room_id"], od), []):
                                        room_intervals[(mom_orig, a_row["room_id"], od)].remove((osm, oem))
                                    if (osm, oem) in cohort_intervals.get((mom_orig, old_ck, od), []):
                                        cohort_intervals[(mom_orig, old_ck, od)].remove((osm, oem))
                            # Registrar nuevos intervalos y actualizar filas
                            for a_row, (_bno, nd, nst, nen, _njor, nrm) in zip(rec["rows"], new_plan):
                                nsm, nem = _hhmm_to_min(nst), _hhmm_to_min(nen)
                                inst_intervals.setdefault((tm, did, nd), []).append((nsm, nem))
                                room_intervals.setdefault((tm, nrm["room_id"], nd), []).append((nsm, nem))
                                cohort_intervals.setdefault((tm, ck_tm, nd), []).append((nsm, nem))
                                a_row["momento"] = tm
                                a_row["momento_label"] = "Momento 1 (Sem 1–8)" if tm == 1 else "Momento 2 (Sem 9–16)"
                                a_row["cohort_keys"] = [ck_tm]
                                a_row["day_of_week"] = nd
                                a_row["slot_start"] = nst
                                a_row["slot_end"] = nen
                                a_row["room_id"] = nrm["room_id"]
                                a_row["room_code"] = nrm["code"]
                                a_row["room_capacity"] = int(nrm["capacity"])
                                a_row["room_occupancy_pct"] = round((est / max(1, int(nrm["capacity"]))) * 100, 1)
                                a_row["instructor_id"] = did
                                a_row["instructor_name"] = dst["name"]
                                a_row["instructor_title"] = str(dst.get("academic_title") or dst.get("specialty_area") or "")
                                a_row["instructor_pregrado"] = str(dst.get("pregrado") or ("Perfil requerido: " + a_row.get("required_profile", "") if dst.get("_is_vacancy") else ""))
                                a_row["instructor_posgrado"] = str(dst.get("posgrado") or ("Especialización / Maestría en el área" if dst.get("_is_vacancy") else ""))
                                a_row["instructor_experience"] = str(dst.get("experiencia") or ("Mín. 3 años sector real + 2 años docencia" if dst.get("_is_vacancy") else ""))
                                a_row["instructor_modality_scope"] = str(dst.get("modality_scope") or "Virtual/ Presencial")
                                a_row["profile_weight_score"] = compute_detailed_compatibility_pct(a_row["course_name"], a_row["knowledge_area"], a_row["modality"], dst)
                                a_row["instructor_dedication"] = dst["dedication"]
                                a_row["academic_level"] = dst.get("academic_level", "Magister")
                                a_row["is_vacancy"] = bool(dst.get("_is_vacancy", False))
                            inst_total_real_h[(src_vid, mom_orig)] = max(0.0, inst_total_real_h.get((src_vid, mom_orig), 0.0) - sec_h)
                            inst_students_used[(src_vid, mom_orig)] = max(0, inst_students_used.get((src_vid, mom_orig), 0) - est)
                            inst_total_real_h[(did, tm)] = inst_total_real_h.get((did, tm), d_fix) + sec_h
                            inst_students_used[(did, tm)] = inst_students_used.get((did, tm), 0) + est
                            rec["momento"] = tm
                            rec["instructor_id"] = did
                            reassigned = True
                            moved_any = True
                            break
                        elif removed_old:
                            # Rollback de intervalos viejos si no se pudo reubicar
                            for od, orid, osm, oem, _ in removed_old:
                                room_intervals.setdefault((mom_orig, orid, od), []).append((osm, oem))
                                cohort_intervals.setdefault((mom_orig, old_ck, od), []).append((osm, oem))
                    if reassigned:
                        break
                if reassigned:
                    continue
        if not moved_any:
            break

    # Recalcular courses_per_inst y programs_per_inst tras la compactación de vacantes
    courses_per_inst = {}
    programs_per_inst = {}
    seen_cp: set[tuple[str, int, str, str]] = set()
    for a in assignments:
        iid = a["instructor_id"]
        mom = int(a["momento"])
        cp_k = (iid, mom, a["program_code"], a["section_id"])
        if cp_k not in seen_cp:
            seen_cp.add(cp_k)
            courses_per_inst.setdefault(iid, []).append(f"[M{mom}] {a['program_code']} · {a['section_id']} ({a['course_name']})")
            programs_per_inst.setdefault(iid, set()).add(a["program_name"])

    # Auditoría matemática post-hoc por intervalo exacto [start_min, end_min) en M1 y M2 + regla dura de modalidad
    inst_map = {i["instructor_id"]: i for i in working_insts}
    chk_room: dict[tuple[int, str, int], list[tuple[int, int]]] = {}
    chk_inst: dict[tuple[int, str, int], list[tuple[int, int]]] = {}
    chk_coh: dict[tuple[int, str, int], list[tuple[int, int]]] = {}
    room_conflicts = 0
    inst_conflicts = 0
    cohort_conflicts = 0
    modality_violations = 0
    for a in assignments:
        if not faculty_allows_modality(inst_map[a["instructor_id"]], a["modality"]):
            modality_violations += 1
        s_m, e_m = _hhmm_to_min(a["slot_start"]), _hhmm_to_min(a["slot_end"])
        rk = (a["momento"], a["room_id"], a["day_of_week"])
        ik = (a["momento"], a["instructor_id"], a["day_of_week"])
        if has_overlap(chk_room, rk, s_m, e_m):
            room_conflicts += 1
        chk_room.setdefault(rk, []).append((s_m, e_m))
        if has_overlap(chk_inst, ik, s_m, e_m):
            inst_conflicts += 1
        chk_inst.setdefault(ik, []).append((s_m, e_m))
        row_cks = a.get("cohort_keys") or [f"M{a['momento']}-{a['jornada']}-{a['program_code']}-{a['semester']}-{a['section_id'].rsplit('-', 1)[-1]}"]
        for rck in row_cks:
            ck = (a["momento"], rck, a["day_of_week"])
            if has_overlap(chk_coh, ck, s_m, e_m):
                cohort_conflicts += 1
            chk_coh.setdefault(ck, []).append((s_m, e_m))

    # Consolidar carga por docente diferenciando Momento 1 (Sem 1-8) y Momento 2 (Sem 9-16)
    seen_sec_inst: dict[str, set[str]] = {}
    inst_acc: dict[str, dict[str, Any]] = {}
    for a in assignments:
        iid = a["instructor_id"]
        mom = int(a["momento"])
        meta = inst_map[iid]
        if iid not in inst_acc:
            ded = str(meta.get("dedication", "MT")).upper()
            ded = ded if ded in ("TC", "MT") else "catedra"
            rule = WORKLOAD_RULES[ded]
            ch = rule["weekly_contract_hours"]
            with_sub = False if academic_only_mode else bool(meta.get("with_substantive_function", True))
            inst_acc[iid] = {
                "instructor_id": iid,
                "name": meta["name"],
                "pregrado": str(meta.get("pregrado") or ""),
                "posgrado": str(meta.get("posgrado") or ""),
                "experiencia": str(meta.get("experiencia") or ""),
                "dedication": ded,
                "modality_scope": str(meta.get("modality_scope") or "Virtual/ Presencial"),
                "academic_level": meta.get("academic_level", "Magister"),
                "specialty_area": meta.get("specialty_area", "General"),
                "programs": sorted(programs_per_inst.get(iid, set())),
                "is_vacancy": bool(meta.get("_is_vacancy", False)),
                "contract_hours_week": ch,
                "groups_m1": 0,
                "groups_m2": 0,
                "groups_assigned": 0,
                "students_m1": 0,
                "students_m2": 0,
                "students_total": 0,
                "direct_hours_m1": 0.0,
                "direct_hours_m2": 0.0,
                "prep_hours_m1": 0.0,
                "prep_hours_m2": 0.0,
                "eval_hours_m1": 0.0,
                "eval_hours_m2": 0.0,
                "friday_hours_week": 1.0,
                "research_hours_week": round(ch * 0.25, 2) if with_sub and ded != "catedra" else 0.0,
                "extension_hours_week": round(ch * 0.10, 2) if with_sub and ded != "catedra" else 0.0,
                "hourly_cost_cop": int(meta.get("hourly_cost_cop", 65000)),
            }
            seen_sec_inst[iid] = set()
        sk = f"M{mom}:{a['program_code']}:{a['section_id']}"
        if sk not in seen_sec_inst[iid]:
            seen_sec_inst[iid].add(sk)
            inst_acc[iid]["groups_assigned"] += 1
            inst_acc[iid]["students_total"] += a["expected_enrollment"]
            dh = round(a["class_minutes_week"] / 60.0, 2)
            eh = 0.0 if academic_only_mode else round((a["expected_enrollment"] * 4 * MIN_POR_ENTREGA) / 60.0 / max(1, period_weeks), 2)
            if mom == 1:
                inst_acc[iid]["groups_m1"] += 1
                inst_acc[iid]["students_m1"] += a["expected_enrollment"]
                inst_acc[iid]["direct_hours_m1"] += dh
                inst_acc[iid]["prep_hours_m1"] += 1.0
                inst_acc[iid]["eval_hours_m1"] += eh
            else:
                inst_acc[iid]["groups_m2"] += 1
                inst_acc[iid]["students_m2"] += a["expected_enrollment"]
                inst_acc[iid]["direct_hours_m2"] += dh
                inst_acc[iid]["prep_hours_m2"] += 1.0
                inst_acc[iid]["eval_hours_m2"] += eh

    instructor_summary: list[dict[str, Any]] = []
    hiring_recommendations: list[dict[str, Any]] = []
    for item in inst_acc.values():
        # Promedio semanal a lo largo del semestre (M1 de 8 sem + M2 de 8 sem) y pico máximo entre M1/M2
        direct_avg = round((item["direct_hours_m1"] + item["direct_hours_m2"]) / 2.0, 2)
        prep_avg = round((item["prep_hours_m1"] + item["prep_hours_m2"]) / 2.0, 2)
        eval_avg = round((item["eval_hours_m1"] + item["eval_hours_m2"]) / 2.0, 2)
        item["direct_hours_week"] = direct_avg
        item["prep_hours_week"] = prep_avg
        item["evaluation_hours_week"] = eval_avg
        tot_real = round(
            direct_avg + prep_avg + eval_avg
            + item["friday_hours_week"] + item["research_hours_week"] + item["extension_hours_week"],
            2,
        )
        item["total_real_hours_week"] = tot_real
        item["total_academic_hours_week"] = round(tot_real * FACTOR_HORA_ACADEMICA, 2)
        item["contract_usage_pct"] = round((tot_real / max(1, item["contract_hours_week"])) * 100, 1)
        item["semester_cost_cop"] = int(tot_real * 16 * item["hourly_cost_cop"])
        instructor_summary.append(item)

        if item["is_vacancy"]:
            rec_vinc = "Tiempo Completo" if tot_real > 20 else ("Medio Tiempo" if tot_real > 10 else "Prestación de Servicios")
            hiring_recommendations.append({
                "perfil_requerido": f"Magíster o Especialista en {item['specialty_area']} (mín. 3 años sector real + 2 años academia)",
                "area": item["specialty_area"],
                "programas": ", ".join(item["programs"]),
                "vinculacion_recomendada": rec_vinc,
                "grupos_m1": item["groups_m1"],
                "grupos_m2": item["groups_m2"],
                "grupos_asignados": item["groups_assigned"],
                "estudiantes_atendidos": item["students_total"],
                "asignaturas_a_asignar": courses_per_inst.get(item["instructor_id"], []),
                "horas_semanales_reales": tot_real,
                "costo_semestral_estimado_cop": item["semester_cost_cop"],
            })

    assignments.sort(key=lambda a: (a["momento"], a["program_name"], a["semester"], a["course_code"], a["day_of_week"], a["slot_start"]))
    return {
        "status": "optimo" if (room_conflicts == 0 and inst_conflicts == 0 and cohort_conflicts == 0 and modality_violations == 0) else "con_conflictos",
        "solve_duration_ms": int((time.perf_counter() - t0) * 1000),
        "total_programs": len(programs_spec),
        "total_sections": len(all_sections),
        "total_sessions": len(assignments),
        "academic_only_mode": academic_only_mode,
        "conflict_audit": {
            "room_conflicts": room_conflicts,
            "instructor_conflicts": inst_conflicts,
            "cohort_conflicts": cohort_conflicts,
            "modality_violations": modality_violations,
            "verdict": "APROBADO: CERO CRUCES DE SALÓN, DOCENTE, COHORTE Y MODALIDAD EN MOMENTO 1 (SEM 1–8) Y MOMENTO 2 (SEM 9–16)"
            if (room_conflicts == 0 and inst_conflicts == 0 and cohort_conflicts == 0 and modality_violations == 0)
            else "ALERTA: SE DETECTARON CRUCES O VIOLACIONES DE MODALIDAD",
        },
        "assignments": assignments,
        "instructor_summary": instructor_summary,
        "hiring_recommendations": hiring_recommendations,
    }


def reaccommodate_manual_overrides(
    assignments: list[dict[str, Any]],
    instructors: list[dict[str, Any]],
    overrides: list[dict[str, Any]],
    academic_only_mode: bool = False,
    period_weeks: int = 8,
) -> dict[str, Any]:
    """Reacomoda automáticamente en cascada las asignaturas afectadas cuando un coordinador cambia manualmente un docente.

    - Respeta el cambio manual del usuario (`overrides`: lista de `{momento, program_code, section_id, new_instructor_name}`).
    - Detecta cualquier cruce horario (intervalo exacto [start, end)) o sobrecarga contractual (MT > 20h, TC > 40h) generado por el cambio.
    - Reasigna internamente cada asignatura desplazada al SIGUIENTE docente más compatible (>=80%, modalidad autorizada, 0 cruces y dentro de tope).
    """
    MIN_POR_ENTREGA = 5.26
    rows = [dict(a) for a in assignments]

    # Indexar docentes por nombre normalizado
    inst_by_name: dict[str, dict[str, Any]] = {}
    working_insts: list[dict[str, Any]] = []
    for i in instructors:
        ci = dict(i, _is_vacancy=bool(i.get("_is_vacancy", False)))
        pre_d = i.get("allowed_domains")
        ci["allowed_domains"] = set(pre_d) if isinstance(pre_d, (list, set, tuple)) else classify_faculty_domains(
            str(i.get("academic_title") or i.get("name") or ""),
            str(i.get("assigned_program") or ""),
            str(i.get("specialty_area") or ""),
        )
        p_d = i.get("primary_domains")
        ci["primary_domains"] = set(p_d) if isinstance(p_d, (list, set, tuple)) else set(ci["allowed_domains"])
        ci["secondary_domains"] = set(i.get("secondary_domains") or [])
        working_insts.append(ci)
        inst_by_name[_norm_ascii(ci["name"])] = ci

    def _inst_cap_fixed(inst: dict[str, Any]) -> tuple[float, float]:
        ded = str(inst.get("dedication", "MT")).upper()
        ded = ded if ded in ("TC", "MT") else "catedra"
        cap = float(WORKLOAD_RULES[ded]["weekly_contract_hours"])
        with_sub = False if academic_only_mode else (not inst.get("_is_vacancy") and bool(inst.get("with_substantive_function", True)))
        fix = 1.0 + (round(cap * 0.35, 2) if with_sub and ded != "catedra" else 0.0)
        return fix, cap

    def _sec_hours(a_row: dict[str, Any]) -> float:
        dh = float(a_row.get("class_minutes_week", 60)) / 60.0
        eh = 0.0 if academic_only_mode else (int(a_row.get("expected_enrollment", 1)) * 4 * MIN_POR_ENTREGA) / 60.0 / max(1, period_weeks)
        return dh + 1.0 + eh

    # Agrupar filas por sección única
    secs: dict[tuple[int, str, str, str], list[dict[str, Any]]] = {}
    for r in rows:
        sk = (int(r["momento"]), str(r["jornada"]), str(r["program_code"]), str(r["section_id"]))
        secs.setdefault(sk, []).append(r)

    # 1) Aplicar overrides manuales (quedan bloqueados para que la cascada no los deshaga)
    locked_keys: set[tuple[int, str, str, str]] = set()
    reaccommodations: list[dict[str, Any]] = []
    for ov in overrides:
        t_name = _norm_ascii(str(ov.get("new_instructor_name") or ""))
        target_inst = inst_by_name.get(t_name)
        if not target_inst:
            continue
        for sk, s_rows in secs.items():
            if (
                sk[0] == int(ov.get("momento", sk[0]))
                and sk[2] == str(ov.get("program_code", sk[2]))
                and sk[3] == str(ov.get("section_id", sk[3]))
            ):
                old_name = s_rows[0]["instructor_name"]
                for r in s_rows:
                    r["instructor_id"] = target_inst["instructor_id"]
                    r["instructor_name"] = target_inst["name"]
                    r["instructor_dedication"] = target_inst["dedication"]
                    r["instructor_modality_scope"] = str(target_inst.get("modality_scope") or "Virtual/ Presencial")
                    r["instructor_pregrado"] = str(target_inst.get("pregrado") or "")
                    r["instructor_posgrado"] = str(target_inst.get("posgrado") or "")
                    r["instructor_experience"] = str(target_inst.get("experiencia") or "")
                    r["profile_weight_score"] = compute_detailed_compatibility_pct(
                        r["course_name"], r["knowledge_area"], r["modality"], target_inst
                    )
                    r["is_vacancy"] = bool(target_inst.get("_is_vacancy", False))
                locked_keys.add(sk)
                reaccommodations.append({
                    "tipo": "CAMBIO_MANUAL_FIJADO",
                    "momento": sk[0],
                    "programa": sk[2],
                    "asignatura": s_rows[0]["course_name"],
                    "docente_anterior": old_name,
                    "docente_nuevo": target_inst["name"],
                    "compatibilidad_pct": s_rows[0]["profile_weight_score"],
                    "motivo": "Asignación manual fijada por coordinación",
                })

    # 2) Reacomodo automático en cascada hasta 0 cruces horarios y 0 sobrecargas
    vac_seq = 90
    for _iter in range(25):
        # Construir estado actual de intervalos y horas por (docente_name, momento)
        inst_iv: dict[tuple[int, str, int], list[tuple[int, int, tuple]]] = {}
        inst_h: dict[tuple[str, int], float] = {}
        for sk, s_rows in secs.items():
            mom = sk[0]
            iname = s_rows[0]["instructor_name"]
            iobj = inst_by_name.get(_norm_ascii(iname))
            fix_h = _inst_cap_fixed(iobj)[0] if iobj else 1.0
            inst_h[(iname, mom)] = inst_h.get((iname, mom), fix_h) + _sec_hours(s_rows[0])
            for r in s_rows:
                sm, em = _hhmm_to_min(r["slot_start"]), _hhmm_to_min(r["slot_end"])
                inst_iv.setdefault((mom, iname, int(r["day_of_week"])), []).append((sm, em, sk))

        # Detectar secciones no bloqueadas en conflicto horario o en docente sobrecargado
        displaced: list[tuple[tuple, str]] = []
        for sk, s_rows in secs.items():
            if sk in locked_keys:
                continue
            mom = sk[0]
            iname = s_rows[0]["instructor_name"]
            # Check time clash
            clashed = False
            for r in s_rows:
                sm, em = _hhmm_to_min(r["slot_start"]), _hhmm_to_min(r["slot_end"])
                for os_, oe_, osk in inst_iv.get((mom, iname, int(r["day_of_week"])), []):
                    if osk != sk and _intervals_overlap(sm, em, os_, oe_):
                        clashed = True
                        break
                if clashed:
                    break
            if clashed:
                displaced.append((sk, "Cruce de horario generado por cambio manual"))
                continue
            # Check contractual overload
            iobj = inst_by_name.get(_norm_ascii(iname))
            if iobj:
                _f, cap = _inst_cap_fixed(iobj)
                if inst_h.get((iname, mom), 0.0) > cap + 0.05:
                    displaced.append((sk, f"Sobrecarga contractual >{int(cap)}h/sem en Momento {mom}"))

        if not displaced:
            break

        # Reacomodar la primera sección desplazada al SIGUIENTE docente con mayor % de compatibilidad libre
        sk, reason = displaced[0]
        s_rows = secs[sk]
        rep = s_rows[0]
        mom = sk[0]
        old_name = rep["instructor_name"]
        sec_h = _sec_hours(rep)
        c_dom, req_prof = classify_course_domain(rep["course_name"], rep["knowledge_area"])

        cands: list[tuple[int, float, dict[str, Any]]] = []
        for cand in working_insts:
            if cand["name"] == old_name:
                continue
            pct = compute_detailed_compatibility_pct(rep["course_name"], rep["knowledge_area"], rep["modality"], cand)
            if pct < 80:
                continue
            fix_c, cap_c = _inst_cap_fixed(cand)
            cur_h = inst_h.get((cand["name"], mom), fix_c)
            if cur_h + sec_h > cap_c + 1e-6:
                continue
            # Verificar 0 cruces en TODAS las sesiones de la sección
            free = True
            for r in s_rows:
                sm, em = _hhmm_to_min(r["slot_start"]), _hhmm_to_min(r["slot_end"])
                for os_, oe_, _osk in inst_iv.get((mom, cand["name"], int(r["day_of_week"])), []):
                    if _intervals_overlap(sm, em, os_, oe_):
                        free = False
                        break
                if not free:
                    break
            if free:
                cands.append((-pct, cur_h, cand))

        cands.sort(key=lambda x: (x[0], x[1], x[2]["name"]))
        if cands:
            best_pct = -cands[0][0]
            new_inst = cands[0][2]
        else:
            vac_seq += 1
            new_inst = {
                "instructor_id": f"VACANTE-REAC-{vac_seq:02d}",
                "name": f"PERFIL POR CONTRATAR #{vac_seq:02d} · {req_prof}",
                "dedication": "TC",
                "modality_scope": "Virtual/ Presencial",
                "pregrado": f"Perfil requerido: {req_prof}",
                "posgrado": "Especialización / Maestría en el área",
                "experiencia": "Mín. 3 años sector real + 2 años docencia",
                "allowed_domains": {c_dom},
                "primary_domains": {c_dom},
                "secondary_domains": set(),
                "_is_vacancy": True,
            }
            working_insts.append(new_inst)
            inst_by_name[_norm_ascii(new_inst["name"])] = new_inst
            best_pct = 100

        for r in s_rows:
            r["instructor_id"] = new_inst["instructor_id"]
            r["instructor_name"] = new_inst["name"]
            r["instructor_dedication"] = new_inst["dedication"]
            r["instructor_modality_scope"] = str(new_inst.get("modality_scope") or "Virtual/ Presencial")
            r["instructor_pregrado"] = str(new_inst.get("pregrado") or "")
            r["instructor_posgrado"] = str(new_inst.get("posgrado") or "")
            r["instructor_experience"] = str(new_inst.get("experiencia") or "")
            r["profile_weight_score"] = best_pct
            r["is_vacancy"] = bool(new_inst.get("_is_vacancy", False))

        reaccommodations.append({
            "tipo": "REACOMODO_AUTOMATICO",
            "momento": mom,
            "programa": sk[2],
            "asignatura": rep["course_name"],
            "docente_anterior": old_name,
            "docente_nuevo": new_inst["name"],
            "compatibilidad_pct": best_pct,
            "motivo": reason,
        })

    return {
        "status": "reacomodado",
        "total_reaccommodations": len(reaccommodations),
        "reaccommodations": reaccommodations,
        "assignments": rows,
    }
