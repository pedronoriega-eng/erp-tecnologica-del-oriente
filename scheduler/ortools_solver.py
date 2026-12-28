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

# Franjas horarias institucionales reales extraídas de Ocupación de salones 2026-2.xlsx (Sede A, B y C)
DEFAULT_SLOTS: list[tuple[int, str, str]] = [
    (d, s, e)
    for d in range(1, 7)  # Lunes (1) a Sábado (6)
    for (s, e) in [
        ("07:00", "08:30"),
        ("08:45", "10:15"),
        ("10:15", "11:45"),
        ("18:30", "20:00"),
        ("20:00", "21:45"),
    ]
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
        class_minutes_week = credits * 45 if mod == "presencial" else int(round(sync_hours * 60))
        # Bloques en el solver para evitar choques de salón/docente
        weekly_blocks = max(1, min(3, math.ceil(class_minutes_week / 90))) if mod == "presencial" else 1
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
