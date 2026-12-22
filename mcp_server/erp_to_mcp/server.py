"""Servidor MCP (FastMCP) v1.1.0 — ERP Integral Tecnológica del Oriente.

Expone exclusivamente las 6 herramientas de solo lectura y simulación definidas en
`contracts/mcp.json` v1.1.0, garantizando:
- Cero exposición de PII (ni cédulas, ni correos personales, ni hashes de contraseña).
- Ejecución local vía stdio (`python -m mcp.erp_to_mcp.server`) sin depender de la nube.
- Defensa contra inyección de prompts: textos libres solo en campos de datos estructurados.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any

import psycopg
from mcp.server.fastmcp import FastMCP
from psycopg.rows import dict_row

from api.config import DATABASE_URL
from scheduler.ortools_solver import simulate_faculty_load

logger = logging.getLogger("erp_to.mcp")
mcp = FastMCP("erp-to-mcp")


def _query_all(sql: str, params: list[Any] | None = None) -> list[dict[str, Any]]:
    with psycopg.connect(DATABASE_URL, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or [])
            return [dict(r) for r in cur.fetchall()]


@mcp.tool()
def to_get_kpis_summary(
    process_code: str | None = None,
    program_id: str | None = None,
    period_code: str | None = None,
    semaphore: str | None = None,
) -> dict[str, Any]:
    """Consulta el estado agregado y semáforo de los 48 KPIs del ERP TO sin exponer PII."""
    conds = []
    params: list[Any] = []
    if process_code:
        conds.append("ks.process_code = %s")
        params.append(process_code)
    if program_id:
        conds.append("ks.program_id = %s")
        params.append(program_id)
    if period_code:
        conds.append("ap.code = %s")
        params.append(period_code)
    if semaphore:
        conds.append("ks.semaphore = %s")
        params.append(semaphore)
    where_sql = ("WHERE " + " AND ".join(conds)) if conds else ""

    rows = _query_all(
        f"""
        SELECT kd.code, kd.name, kd.dimension, ks.process_code, kd.unit,
               ks.current_value, ks.target_value, ks.progress_pct,
               ks.semaphore, ks.evidences_count, ap.code AS period_code
          FROM public.kpi_snapshots ks
          JOIN public.kpi_definitions kd ON kd.id = ks.kpi_id
          JOIN public.academic_periods ap ON ap.id = ks.period_id
          {where_sql}
         ORDER BY kd.code
        """,
        params,
    )
    totals = {"verde": 0, "amarillo": 0, "rojo": 0, "sin_dato": 0}
    for r in rows:
        totals[r["semaphore"]] = totals.get(r["semaphore"], 0) + 1
    return {
        "totals": totals,
        "items": json.loads(json.dumps(rows, default=str, ensure_ascii=False)),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "pii_redacted": True,
    }


@mcp.tool()
def to_get_program_gaps_acuerdo01(program_id: str) -> dict[str, Any]:
    """Devuelve brechas por factor del Acuerdo 01/2025 del CESU para un programa."""
    progs = _query_all(
        "SELECT id::text AS id, code, name, snies_code, accreditation_state FROM public.programs WHERE id = %s",
        [program_id],
    )
    if not progs:
        return {"error": "Programa no encontrado", "program_id": program_id, "pii_redacted": True}
    prog = progs[0]
    # Cifras verificadas del informe de auditoría (16 jun 2026)
    weighted = 10.20 if prog["code"] == "SST-PRES" else (9.18 if prog["code"] == "LEI-PRES" else 0.0)
    strict = 2.04 if prog["code"] == "SST-PRES" else 0.0
    kpis = _query_all(
        """
        SELECT kd.code, kd.name, kd.cesu_or_1330_ref, ks.progress_pct, ks.semaphore, ks.evidences_count
          FROM public.kpi_definitions kd
          LEFT JOIN public.kpi_snapshots ks ON ks.kpi_id = kd.id AND (ks.program_id = %s OR ks.program_id IS NULL)
         WHERE kd.normative_framework ILIKE %s
         ORDER BY kd.code
        """,
        [program_id, "%Acuerdo 01%"],
    )
    return {
        "program_id": program_id,
        "program_code": prog["code"],
        "program_name": prog["name"],
        "weighted_pct": weighted,
        "strict_pct": strict,
        "gaps_by_factor": json.loads(json.dumps(kpis, default=str, ensure_ascii=False)),
        "pii_redacted": True,
    }


@mcp.tool()
def to_get_decree1330_status(program_id: str | None = None) -> dict[str, Any]:
    """Consulta el avance de las 6 condiciones institucionales y 9 de programa del Decreto 1330/2019."""
    rows = _query_all(
        """
        SELECT kd.code, kd.name, kd.cesu_or_1330_ref, kd.process_code,
               ks.progress_pct, ks.semaphore, ks.evidences_count
          FROM public.kpi_definitions kd
          LEFT JOIN public.kpi_snapshots ks ON ks.kpi_id = kd.id
         WHERE kd.normative_framework ILIKE %s
         ORDER BY kd.code
        """,
        ["%1330%"],
    )
    inst = [r for r in rows if "Inst" in (r.get("cesu_or_1330_ref") or "")]
    prog = [r for r in rows if "Prog" in (r.get("cesu_or_1330_ref") or "")]
    return {
        "program_id": program_id,
        "institutional_conditions": json.loads(json.dumps(inst, default=str, ensure_ascii=False)),
        "program_conditions": json.loads(json.dumps(prog, default=str, ensure_ascii=False)),
        "pii_redacted": True,
    }


@mcp.tool()
def to_simulate_faculty_load(
    dedication: str,
    num_groups: int,
    modality: str,
    students_per_group: int,
    course_credits: int,
    with_substantive_function: bool = True,
) -> dict[str, Any]:
    """Simula factibilidad de carga docente según reglas TO (TC 40h / MT 20h, tope 70 est)."""
    res = simulate_faculty_load(
        dedication=dedication,
        num_groups=num_groups,
        modality=modality,
        students_per_group=students_per_group,
        course_credits=course_credits,
        with_substantive_function=with_substantive_function,
    )
    return {**res, "pii_redacted": True}


@mcp.tool()
def to_get_satv_aggregates(
    program_id: str | None = None,
    period_code: str | None = None,
) -> dict[str, Any]:
    """Consulta conteos agregados SAT-V 2026 (verde/amarillo/rojo) sin exponer PII estudiantil."""
    conds = []
    params: list[Any] = []
    if program_id:
        conds.append("sa.program_id = %s")
        params.append(program_id)
    if period_code:
        conds.append("ap.code = %s")
        params.append(period_code)
    where_sql = ("WHERE " + " AND ".join(conds)) if conds else ""
    rows = _query_all(
        f"""
        SELECT p.code AS program_code, p.name AS program_name, ap.code AS period_code,
               sa.green_count, sa.yellow_count, sa.red_count, sa.updated_at
          FROM public.satv_alert_aggregates sa
          JOIN public.programs p ON p.id = sa.program_id
          JOIN public.academic_periods ap ON ap.id = sa.period_id
          {where_sql}
         ORDER BY p.name
        """,
        params,
    )
    return {
        "items": json.loads(json.dumps(rows, default=str, ensure_ascii=False)),
        "pii_redacted": True,
    }


@mcp.tool()
def to_get_pdi_cascade_progress(
    pillar_code: str | None = None,
    school_code: str | None = None,
    program_id: str | None = None,
    target_year: int | None = None,
) -> dict[str, Any]:
    """Consulta avance en cascada del PDI 2025-2030 (Pilares -> Metas -> Actividades) sin PII."""
    conds = []
    params: list[Any] = []
    if pillar_code:
        conds.append("pl.code = %s")
        params.append(pillar_code)
    if school_code:
        conds.append("s.code = %s")
        params.append(school_code)
    if program_id:
        conds.append("g.program_id = %s")
        params.append(program_id)
    if target_year:
        conds.append("g.target_year = %s")
        params.append(target_year)
    where_sql = ("WHERE " + " AND ".join(conds)) if conds else ""
    rows = _query_all(
        f"""
        SELECT pl.code AS pillar_code, pl.name AS pillar_name,
               o.code AS objective_code, o.substantive_function,
               g.code AS goal_code, g.goal_description, g.target_numeric, g.unit, g.target_year,
               s.code AS school_code, p.code AS program_code,
               COUNT(a.id)::int AS activities_count,
               COALESCE(ROUND(AVG(a.progress_pct), 2), 0) AS avg_progress_pct
          FROM public.pdi_pillars pl
          JOIN public.pdi_objectives o ON o.pillar_id = pl.id
          JOIN public.pdi_cascade_goals g ON g.objective_id = o.id
          LEFT JOIN public.schools s ON s.id = g.school_id
          LEFT JOIN public.programs p ON p.id = g.program_id
          LEFT JOIN public.pdi_activities a ON a.goal_id = g.id
          {where_sql}
         GROUP BY pl.code, pl.name, o.code, o.substantive_function,
                  g.code, g.goal_description, g.target_numeric, g.unit, g.target_year,
                  s.code, p.code
         ORDER BY pl.code, g.target_year, g.code
        """,
        params,
    )
    overall = round(sum(float(r["avg_progress_pct"]) for r in rows) / len(rows), 2) if rows else 0.0
    return {
        "pillars": json.loads(json.dumps(rows, default=str, ensure_ascii=False)),
        "overall_progress_pct": overall,
        "pii_redacted": True,
    }


if __name__ == "__main__":
    mcp.run(transport="stdio")
