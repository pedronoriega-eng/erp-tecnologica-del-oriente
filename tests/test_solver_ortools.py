"""Pruebas unitarias del motor OR-Tools CP-SAT y simulador de carga docente TO."""

from scheduler.ortools_solver import simulate_faculty_load, solve_timetable


def test_simulate_faculty_load_tc_feasible_and_limits():
    ok = simulate_faculty_load(
        dedication="TC",
        num_groups=6,
        modality="presencial",
        students_per_group=45,
        course_credits=3,
        with_substantive_function=True,
    )
    assert ok["feasible"] is True
    assert ok["violations"] == []
    assert ok["total_students_block"] == 270
    assert ok["hours_breakdown"]["direct_teaching_hours"] == 18
    assert ok["hours_breakdown"]["recommended_research_hours"] == 10.0

    # Excede tope de 70 estudiantes por grupo y 400 por bloque
    bad = simulate_faculty_load(
        dedication="TC",
        num_groups=6,
        modality="presencial",
        students_per_group=75,
        course_credits=4,
        with_substantive_function=True,
    )
    assert bad["feasible"] is False
    assert len(bad["violations"]) >= 2


def test_simulate_faculty_load_mt_limits():
    bad_mt = simulate_faculty_load(
        dedication="MT",
        num_groups=6,
        modality="virtual",
        students_per_group=50,
        course_credits=3,
        with_substantive_function=True,
    )
    assert bad_mt["feasible"] is False
    assert any("grupos" in v.lower() or "estudiantes" in v.lower() for v in bad_mt["violations"])


def test_ortools_solver_optimal_zero_conflicts():
    sections = [
        {"section_id": "S1", "course_code": "SW101", "program_code": "ING-SOFT-VIRT", "modality": "virtual", "expected_enrollment": 45, "weekly_blocks": 2, "cohort_key": "SW-S1"},
        {"section_id": "S2", "course_code": "SW102", "program_code": "ING-SOFT-VIRT", "modality": "virtual", "expected_enrollment": 40, "weekly_blocks": 1, "cohort_key": "SW-S1"},
        {"section_id": "S3", "course_code": "ADM101", "program_code": "ADMIN-PRES", "modality": "presencial", "expected_enrollment": 38, "weekly_blocks": 2, "cohort_key": "ADM-S1"},
        {"section_id": "S4", "course_code": "SST101", "program_code": "SST-PRES", "modality": "presencial", "expected_enrollment": 52, "weekly_blocks": 1, "cohort_key": "SST-S1"},
    ]
    rooms = [
        {"room_id": "R1", "code": "SEDE-A-204", "room_type": "aula", "capacity": 60},
        {"room_id": "R2", "code": "SEDE-C-101", "room_type": "aula", "capacity": 45},
        {"room_id": "RV1", "code": "LMS-VIRTUAL-01", "room_type": "sala_virtual", "capacity": 70},
    ]
    instructors = [
        {"instructor_id": "I1", "name": "Docente TC 1", "dedication": "TC", "with_substantive_function": True},
        {"instructor_id": "I2", "name": "Docente MT 1", "dedication": "MT", "with_substantive_function": True},
    ]

    res = solve_timetable(sections=sections, rooms=rooms, instructors=instructors, max_seconds=10)
    assert res["status"] in ("optimo", "factible")
    assert res["hard_conflicts"] == 0
    assert len(res["assignments"]) == 6  # 2 + 1 + 2 + 1 bloques

    # Verificar cero choques de aula, docente y cohorte
    used_room_slots = set()
    used_inst_slots = set()
    used_cohort_slots = set()
    cohort_by_sec = {s["section_id"]: s["cohort_key"] for s in sections}
    for a in res["assignments"]:
        rk = (a["room_id"], a["day_of_week"], a["slot_start"])
        ik = (a["instructor_id"], a["day_of_week"], a["slot_start"])
        ck = (cohort_by_sec[a["section_id"]], a["day_of_week"], a["slot_start"])
        assert rk not in used_room_slots
        assert ik not in used_inst_slots
        assert ck not in used_cohort_slots
        used_room_slots.add(rk)
        used_inst_slots.add(ik)
        used_cohort_slots.add(ck)


def test_ortools_solver_rejects_over_70_group():
    res = solve_timetable(
        sections=[{"section_id": "S_BIG", "modality": "virtual", "expected_enrollment": 75}],
        rooms=[{"room_id": "RV1", "code": "LMS", "room_type": "sala_virtual", "capacity": 100}],
        instructors=[{"instructor_id": "I1", "name": "Doc", "dedication": "TC"}],
    )
    assert res["status"] == "infactible"
    assert res["hard_conflicts"] >= 1
