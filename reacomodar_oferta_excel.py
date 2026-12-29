"""Reacomodador automático en cascada para Oferta_Interactiva_TO_2027-1_*.xlsx.

Uso:
    .venv\\Scripts\\python.exe reacomodar_oferta_excel.py Oferta_Interactiva_TO_2027-1_Completa.xlsx

Lee cualquier cambio manual realizado en la columna T (Docente_Asignado) de la hoja
`1_Oferta_Interactiva_2027`, detecta cruces horarios o sobrecargas contractuales (>20h MT / >40h TC),
reacomoda internamente las asignaturas desplazadas al siguiente docente más compatible (>=80%,
modalidad autorizada y 0 cruces) y guarda el archivo actualizado con el registro de reacomodos.
"""

from __future__ import annotations

import sys
from pathlib import Path
import openpyxl

from api.main import _load_local_faculty_with_names
from scheduler.ortools_solver import reaccommodate_manual_overrides

DAY_REV = {"Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6, "Domingo": 7}


def _fmt_time(v) -> str:
    if hasattr(v, "strftime"):
        return v.strftime("%H:%M")
    return str(v)[:5]


def main() -> None:
    if len(sys.argv) < 2:
        print("Uso: python reacomodar_oferta_excel.py <ruta_excel_oferta.xlsx>")
        sys.exit(1)

    xlsx_path = Path(sys.argv[1])
    academic_only = "solo_carga" in xlsx_path.name.lower()
    wb = openpyxl.load_workbook(xlsx_path)
    ws = wb["1_Oferta_Interactiva_2027"]

    assignments = []
    row_map = []
    for r in range(2, ws.max_row + 1):
        mom_lbl = str(ws.cell(r, 1).value or "")
        mom = 1 if "1" in mom_lbl else 2
        mod = "presencial" if str(ws.cell(r, 3).value or "").lower().startswith("pres") else "virtual"
        assignments.append({
            "momento": mom,
            "momento_label": mom_lbl,
            "program_name": str(ws.cell(r, 2).value or ""),
            "program_code": str(ws.cell(r, 2).value or "").split(" (")[0],
            "modality": mod,
            "jornada": str(ws.cell(r, 4).value or "Nocturna"),
            "semester": str(ws.cell(r, 5).value or "S1"),
            "section_id": str(ws.cell(r, 6).value or ""),
            "course_code": str(ws.cell(r, 7).value or ""),
            "course_name": str(ws.cell(r, 8).value or ""),
            "knowledge_area": str(ws.cell(r, 26).value or ""),
            "credits": int(ws.cell(r, 9).value or 3),
            "expected_enrollment": int(ws.cell(r, 10).value or 1),
            "class_minutes_week": int(ws.cell(r, 11).value or 60),
            "block_number": int(ws.cell(r, 12).value or 1),
            "session_minutes": int(ws.cell(r, 13).value or 60),
            "day_of_week": DAY_REV.get(str(ws.cell(r, 14).value or "Lunes"), 1),
            "slot_start": _fmt_time(ws.cell(r, 15).value),
            "slot_end": _fmt_time(ws.cell(r, 16).value),
            "instructor_id": str(ws.cell(r, 20).value or ""),
            "instructor_name": str(ws.cell(r, 20).value or ""),
        })
        row_map.append(r)

    fac = _load_local_faculty_with_names()
    result = reaccommodate_manual_overrides(
        assignments=assignments,
        instructors=fac,
        overrides=[],
        academic_only_mode=academic_only,
    )

    changed = 0
    for r, updated_a in zip(row_map, result["assignments"]):
        old_val = str(ws.cell(r, 20).value or "")
        if old_val != updated_a["instructor_name"]:
            ws.cell(r, 20).value = updated_a["instructor_name"]
            changed += 1

    out_path = xlsx_path.with_name(xlsx_path.stem + "_Reacomodada.xlsx")
    wb.save(out_path)
    print(f"REACOMODO_COMPLETO: {changed} sesiones reacomodadas automáticamente -> {out_path.name}")
    for rec in result["reaccommodations"]:
        print(f"  - [{rec['tipo']}] M{rec['momento']} {rec['programa']} · {rec['asignatura']}: {rec['docente_anterior']} -> {rec['docente_nuevo']} ({rec['compatibilidad_pct']}%) | {rec['motivo']}")


if __name__ == "__main__":
    main()
